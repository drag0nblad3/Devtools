extends SceneTree
const Snapshot = preload("res://runtime/graph_snapshot.gd")
const Route = preload("res://runtime/graph_route.gd")
const Worker = preload("res://runtime/route_worker.gd")

func _initialize() -> void:
	call_deferred("_run")

func solve(q: RefCounted) -> Dictionary:
	while q.status == "pending":
		q.step(7)
	return q.result()

func _run() -> void:
	var positions := PackedVector3Array()
	var a := PackedInt32Array()
	var b := PackedInt32Array()
	var c := PackedFloat64Array()
	for i: int in range(128):
		positions.append(Vector3(i, 0, 0))
		if i > 0:
			a.append(i - 1)
			b.append(i)
			c.append(1.0)
			a.append(i)
			b.append(i - 1)
			c.append(1.5)
	var snapshot := Snapshot.new(positions, a, b, c, 9)
	if not snapshot.valid or snapshot.edge_count() != 254:
		quit(1)
		return
	var direct_work: int = 0
	var shared_work: int = snapshot.edge_count()
	for i: int in range(24):
		var start: int = i * 3
		var goal: int = 127 - i
		var direct := Route.new(positions, a, b, c, start, goal)
		var shared: RefCounted = Route.from_snapshot(snapshot, start, goal)
		if solve(direct) != solve(shared):
			push_error("Snapshot search parity")
			quit(1)
			return
		direct_work += snapshot.edge_count()
	c.fill(100.0)
	var isolated: Dictionary = solve(Route.from_snapshot(snapshot, 0, 127))
	if isolated["cost"] != 127.0:
		push_error("Snapshot source isolation")
		quit(1)
		return
	var worker := Worker.new()
	if not worker.start_worker(2):
		quit(1)
		return
	worker.set_revision(9)
	var id: int = worker.submit_snapshot(snapshot, 0, 127, 9)
	var stale: int = worker.submit_snapshot(snapshot, 0, 127, 8)
	var deadline: int = Time.get_ticks_msec() + 10000
	var ok: bool = false
	while Time.get_ticks_msec() < deadline and not ok:
		for item: Dictionary in worker.drain():
			ok = item["id"] == id and item["revision"] == 9 and item["result"]["cost"] == 127.0
		await create_timer(0.005).timeout
	worker.shutdown()
	if not ok or stale != -1:
		push_error("Shared graph worker parity")
		quit(1)
		return
	print("DEVTOOLS_GRAPH_SNAPSHOT_OK ", direct_work, " -> ", shared_work, " edges indexed")
	quit(0)
