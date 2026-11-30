extends SceneTree
const Router = preload("res://runtime/input_router.gd")
const Orbit = preload("res://runtime/orbit_camera.gd")
const Playback = preload("res://runtime/presentation_queue.gd")
const Safe = preload("res://runtime/safe_layout.gd")

func _touch(index: int, position: Vector2, pressed: bool) -> InputEventScreenTouch:
	var e := InputEventScreenTouch.new()
	e.index = index
	e.position = position
	e.pressed = pressed
	return e

func _drag(index: int, position: Vector2) -> InputEventScreenDrag:
	var e := InputEventScreenDrag.new()
	e.index = index
	e.position = position
	return e

func _box(parent: Node3D, at: Vector3, size: Vector3) -> StaticBody3D:
	var body := StaticBody3D.new()
	var shape := BoxShape3D.new()
	shape.size = size
	var collider := CollisionShape3D.new()
	collider.shape = shape
	body.add_child(collider)
	parent.add_child(body)
	body.position = at
	return body

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var router := Router.new()
	var camera_model := Orbit.new()
	var queue := Playback.new()
	var camera := Camera3D.new()
	root.add_child(camera)
	var bounds := AABB(Vector3(-20,-1,-20),Vector3(40,5,40))
	if not camera_model.configure(bounds,Vector3.ZERO,0.0,0.8,10.0):
		quit(1)
		return
	var before: Vector3 = camera_model.pose()["position"]
	router.route(_touch(0,Vector2(100,100),true),"",0)
	var moved: Dictionary = router.route(_drag(0,Vector2(130,100)),"",10)
	for receipt: Dictionary in moved["events"]:
		if receipt["kind"] == "drag":
			camera_model.orbit(receipt["delta"].x*0.01,0.0)
	camera_model.advance(0.5)
	if not camera_model.apply_to(camera) or camera.global_position.distance_to(before) < 0.1:
		quit(1)
		return
	var modal: int = router.ownership.push("menu")
	var cancel_receipt: Dictionary = router.route(_touch(0,Vector2(130,100),false),"menu",20)
	if cancel_receipt["events"].size() != 1 or cancel_receipt["events"][0]["kind"] != "cancel" or cancel_receipt["events"][0]["owner"] != "":
		quit(1)
		return
	router.route(_touch(1,Vector2(1,1),true),"menu",30)
	if not router.ownership.pop(modal):
		quit(1)
		return
	var release: Dictionary = router.route(_touch(1,Vector2(1,1),false),"",40)
	if release["events"].size() != 1 or release["events"][0]["kind"] != "cancel" or release["events"][0]["owner"] != "menu":
		quit(1)
		return
	# An unexpected owner/hit-test change during a press must not leave a hold
	# pending or produce an accidental tap on the next input.
	router.route(_touch(2,Vector2.ONE,true),"",50)
	var wrong: Dictionary = router.route(_touch(2,Vector2.ONE,false),"foreign",60)
	if wrong["events"].size() != 1 or wrong["events"][0]["kind"] != "cancel" or not router.advance(1000).is_empty():
		quit(1)
		return
	router.route(_touch(3,Vector2.ONE,true),"",1010)
	var fresh: Dictionary = router.route(_touch(3,Vector2.ONE,false),"",1020)
	if fresh["events"].size() != 1 or fresh["events"][0]["kind"] != "tap":
		quit(1)
		return
	for size: Vector2 in [Vector2(360,780),Vector2(780,360)]:
		var rect: Rect2 = Safe.safe_rect(size,Vector4(12,20,8,10))
		if rect.position != Vector2(12,20) or rect.size != size-Vector2(20,30):
			quit(1)
			return
	# The only authoritative action occurs before visual playback.
	var authoritative: Dictionary = {"revision":1,"amount":7}
	var committed: Dictionary = authoritative.duplicate()
	var entries: Array[Dictionary] = [{"kind":"motion","duration":1.0},{"kind":"result","duration":0.2,"payload":committed.duplicate()}]
	queue.enqueue(entries)
	queue.advance(0.2)
	queue.set_speed(0)
	queue.advance(10)
	var skipped: Dictionary = queue.advance(0,8,true)
	if skipped["status"] != "complete" or authoritative != committed:
		quit(1)
		return
	# Check actual obstruction using the same physics query already used by
	# movement tools. Collision does not change requested camera zoom.
	var world := Node3D.new()
	root.add_child(world)
	camera_model.configure(bounds,Vector3.ZERO,0.0,0.0,10.0,1.0,20.0,-0.1,1.5)
	var obstacle := _box(world,Vector3(0,0,5),Vector3(2,2,1))
	await physics_frame
	await physics_frame
	var space := world.get_world_3d().direct_space_state
	var blocked: Dictionary = camera_model.collision_pose(space,0.2,0.05)
	var excluded: Array[RID] = [obstacle.get_rid()]
	var clear: Dictionary = camera_model.collision_pose(space,0.2,0.05,1,excluded)
	camera_model.focus_on(Vector3(0,0,5))
	camera_model.snap()
	var overlap: Dictionary = camera_model.collision_pose(space,0.2,0.05)
	world.free()
	camera.free()
	if blocked["status"] != "blocked" or absf(blocked["clearance"]-4.25) > 0.15 or blocked["pose"]["desired_distance"] != 10.0 or clear["status"] != "clear" or clear["clearance"] != 10.0 or overlap["status"] != "overlap":
		push_error("camera collision clearance mismatch")
		quit(1)
		return
	print("DEVTOOLS_PLAYER_PRESENTATION_OK modal=verified camera=verified orientations=2 collision=verified")
	quit(0)
