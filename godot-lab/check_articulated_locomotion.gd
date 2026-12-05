extends SceneTree
const Drive = preload("res://runtime/advanced_hinge_drive.gd")
const Recovery = preload("res://runtime/advanced_recovery_drive.gd")
const DT: float = 1.0/60.0

func _initialize() -> void:
	call_deferred("_run")

func _body(parent: Node3D, at: Vector3, frozen: bool) -> RigidBody3D:
	var b := RigidBody3D.new()
	b.position = at
	b.mass = 1.0
	b.freeze = frozen
	b.gravity_scale = 0.0
	b.can_sleep = false
	b.linear_damp_mode = RigidBody3D.DAMP_MODE_REPLACE
	b.angular_damp_mode = RigidBody3D.DAMP_MODE_REPLACE
	b.linear_damp = 0.0
	b.angular_damp = 0.0
	b.collision_layer = 0
	b.collision_mask = 0
	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(0.2,0.5,0.2)
	collision.shape = shape
	b.add_child(collision)
	parent.add_child(b)
	return b

func _hinge(world: Node3D, a: RigidBody3D, b: RigidBody3D, point: Vector3) -> HingeJoint3D:
	var h := HingeJoint3D.new()
	h.position = point
	world.add_child(h)
	h.node_a = h.get_path_to(a)
	h.node_b = h.get_path_to(b)
	h.set_flag(HingeJoint3D.FLAG_USE_LIMIT,true)
	h.set_param(HingeJoint3D.PARAM_LIMIT_LOWER,-1.2)
	h.set_param(HingeJoint3D.PARAM_LIMIT_UPPER,1.2)
	return h

func _run() -> void:
	var world := Node3D.new()
	root.add_child(world)
	var base := _body(world,Vector3(0,1.5,0),true)
	var upper := _body(world,Vector3(0,1,0),false)
	var lower := _body(world,Vector3(0,0.5,0),false)
	_hinge(world,base,upper,Vector3(0,1.25,0))
	_hinge(world,upper,lower,Vector3(0,0.75,0))
	await physics_frame
	await physics_frame
	var max_applied: float = 0.0
	for i: int in range(300):
		var a: Dictionary = Drive.drive(base,upper,Vector3.BACK,Vector3.DOWN,Vector3.DOWN,0.45,-1.1,1.1,8.0,5.0,0.5)
		var b: Dictionary = Drive.drive(upper,lower,Vector3.BACK,Vector3.DOWN,Vector3.DOWN,-0.55,-1.1,1.1,8.0,5.0,0.5)
		if a["status"]!="complete" or b["status"]!="complete":
			_fail("joint drive"); return
		max_applied = maxf(max_applied,maxf(absf(a["torque"]),absf(b["torque"])))
		await physics_frame
	var a: Dictionary = Drive.measure(base,upper,Vector3.BACK,Vector3.DOWN,Vector3.DOWN)
	var b: Dictionary = Drive.measure(upper,lower,Vector3.BACK,Vector3.DOWN,Vector3.DOWN)
	if absf(a["angle"]-0.45)>0.12 or absf(b["angle"]+0.55)>0.12 or max_applied>8.0001:
		_fail("articulated tracking angles=%s,%s torque=%s" % [a["angle"],b["angle"],max_applied]); return
	# Drive the supported displaced chain through the recovery state machine.
	# The fixed base is the fixture's confirmed brace. No teleporting the links.
	var assisted := Recovery.new()
	if assisted.advance(upper,0.1,false,false,false,false)["mode"]!="falling":
		_fail("assisted recovery fall gate"); return
	for i: int in range(120):
		Drive.drive(base,upper,Vector3.BACK,Vector3.DOWN,Vector3.DOWN,0.45,-1.1,1.1,8.0,5.0,0.5)
		Drive.drive(upper,lower,Vector3.BACK,Vector3.DOWN,Vector3.DOWN,-0.55,-1.1,1.1,8.0,5.0,0.5)
		assisted.advance(upper,DT,true,true,true,false)
		await physics_frame
		if assisted.mode=="rising":
			break
	if assisted.mode!="rising":
		_fail("assisted rise admission: "+assisted.mode); return
	# Physically drive the same chain back toward its neutral pose.
	for i: int in range(300):
		Drive.drive(base,upper,Vector3.BACK,Vector3.DOWN,Vector3.DOWN,0.0,-1.1,1.1,8.0,5.0,0.5)
		Drive.drive(upper,lower,Vector3.BACK,Vector3.DOWN,Vector3.DOWN,0.0,-1.1,1.1,8.0,5.0,0.5)
		var knee: Dictionary = Drive.measure(upper,lower,Vector3.BACK,Vector3.DOWN,Vector3.DOWN)
		assisted.advance(upper,DT,true,true,true,absf(knee["angle"])<0.12)
		await physics_frame
	a = Drive.measure(base,upper,Vector3.BACK,Vector3.DOWN,Vector3.DOWN)
	b = Drive.measure(upper,lower,Vector3.BACK,Vector3.DOWN,Vector3.DOWN)
	if absf(a["angle"])>0.12 or absf(b["angle"])>0.12:
		_fail("neutral recovery angles=%s,%s speeds=%s,%s" % [a["angle"],b["angle"],a["speed"],b["speed"]]); return
	if assisted.mode!="walking":
		_fail("assisted recovery completion: "+assisted.mode); return
	# Separately verify native state gating. This supported recovery fixture
	# does not represent a whole unsupported character standing from the floor.
	var gate := Recovery.new()
	var fallen := _body(world,Vector3(3,0,0),true)
	fallen.rotation.z = 1.2
	if gate.advance(fallen,0.1,false,false,false,false)["mode"]!="falling":
		_fail("fall detection"); return
	for i: int in range(3):
		gate.advance(fallen,0.1,false,true,false,false)
	if gate.mode!="down":
		_fail("settled"); return
	for i: int in range(3):
		gate.advance(fallen,0.1,true,true,false,false)
	if gate.mode!="down":
		_fail("blocked rise"); return
	if gate.advance(fallen,0.1,true,true,true,false)["mode"]!="rising":
		_fail("rise admission"); return
	if gate.advance(fallen,0.1,true,true,false,false)["mode"]!="down":
		_fail("rise abort"); return
	world.free()
	print("DEVTOOLS_ARTICULATED_LOCOMOTION_OK tracking=true torque_cap=true recovery_gate=true")
	quit(0)

func _fail(message: String) -> void:
	push_error(message)
	quit(1)
