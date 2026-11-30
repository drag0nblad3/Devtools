extends SceneTree
const Ledger = preload("res://runtime/resource_ledger.gd")

func _initialize() -> void:
	var a := Ledger.new(4)
	var b := Ledger.new()
	if not a.define("source","food",10) or not a.define("agent","food",0,5) or not a.define("source","water",8) or not a.define("agent","water",0,8):
		quit(1)
		return
	var rev: int = a.revision
	var legs: Array[Dictionary] = [{"owner":"source","resource":"food","delta":-3},{"owner":"agent","resource":"food","delta":3},{"owner":"source","resource":"water","delta":-4},{"owner":"agent","resource":"water","delta":4}]
	if a.transact(legs,rev)["status"] != "committed" or a.revision != rev+1 or a.account("agent","food")["balance"] != 3 or a.account("source","water")["balance"] != 4:
		quit(1)
		return
	var saved: Dictionary = a.checkpoint()
	if a.transfer("source","agent","food",3)["status"] != "capacity" or a.transfer("source","agent","food",1,rev)["status"] != "stale" or a.checkpoint() != saved:
		quit(1)
		return
	legs = [{"owner":"agent","resource":"food","delta":1}]
	if a.transact(legs)["status"] != "unbalanced" or a.checkpoint() != saved or a.transact(legs,-1,true)["status"] != "committed":
		quit(1)
		return
	saved = a.checkpoint()
	if not b.restore_checkpoint(bytes_to_var(var_to_bytes(saved))) or b.checkpoint() != saved:
		quit(1)
		return
	for model: RefCounted in [a,b]:
		if model.transfer("source","agent","food",1)["status"] != "committed":
			quit(1)
			return
	if a.checkpoint() != b.checkpoint():
		quit(1)
		return
	var bad: Dictionary = b.checkpoint()
	bad["accounts"][0]["balance"] = -1
	if b.restore_checkpoint(bad) or a.checkpoint() != b.checkpoint():
		quit(1)
		return
	var big := Ledger.new()
	big.define("a","x",Ledger.LIMIT)
	big.define("b","x",0)
	legs = [{"owner":"a","resource":"x","delta":-Ledger.LIMIT},{"owner":"a","resource":"x","delta":-1}]
	if big.transact(legs,-1,true)["status"] != "overflow" or big.account("a","x")["balance"] != Ledger.LIMIT:
		quit(1)
		return
	print("DEVTOOLS_RESOURCE_LEDGER_OK")
	quit(0)
