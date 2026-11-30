extends SceneTree
const Profiler = preload("res://runtime/span_profiler.gd")

func _initialize() -> void:
	var p := Profiler.new()
	p.configure(2,3)
	var frame: int = p.begin("frame",0)
	var child: int = p.begin("ai",1)
	if p.end(frame,2)["status"] != "invalid" or p.report()["status"] != "open_spans":
		quit(1)
		return
	p.end(child,4)
	var other: int = p.begin("render",4)
	p.end(other,7)
	p.end(frame,8)
	var r: Dictionary = p.report()
	var groups: Dictionary = {}
	for g: Dictionary in r["groups"]:
		groups[g["label"]] = g
	if r["root_usec"] != 8 or groups["frame"]["exclusive_usec"] != 2 or groups["ai"]["exclusive_usec"] != 3 or groups[""]["exclusive_usec"] != 3:
		push_error("exclusive profile attribution failed")
		quit(1)
		return
	p.configure(1,3)
	var now: int = 0
	for i: int in range(1,6):
		var token: int = p.begin("work",now)
		now += i
		p.end(token,now)
	var g: Dictionary = p.report()["groups"][0]
	if g["count"] != 5 or g["inclusive_usec"] != 15 or g["recent_count"] != 3 or g["p50_usec"] != 4 or g["p95_usec"] != 5 or p.begin("work",now-1) != -1:
		quit(1)
		return
	print("DEVTOOLS_SPAN_PROFILER_OK")
	quit(0)
