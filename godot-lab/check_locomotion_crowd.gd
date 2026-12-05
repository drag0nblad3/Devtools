extends SceneTree
const Batch = preload("res://runtime/advanced_joint_batch.gd")
const Sweep = preload("res://runtime/advanced_limb_sweep.gd")
const Drive = preload("res://runtime/advanced_hinge_drive.gd")
const COUNT: int = 64
const FRAMES: int = 120

func _initialize() -> void:
	call_deferred("_run")

func _body(world: Node3D, at: Vector3, frozen: bool) -> RigidBody3D:
	var b := RigidBody3D.new()
	b.position = at
	b.freeze = frozen
	b.gravity_scale = 0.0
	b.can_sleep = false
	b.collision_layer = 0
	b.collision_mask = 0
	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(0.2,0.5,0.2)
	collision.shape = shape
	b.add_child(collision)
	world.add_child(b)
	return b

func _hinge(world: Node3D,a: RigidBody3D,b: RigidBody3D,point: Vector3) -> void:
	var h := HingeJoint3D.new()
	h.position = point
	world.add_child(h)
	h.node_a = h.get_path_to(a)
	h.node_b = h.get_path_to(b)
	h.set_flag(HingeJoint3D.FLAG_USE_LIMIT,true)
	h.set_param(HingeJoint3D.PARAM_LIMIT_LOWER,-1.2)
	h.set_param(HingeJoint3D.PARAM_LIMIT_UPPER,1.2)

func _stats(values: Array[float]) -> Dictionary:
	values.sort()
	return {"p50":values[ceili(values.size()*0.5)-1],"p95":values[ceili(values.size()*0.95)-1],"max":values[-1]}

func _run() -> void:
	var world := Node3D.new()
	root.add_child(world)
	var rows: Array = []
	for i: int in range(COUNT):
		var x: float = float(i%8)*3.0
		var z: float = float(i/8)*3.0
		var a := _body(world,Vector3(x,1.5,z),true)
		var b := _body(world,Vector3(x,1.0,z),false)
		var c := _body(world,Vector3(x,0.5,z),false)
		_hinge(world,a,b,Vector3(x,1.25,z))
		_hinge(world,b,c,Vector3(x,0.75,z))
		for pair: Array in [[a,b],[b,c]]:
			rows.append({"id":str(rows.size()),"parent":pair[0],"child":pair[1],"axis":Vector3.BACK,"parent_ref":Vector3.DOWN,"child_ref":Vector3.DOWN,"lower":-1.1,"upper":1.1,"cap":8.0,"kp":5.0,"kd":0.5})
	var batch := Batch.new()
	var targets := PackedFloat64Array()
	targets.resize(rows.size())
	if not batch.bind(rows):
		_fail("batch binding"); return
	await physics_frame
	await physics_frame
	var direct_samples: Array[float] = []
	var batch_samples: Array[float] = []
	var peak: float = 0.0
	# Alternate update path at identical physical load; report CPU dispatch
	# only. No skipped hinge, no claim of whole-engine FPS improvement.
	for frame: int in range(FRAMES+20):
		for i: int in range(targets.size()):
			targets[i] = 0.2*sin(float(frame)*0.03+float(i%2)*PI)
		var start: int = Time.get_ticks_usec()
		if frame%2==0:
			for i: int in range(rows.size()):
				var r: Dictionary = rows[i]
				var x: Dictionary = Drive.drive(r["parent"],r["child"],r["axis"],r["parent_ref"],r["child_ref"],targets[i],r["lower"],r["upper"],r["cap"],r["kp"],r["kd"])
				if x["status"]!="complete":
					_fail("direct drive"); return
				peak = maxf(peak,absf(x["torque"]))
			if frame>=20:
				direct_samples.append(float(Time.get_ticks_usec()-start)/1000.0)
		else:
			if not batch.set_targets(targets,frame):
				_fail("targets"); return
			var x: Dictionary = batch.drive_all()
			if x["status"]!="complete" or x["joints"]!=COUNT*2:
				_fail("batch drive"); return
			peak = maxf(peak,x["peak_torque"])
			if frame>=20:
				batch_samples.append(float(Time.get_ticks_usec()-start)/1000.0)
		await physics_frame
	if peak>8.0001 or direct_samples.size()!=60 or batch_samples.size()!=60:
		_fail("joint workload"); return
	var wall := StaticBody3D.new()
	wall.position = Vector3(30,1,0)
	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(0.1,2,2)
	collision.shape = shape
	wall.add_child(collision)
	world.add_child(wall)
	await physics_frame
	await physics_frame
	var space := world.get_world_3d().direct_space_state
	var blocked: Dictionary = Sweep.query(space,Vector3(29,1,0),Vector3(31,1,0),0.15)
	var clear: Dictionary = Sweep.query(space,Vector3(29,1,3),Vector3(31,1,3),0.15)
	if blocked.get("status")!="blocked" or clear.get("status")!="clear":
		_fail("continuous shape sweep"); return
	var report := {"schema":1,"characters":COUNT,"dynamic_links":COUNT*2,"hinges":COUNT*2,"samples_per_path":60,"direct_cpu_ms":_stats(direct_samples),"batch_cpu_ms":_stats(batch_samples),"peak_torque":peak,"os":OS.get_name(),"cpu_count":OS.get_processor_count(),"engine":Engine.get_version_info()["string"],"collision_fixture":"disabled inter-character collision; braced two-link chains"}
	print("DEVTOOLS_LOCOMOTION_CROWD ",JSON.stringify(report))
	var args := OS.get_cmdline_user_args()
	if args.size()==1:
		var file := FileAccess.open(args[0],FileAccess.WRITE)
		if file==null:
			_fail("report"); return
		file.store_string(JSON.stringify(report))
		file.close()
	world.free()
	print("DEVTOOLS_LOCOMOTION_CROWD_OK")
	quit(0)

func _fail(message: String) -> void:
	push_error(message)
	quit(1)
