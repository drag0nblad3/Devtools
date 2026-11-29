extends SceneTree
const Route = preload("res://runtime/grid_route.gd")
var failed := false

func _initialize() -> void:
	call_deferred("_run")

func solve(w: int, h: int, costs: PackedFloat64Array, start: int, goal: int, diag: bool = true, weight: float = 1.0, budget: int = 7, limit: int = -1) -> Dictionary:
	var q := Route.new(w, h, costs, start, goal, diag, weight, limit)
	while q.status == "pending":
		q.step(budget)
	return q.result()

func expect(ok: bool, msg: String) -> void:
	if not ok:
		push_error(msg)
		failed = true

func _run() -> void:
	var open := PackedFloat64Array()
	open.resize(25600)
	open.fill(1)
	var a := solve(160, 160, open, 0, 25599)
	var d := solve(160, 160, open, 0, 25599, true, 0.0, 1024)
	expect(a["status"] == "found" and a["expanded"] == 160 and absf(float(a["cost"]) - 159 * sqrt(2.0)) < 0.00001, "Open A*")
	expect(d["expanded"] == 25600 and is_equal_approx(float(a["cost"]), float(d["cost"])), "Open Dijkstra")
	expect(solve(2, 2, PackedFloat64Array([1, 0, 0, 1]), 0, 3)["status"] == "unreachable", "Diagonal corner")
	expect(solve(3, 2, PackedFloat64Array([1, 100, 1, 1, 1, 1]), 0, 2, false)["cost"] == 4.0, "Weighted detour")
	expect(solve(160, 160, open, 0, 25599, true, 1.0, 7, 2)["status"] == "budget", "Budget")
	var rng := RandomNumberGenerator.new()
	rng.seed = 812
	for i: int in range(20):
		var c := PackedFloat64Array()
		c.resize(400)
		for j: int in c.size():
			c[j] = 0.0 if rng.randf() < 0.19 else float(rng.randi_range(1, 5))
		c[0] = 1
		c[399] = 1
		var exact := solve(20, 20, c, 0, 399, true, 0.0)
		var astar := solve(20, 20, c, 0, 399)
		expect(exact["status"] == astar["status"], "Seeded status")
		if exact["status"] == "found":
			expect(absf(float(exact["cost"]) - float(astar["cost"])) < 0.00001, "Seeded optimality")
		expect(astar == solve(20, 20, c, 0, 399, true, 1.0, 1), "Incremental parity")
	print("DEVTOOLS_ROUTING ", a["expanded"], " vs ", d["expanded"])
	if not failed: print("DEVTOOLS_ROUTING_OK")
	quit(1 if failed else 0)
