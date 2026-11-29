extends SceneTree
const Agent = preload("res://runtime/local_agent.gd")

func _initialize() -> void:
	var a := Agent.new("a",{"value":1.0},17)
	var b := Agent.new("a",{"value":1.0},99)
	var goals: Array[Dictionary] = [{"id":"finish","legal":true,"features":{"value":1.0},"target":{"done":true}}]
	var actions: Array[Dictionary] = [{"id":"walk","requires":{"at":false},"effects":{"at":true},"cost":1.0},{"id":"work","requires":{"at":true},"effects":{"done":true},"cost":1.0}]
	a.observe({"at":false},1.0)
	a.begin(1.0,goals,actions)
	if not a.checkpoint().is_empty():
		quit(1)
		return
	var proposal: Dictionary = a.advance_plan(1.0,32)
	if proposal["status"] != "proposed" or proposal["action"] != "walk":
		quit(1)
		return
	var saved: Dictionary = a.checkpoint()
	# Variant serialization preserves 64-bit RNG state, unlike generic JSON numbers.
	var decoded: Variant = bytes_to_var(var_to_bytes(saved))
	if not b.restore_checkpoint(decoded) or b.checkpoint() != saved or b.begin(1.0,goals,actions)["token"] != proposal["token"]:
		push_error("restore pending receipt failed")
		quit(1)
		return
	for agent: RefCounted in [a,b]:
		if not agent.acknowledge(proposal["token"],true,{"at":true},2.0):
			quit(1)
			return
	var next_a: Dictionary = a.begin(2.0,goals,actions)
	var next_b: Dictionary = b.begin(2.0,goals,actions)
	if next_a != next_b or next_a["action"] != "work" or a.checkpoint() != b.checkpoint():
		quit(1)
		return
	var bad: Dictionary = b.checkpoint()
	bad["pending"] = 999
	var before: Dictionary = b.checkpoint()
	if b.restore_checkpoint(bad) or b.checkpoint() != before or Agent.new("different",{"value":1.0}).restore_checkpoint(before):
		quit(1)
		return
	print("DEVTOOLS_AGENT_CHECKPOINT_OK")
	quit(0)
