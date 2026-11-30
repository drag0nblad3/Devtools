extends SceneTree
const Orbit = preload("res://runtime/orbit_camera.gd")

func _initialize() -> void:
	var a := Orbit.new()
	var b := Orbit.new()
	var bounds := AABB(Vector3(-10,0,-10),Vector3(20,0,20))
	for model: RefCounted in [a,b]:
		if not model.configure(bounds,Vector3.ZERO,3.1,0.8,8.0,2.0,50.0) or not model.orbit(0.2,0.1) or not model.pan(Vector2(100,100)) or not model.zoom(2.0):
			quit(1)
			return
	a.advance(0.5)
	for i: int in range(10):
		b.advance(0.05)
	var pa: Dictionary = a.pose()
	var pb: Dictionary = b.pose()
	if Vector3(pa["position"]).distance_to(pb["position"]) > 0.0001 or absf(wrapf(pa["yaw"]-3.3,-PI,PI)) > 0.01 or not bounds.has_point(Vector3(pa["focus"])+Vector3(0,0,0)) and absf(Vector3(pa["focus"]).x) > 10.00001:
		quit(1)
		return
	if a.pose(1.0)["distance"] != 1.0 or a.pose()["desired_distance"] < 2.0:
		quit(1)
		return
	if not a.frame_box(AABB(Vector3(-2,0,-2),Vector3(4,2,4)),PI/3,0.5):
		quit(1)
		return
	a.snap()
	var p: Dictionary = a.pose()
	if p["distance"] <= 10.0 or Vector3(p["focus"]).y != 0.0:
		quit(1)
		return
	print("DEVTOOLS_ORBIT_CAMERA_OK")
	quit(0)
