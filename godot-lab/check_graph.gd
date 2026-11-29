extends SceneTree
const Route = preload("res://runtime/graph_route.gd")
var failed := false

func _initialize() -> void:
	call_deferred("_run")

func expect(ok: bool, message: String) -> void:
	if not ok:
		push_error(message)
		failed = true

func solve(p: PackedVector3Array, a: PackedInt32Array, b: PackedInt32Array, c: PackedFloat64Array, start: int, goal: int, weight: float = 1.0, step_budget: int = 9, limit: int = -1) -> Dictionary:
	var q := Route.new(p, a, b, c, start, goal, weight, limit)
	while q.status == "pending":
		q.step(step_budget)
	return q.result()

func _run() -> void:
	var p := PackedVector3Array([Vector3(0,0,0), Vector3(1,0,0), Vector3(1,2,0), Vector3(0,2,0)])
	var a := PackedInt32Array([0,1,2,0,0])
	var b := PackedInt32Array([1,2,3,1,3])
	var c := PackedFloat64Array([1,4,1,0.5,20])
	var q := Route.new(p,a,b,c,0,3)
	c.fill(999)
	while q.status == "pending":
		q.step(1)
	var r: Dictionary = q.result()
	expect(r["status"] == "found" and r["cost"] == 5.5 and r["edges"] == [3,1,2], "Directed layered graph and copied costs")
	expect(solve(p,a,b,c,3,0)["status"] == "unreachable", "One-way")
	expect(solve(p,a,b,c,0,3,1.0,1,1)["status"] == "budget", "Budget")
	var rng := RandomNumberGenerator.new()
	rng.seed = 812
	for trial: int in range(20):
		p.clear()
		a.clear()
		b.clear()
		c.clear()
		for i: int in range(48):
			p.append(Vector3(i % 8, i % 3, floorf(i / 8.0)))
		for i: int in range(48):
			for j: int in range(48):
				if i != j and rng.randf() < 0.07:
					a.append(i)
					b.append(j)
					c.append(rng.randf_range(0.05,8.0))
		var exact := solve(p,a,b,c,0,47,0.0)
		var astar := solve(p,a,b,c,0,47)
		expect(exact["status"] == astar["status"], "Random graph status")
		if astar["status"] == "found":
			expect(absf(exact["cost"]-astar["cost"]) < 0.00001, "Random graph cost")
			var at: int = 0
			var sum: float = 0
			for e: int in astar["edges"]:
				expect(a[e] == at, "Path edge continuity")
				at = b[e]
				sum += c[e]
			expect(at == 47 and absf(sum-astar["cost"]) < 0.00001, "Path validation")
		expect(astar == solve(p,a,b,c,0,47,1.0,1), "Sliced parity")
	if not failed: print("DEVTOOLS_GRAPH_OK")
	quit(1 if failed else 0)
