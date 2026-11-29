extends SceneTree
const Clock = preload("res://runtime/agent_clock.gd")
var _counts: Dictionary = {}

func _step(context: Dictionary) -> Dictionary:
	var id: String = context["id"]
	_counts[id] = _counts.get(id,0)+1
	return {"delay":10}

func _bad(_context: Dictionary) -> Dictionary:
	return {"delay":0}

func _initialize() -> void:
	var clock := Clock.new(1002)
	for i: int in range(1000):
		if not clock.add(str(i),i%10,10,_step):
			push_error("clock add failed")
			quit(1)
			return
	var visits: int = 0
	for t: int in range(100):
		var r: Dictionary = clock.run(t,100)
		if r["records"].size() != 100 or r["due_remaining"]:
			push_error("clock budget or cadence failed")
			quit(1)
			return
		visits += r["records"].size()
	for id: String in _counts:
		if _counts[id] != 10:
			push_error("clock fairness failed")
			quit(1)
			return
	if _counts.size() != 1000 or not clock.cancel("0") or not clock.wake("1",99) or not clock.add("bad",99,1,_bad):
		push_error("clock update failed")
		quit(1)
		return
	var result: Dictionary = clock.run(99,2)
	if result["records"].size() != 2 or result["records"][0]["id"] != "1" or result["records"][1]["status"] != "failed" or result["pending"] != 999:
		push_error("clock wake or invalid callback failed")
		quit(1)
		return
	print("DEVTOOLS_AGENT_CLOCK_OK visits=",visits," agents=",_counts.size())
	quit(0)
