extends SceneTree
const Snapshot = preload("res://runtime/graph_snapshot.gd")
const Field = preload("res://runtime/goal_field.gd")
const Route = preload("res://runtime/graph_route.gd")

func _initialize() -> void:
	var p := PackedVector3Array()
	var a := PackedInt32Array()
	var b := PackedInt32Array()
	var c := PackedFloat64Array()
	for i: int in range(256):
		p.append(Vector3(i, 0, 0))
		if i > 0 and i < 255:
			a.append(i-1)
			b.append(i)
			c.append(1.0 + float(i % 3))
			a.append(i)
			b.append(i-1)
			c.append(4.0)
	var snapshot := Snapshot.new(p,a,b,c,12)
	var field := Field.new(snapshot,PackedInt32Array([254]))
	if field.route(0)["status"] != "pending":
		quit(1)
		return
	while field.status == "pending":
		field.step(3)
	var direct_work: int = 0
	for i: int in range(64):
		var route := Route.new(p,a,b,c,i,254,1.0,-1,snapshot)
		while route.status == "pending":
			route.step(64)
		var expected := route.result()
		var actual := field.route(i)
		direct_work += route.expanded
		if actual["status"] != "found" or actual["cost"] != expected["cost"] or actual["edges"] != expected["edges"] or actual["revision"] != 12:
			push_error("Goal field path parity")
			quit(1)
			return
	if field.route(255)["status"] != "unreachable" or field.route(254)["cost"] != 0.0:
		quit(1)
		return
	var multi := Field.new(snapshot,PackedInt32Array([0,254]))
	while multi.status == "pending":
		multi.step(64)
	if multi.route(1)["goal"] != 0 or multi.route(253)["goal"] != 254 or field.expanded != 255:
		quit(1)
		return
	print("DEVTOOLS_GOAL_FIELD_OK ", direct_work, " -> ", field.expanded, " expansions")
	quit(0)
