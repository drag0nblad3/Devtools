extends SceneTree
const Probe = preload("res://runtime/hotspot_probe.gd")

func _initialize() -> void:
	var probe := Probe.new()
	probe.capacity = 4
	for i: int in range(1, 9):
		probe.record("routing", float(i))
	probe.record("other", 2.0)
	probe.enabled = false
	probe.record("routing", 1000.0)
	var rows: Array[Dictionary] = probe.report()
	if rows.size() != 2 or rows[0]["label"] != "routing" or rows[0]["count"] != 8 or rows[0]["total_ms"] != 36.0 or rows[0]["recent_count"] != 4 or rows[0]["recent_p95_ms"] != 8.0:
		push_error("Hotspot aggregate mismatch")
		quit(1)
		return
	probe.clear()
	if not probe.report().is_empty():
		quit(1)
		return
	print("DEVTOOLS_HOTSPOTS_OK")
	quit(0)
