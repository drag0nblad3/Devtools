extends SceneTree
const Grip = preload("res://runtime/advanced_compliant_grip.gd")
const Contacts = preload("res://runtime/advanced_terrain_contacts.gd")
const DT: float = 1.0/60.0

func _initialize() -> void:
	call_deferred("_run")

func _surface(world: Node3D, center: Vector3, size: Vector3) -> StaticBody3D:
	var floor_body := StaticBody3D.new()
	floor_body.position = center
	var material := PhysicsMaterial.new()
	material.friction = 0.0
	floor_body.physics_material_override = material
	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = size
	collision.shape = shape
	floor_body.add_child(collision)
	world.add_child(floor_body)
	return floor_body

func _body(world: Node3D, center: Vector3) -> RigidBody3D:
	var b := RigidBody3D.new()
	b.position = center
	b.mass = 1.0
	b.can_sleep = false
	b.linear_damp_mode = RigidBody3D.DAMP_MODE_REPLACE
	b.linear_damp = 1.0
	var material := PhysicsMaterial.new()
	material.friction = 0.0
	b.physics_material_override = material
	var collision := CollisionShape3D.new()
	var shape := SphereShape3D.new()
	shape.radius = 0.2
	collision.shape = shape
	b.add_child(collision)
	world.add_child(b)
	return b

func _observe(body: RigidBody3D, other: RigidBody3D, normal: Vector3) -> Dictionary:
	var excluded: Array[RID] = [body.get_rid(),other.get_rid()]
	var p := body.global_position
	var result: Dictionary = Contacts.sample(body.get_world_3d().direct_space_state,[{"id":"surface","from":p,"to":p-normal*0.45}],1,excluded,1)
	if result.get("status")!="complete" or result["contacts"].is_empty():
		return {}
	var hit: Dictionary = result["contacts"][0]
	if Vector3(hit["normal"]).dot(normal)<0.98:
		return {}
	return hit

func _course(climb: bool, world: Node3D) -> Dictionary:
	var direction := Vector3.UP if climb else Vector3.RIGHT
	var normal := Vector3.RIGHT if climb else Vector3.UP
	if climb:
		_surface(world,Vector3(-0.1,3,0),Vector3(0.2,8,4))
	else:
		_surface(world,Vector3(0,-0.1,0),Vector3(10,0.2,4))
	var origin := Vector3(0.22,1.0,0) if climb else Vector3(0,0.22,0)
	var a := _body(world,origin)
	var b := _body(world,origin+direction*0.6)
	# The internal slider prevents off-axis separation while preserving
	# extension; both links remain dynamic. No world-fixed joint.
	var slider := SliderJoint3D.new()
	slider.position = origin+direction*0.3
	slider.basis = Basis(Vector3.BACK,PI*0.5) if climb else Basis.IDENTITY
	world.add_child(slider)
	slider.node_a = slider.get_path_to(a)
	slider.node_b = slider.get_path_to(b)
	slider.set_param(SliderJoint3D.PARAM_LINEAR_LIMIT_LOWER,-0.35)
	slider.set_param(SliderJoint3D.PARAM_LINEAR_LIMIT_UPPER,0.35)
	await physics_frame
	await physics_frame
	var opening: float = ((a.global_position+b.global_position)*0.5).dot(direction)
	var peak: float = 0.0
	var peak_moment: float = 0.0
	var grip_switches: int = 0
	# Alternately plant the rear link, extend, plant the forward link,
	# retract. The next attachment is admitted only after a real ray hit.
	for phase: int in range(6):
		var holder: RigidBody3D = a if phase%2==0 else b
		var other: RigidBody3D = b if phase%2==0 else a
		var hit: Dictionary = _observe(holder,other,normal)
		if hit.is_empty():
			return {"status":"missing_surface","phase":phase,"holder":str(holder.global_position),"other":str(other.global_position),"holder_rotation":str(holder.rotation)}
		var anchor: Vector3 = hit["position"]
		# Anchor the actual surface-facing point. A wall grip is a bilateral
		# attachment; floor support is still supplied by real collision.
		var local_point: Vector3 = holder.global_basis.inverse()*(-normal*0.2)
		var goal: float = 0.8 if phase%2==0 else 0.6
		for i: int in range(100):
			# For frictionless ground, only the tangential grip is required;
			# the normal load allowance is explicit and capped. Wall grip
			# supports both links' gravity. All forces are on dynamic bodies.
			var assist := Vector3.UP*19.6 if climb else Vector3.UP*12.0
			# Floor has no bilateral tension. Use modest normal bias and
			# observed contact; gravity and collision remain active.
			if not climb:
				assist = Vector3.UP*5.0
			var g: Dictionary = Grip.drive(holder,local_point,anchor,normal,4.0,climb,350.0,35.0,65.0,0.35,assist)
			# The free link must carry its own weight through the internal
			# actuator. Equal/opposite forces still sum to zero; the grip
			# bears total weight. Bias sign changes with the planted link.
			var bias: float = (9.8*b.mass if phase%2==0 else -9.8*a.mass) if climb else 0.0
			var motor: Dictionary = Grip.drive_extension(a,b,direction,goal,50.0,12.0,18.0,bias)
			if g.get("status")!="complete" or motor.get("status")!="complete":
				return {"status":"drive_failure","phase":phase,"grip":g,"motor":motor}
			if climb:
				# This test uses a mechanically attached patch, not a point
				# friction contact. Explicitly cap its orientation moment.
				var patch: Dictionary = Grip.drive_patch_moment(holder,local_point,g["force"],Basis.IDENTITY,20.0,4.0,20.0)
				if patch.get("status")!="complete":
					return {"status":"patch_failure","phase":phase}
				peak_moment = maxf(peak_moment,Vector3(patch["moment"]).length())
			peak = maxf(peak,maxf(Vector3(g["force"]).length(),absf(motor["force"])))
			await physics_frame
		grip_switches += 1
	var closing: float = ((a.global_position+b.global_position)*0.5).dot(direction)
	var distance: float = (b.global_position-a.global_position).dot(direction)
	return {"status":"complete","travel":closing-opening,"switches":grip_switches,"distance":distance,"peak_force":peak,"peak_moment":peak_moment,"climb":climb}

func _run() -> void:
	for climb: bool in [false,true]:
		var world := Node3D.new()
		root.add_child(world)
		var r: Dictionary = await _course(climb,world)
		if r.get("status")!="complete" or float(r.get("travel",0.0))<0.15 or absf(float(r.get("distance",0.0))-0.6)>0.18 or float(r.get("peak_force",1000.0))>65.001 or float(r.get("peak_moment",1000.0))>20.001 or r.get("switches")!=6:
			_fail("unbraced course "+JSON.stringify(r))
			return
		print("DEVTOOLS_UNBRACED_COURSE ",JSON.stringify(r))
		world.free()
		await physics_frame
	print("DEVTOOLS_UNBRACED_CRAWLER_OK")
	quit(0)

func _fail(message: String) -> void:
	push_error(message)
	quit(1)
