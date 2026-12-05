extends SceneTree
const Loads = preload("res://runtime/advanced_contact_loads.gd")

func _initialize() -> void:
	call_deferred("_run")

func _body(at: Vector3, mass_value: float) -> RigidBody3D:
	var body := RigidBody3D.new()
	body.mass = mass_value
	body.can_sleep = false
	body.linear_damp_mode = RigidBody3D.DAMP_MODE_REPLACE
	body.linear_damp = 0.0
	body.angular_damp_mode = RigidBody3D.DAMP_MODE_REPLACE
	body.angular_damp = 0.0
	body.collision_layer = 0
	body.collision_mask = 0
	var collision := CollisionShape3D.new()
	var shape := SphereShape3D.new()
	shape.radius = 0.3
	collision.shape = shape
	body.add_child(collision)
	root.add_child(body)
	body.position = at
	return body

func _run() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() != 1:
		_fail("fixture path")
		return
	var fixture: Variant = JSON.parse_string(FileAccess.get_file_as_string(args[0]))
	if not fixture is Dictionary or fixture.get("version") != 1:
		_fail("fixture schema")
		return
	var c: Array = fixture["center"]
	var center := Vector3(c[0],c[1],c[2])
	var loads: Array = []
	for load: Dictionary in fixture["loads"]:
		var p: Array = load["position"]
		var f: Array = load["force"]
		loads.append({"id":load["id"],"position":Vector3(p[0],p[1],p[2]),"force":Vector3(f[0],f[1],f[2])})
	var held := _body(center,float(fixture["mass"]))
	var falling := _body(center+Vector3(2,0,0),float(fixture["mass"]))
	# Set both gravity scales from the actual project gravity so the fixture
	# has the same explicit 9.8 m/s² load in any project configuration.
	var gravity: float = float(ProjectSettings.get_setting("physics/3d/default_gravity"))
	if gravity <= 0.0:
		_fail("gravity configuration")
		return
	held.gravity_scale = 9.8/gravity
	falling.gravity_scale = 9.8/gravity
	if Loads.apply(held,loads,1.0):
		_fail("force cap")
		return
	for i: int in range(30):
		if not Loads.apply(held,loads,30.0):
			_fail("force application")
			return
		await physics_frame
	if absf(held.global_position.y-center.y)>0.15 or falling.global_position.y>center.y-0.7 or held.angular_velocity.length()>0.1:
		_fail("actual rigid body force response: held=%s falling=%s angular=%s" % [held.global_position,falling.global_position,held.angular_velocity])
		return
	held.free()
	falling.free()
	print("DEVTOOLS_CONSOLIDATED_CONTACT_LOADS_OK")
	quit(0)

func _fail(message: String) -> void:
	push_error(message)
	quit(1)
