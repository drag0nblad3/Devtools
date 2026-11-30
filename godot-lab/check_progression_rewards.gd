extends SceneTree
const Progress = preload("res://runtime/progression.gd")
const Rewards = preload("res://runtime/reward_pool.gd")
var _rng := RandomNumberGenerator.new()
func _roll(maximum: int) -> int:
	return _rng.randi_range(0,maximum-1)
func _initialize() -> void:
	var a := Progress.new()
	var b := Progress.new()
	var defs: Array[Dictionary] = [{"id":"b","requires":["a"],"cost":3},{"id":"a"}]
	if not a.configure(defs) or not b.configure(defs) or a.unlock("b")["status"] != "blocked" or a.available() != ["a"]:
		quit(1)
		return
	a.unlock("a")
	if a.unlock("b",0)["status"] != "stale" or a.unlock("b")["cost"] != 3 or not b.restore_checkpoint(a.checkpoint()):
		quit(1)
		return
	var bad: Dictionary = a.checkpoint()
	bad["unlocked"] = ["b"]
	var cycle: Array[Dictionary] = [{"id":"a","requires":["b"]},{"id":"b","requires":["a"]}]
	if b.restore_checkpoint(bad) or b.configure(cycle) or a.checkpoint() != b.checkpoint():
		quit(1)
		return
	var pool := Rewards.new()
	var rows: Array[Dictionary] = [{"id":"a","weight":1,"cost":2,"max_count":2},{"id":"b","weight":5,"cost":3},{"id":"excluded","weight":99}]
	if not pool.configure(rows):
		quit(1)
		return
	_rng.seed = 19
	var first: Dictionary = pool.draw(_roll,5,7,["a","b"])
	_rng.seed = 19
	if first != pool.draw(_roll,5,7,["a","b"]) or first["status"] != "exhausted" or first["spent"] != 7 or first["selected"].size() != 3:
		quit(1)
		return
	print("DEVTOOLS_PROGRESSION_REWARDS_OK")
	quit(0)
