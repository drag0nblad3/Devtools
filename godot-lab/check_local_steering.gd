extends SceneTree
const Steering = preload("res://runtime/local_steering.gd")

func _initialize() -> void:
	var empty: Array[Dictionary] = []
	var free := Steering.steer(Vector2.ZERO,Vector2.ZERO,0.3,Vector2.RIGHT,empty,1.0,0.1,1.0,2.0)
	var neighbors: Array[Dictionary] = [{"id":"b","position":Vector2.RIGHT,"velocity":Vector2.ZERO,"radius":0.3},{"id":"c","position":Vector2(8,0),"velocity":Vector2.ZERO,"radius":0.3}]
	var avoid := Steering.steer(Vector2.ZERO,Vector2.ZERO,0.3,Vector2.RIGHT,neighbors,2.0)
	neighbors.reverse()
	var reversed := Steering.steer(Vector2.ZERO,Vector2.ZERO,0.3,Vector2.RIGHT,neighbors,2.0)
	var limited := Steering.steer(Vector2.ZERO,Vector2.ZERO,0.3,Vector2.RIGHT,neighbors,2.0,0.1,1.0,10.0,1)
	var overlap: Array[Dictionary] = [{"id":"b","position":Vector2(0.2,0),"velocity":Vector2.ZERO,"radius":0.3}]
	var separate := Steering.steer(Vector2.ZERO,Vector2.ZERO,0.3,Vector2.LEFT,overlap)
	if free["status"] != "clear" or not Vector2(free["velocity"]).is_equal_approx(Vector2(0.2,0)) or avoid["status"] != "clear" or avoid["clearance"] < -0.000001 or avoid != reversed or limited["status"] != "budget" or separate["status"] != "separating" or Vector2(separate["velocity"]).x >= 0.0:
		push_error("Local steering regression: %s %s %s" % [free,avoid,separate])
		quit(1)
		return
	print("DEVTOOLS_LOCAL_STEERING_OK checks=",avoid["checks"])
	quit(0)
