extends SceneTree
const Learner = preload("res://runtime/individual_learning.gd")

func _initialize() -> void:
	var a := Learner.new()
	var b := Learner.new()
	var c := Learner.new()
	if not a.configure("a",19,8,0.5,0.4) or not b.configure("a",99,8,0.5,0.4) or not c.configure("c",19,8,0.5,0.0):
		quit(1)
		return
	var actions: Array[Dictionary] = [{"id":"a","legal":true},{"id":"b","legal":true},{"id":"forbidden","legal":false}]
	for i: int in range(20):
		var q: Dictionary = a.choose("search",actions)
		if q["action"] == "forbidden" or not a.reward(q["token"],1.0 if q["action"] == "b" else 0.0):
			quit(1)
			return
	if not c.estimates().is_empty():
		quit(1)
		return
	var pending: Dictionary = a.choose("search",actions)
	var saved: Dictionary = a.checkpoint()
	if not b.restore_checkpoint(bytes_to_var(var_to_bytes(saved))) or b.checkpoint() != saved:
		quit(1)
		return
	if b.choose("other",actions)["status"] != "awaiting_reward" or b.reward(pending["token"]+1,1.0):
		quit(1)
		return
	for learner: RefCounted in [a,b]:
		if not learner.reward(pending["token"],0.75):
			quit(1)
			return
	for i: int in range(100):
		var x: Dictionary = a.choose("context"+str(i%10),actions)
		var y: Dictionary = b.choose("context"+str(i%10),actions)
		if x != y or not a.reward(x["token"],0.3) or not b.reward(y["token"],0.3):
			quit(1)
			return
	if a.checkpoint() != b.checkpoint() or b.estimates().size() != 8:
		quit(1)
		return
	var bad: Dictionary = b.checkpoint()
	bad["serial"] = -1
	if b.restore_checkpoint(bad) or a.checkpoint() != b.checkpoint():
		quit(1)
		return
	print("DEVTOOLS_INDIVIDUAL_LEARNING_OK")
	quit(0)
