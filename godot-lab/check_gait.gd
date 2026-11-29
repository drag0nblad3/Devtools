extends SceneTree
const Gait = preload("res://runtime/gait_planner.gd")
const Motion = preload("res://runtime/motion_math.gd")

func _initialize() -> void:
	var gait := Gait.new()
	var start := PackedVector3Array([Vector3(-0.5,0,-0.5), Vector3(0.5,0,-0.5), Vector3(-0.5,0,0.5), Vector3(0.5,0,0.5)])
	if not gait.reset(start):
		quit(1)
		return
	gait.max_swings = 2
	var target := start.duplicate()
	for i: int in target.size():
		target[i] += Vector3(0.8,0.1,0)
	if not gait.advance(target, 0.0) or gait.swinging().size() != 2:
		push_error("Gait scheduling failed")
		quit(1)
		return
	var moving: PackedInt32Array = gait.swinging()
	gait.advance(target, 0.12)
	var middle: PackedVector3Array = gait.positions()
	for i: int in middle.size():
		if (i in moving and middle[i].y <= 0.1) or (i not in moving and middle[i] != start[i]):
			push_error("Foot lock or swing lift failed")
			quit(1)
			return
	for i: int in range(12):
		gait.advance(target, 0.06)
		if gait.swinging().size() > 2:
			quit(1)
			return
	if gait.swinging().size() != 0:
		quit(1)
		return
	var end: PackedVector3Array = gait.positions()
	for i: int in end.size():
		if not end[i].is_equal_approx(target[i]):
			push_error("Foot contact target failed")
			quit(1)
			return
		var hip: Vector3 = end[i] + Vector3(0,0.8,0)
		var result: Dictionary = Motion.two_bone(hip,end[i],hip+Vector3(0,0,1),0.55,0.55)
		if result.is_empty() or not result["end"].is_equal_approx(end[i]):
			push_error("Gait IK target unreachable")
			quit(1)
			return
	print("DEVTOOLS_GAIT_OK")
	quit(0)
