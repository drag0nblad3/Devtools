extends SceneTree
const Motor = preload("res://runtime/advanced_climb_motor.gd")
const Transport = preload("res://runtime/advanced_music_transport.gd")

func _initialize() -> void:
	call_deferred("_run")

func _box(parent: Node3D, position: Vector3, size: Vector3) -> StaticBody3D:
	var body := StaticBody3D.new()
	parent.add_child(body)
	body.position = position
	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = size
	collision.shape = shape
	body.add_child(collision)
	return body

func _run() -> void:
	var world := Node3D.new()
	root.add_child(world)
	_box(world,Vector3(0,-0.5,0),Vector3(8,1,8))
	_box(world,Vector3(1.0,2,0),Vector3(0.2,4,4))
	var body := CharacterBody3D.new()
	world.add_child(body)
	body.position = Vector3(0,0.6,0)
	var collision := CollisionShape3D.new()
	var shape := CapsuleShape3D.new()
	shape.radius = 0.2
	shape.height = 1.0
	collision.shape = shape
	body.add_child(collision)
	await physics_frame
	await physics_frame
	for i: int in range(30):
		Motor.step(body,Vector3.ZERO,1.0/60.0,false,Vector3.RIGHT)
		await physics_frame
	if body.position.y < 0.48 or body.position.y > 0.54:
		_fail("floor collision"); return
	for i: int in range(20):
		Motor.step(body,Vector3(2,0,0),1.0/60.0,false,Vector3.RIGHT)
		await physics_frame
	var start_y: float = body.position.y
	for i: int in range(30):
		var step: Dictionary = Motor.step(body,Vector3.UP*2.0,1.0/60.0,true,Vector3.RIGHT)
		if step.get("mode") != "climb":
			_fail("wall contact"); return
		await physics_frame
	if body.position.y < start_y+0.9 or body.position.x > 0.71:
		_fail("wall translation"); return
	var top: float = body.position.y
	for i: int in range(45):
		Motor.step(body,Vector3.ZERO,1.0/60.0,false,Vector3.RIGHT)
		await physics_frame
	if body.position.y >= top-0.5:
		_fail("gravity after detach"); return
	world.free()
	var a := AudioStreamPlayer.new()
	var b := AudioStreamPlayer.new()
	root.add_child(a)
	root.add_child(b)
	var args := OS.get_cmdline_user_args()
	if args.size() != 1:
		_fail("original cue directory")
		return
	var calm := AudioStreamWAV.load_from_file(args[0].path_join("calm.wav"))
	var active := AudioStreamWAV.load_from_file(args[0].path_join("active.wav"))
	if calm == null or active == null or absf(calm.get_length()-2.0)>0.001 or absf(active.get_length()-2.0)>0.001:
		_fail("generated original cue loading")
		return
	for wav: AudioStreamWAV in [calm,active]:
		wav.loop_mode = AudioStreamWAV.LOOP_FORWARD
		wav.loop_begin = 0
		wav.loop_end = 16000
	a.stream = calm
	b.stream = active
	var transport := Transport.new()
	if not transport.configure({"calm":a,"active":b}) or transport.schedule("calm",0.0,0.0).get("status") != "scheduled":
		_fail("audio setup"); return
	transport.advance(0.0)
	await process_frame
	if not a.playing or b.playing:
		_fail("initial stream"); return
	if transport.schedule("active",1.0,1.0).get("status") != "scheduled":
		_fail("cue schedule"); return
	transport.advance(0.5)
	if b.playing:
		_fail("premature playback"); return
	var start: Dictionary = transport.advance(1.0)
	await process_frame
	if not b.playing or start["started"]["lateness"] != 0.0:
		_fail("cue start"); return
	transport.advance(1.5)
	if absf(a.volume_db-b.volume_db)>0.01 or absf(a.volume_db-linear_to_db(sqrt(0.5)))>0.01:
		_fail("fade midpoint"); return
	transport.advance(2.0)
	if a.playing or not b.playing or absf(b.volume_db)>0.01:
		_fail("retire old stream"); return
	transport.stop_all()
	if a.playing or b.playing:
		_fail("stop"); return
	a.free()
	b.free()
	print("DEVTOOLS_CONSOLIDATED_MOTION_AUDIO_OK collision=true climbing=true playback=true")
	quit(0)

func _fail(message: String) -> void:
	push_error(message)
	quit(1)
