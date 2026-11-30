extends SceneTree
const Memory = preload("res://runtime/social_memory.gd")
func _initialize() -> void:
	var a := Memory.new()
	var b := Memory.new()
	var c := Memory.new()
	var ok: bool = a.configure(2,10.0,0.5,2.0,40.0) and b.configure() and c.configure(2,10.0,0.5,2.0,40.0)
	ok = ok and a.inspect("peer","route",0.0)["trust"] == 0.5
	ok = ok and a.verify("peer","route",1.0,0.0,2.0)["trust"] == 0.75
	ok = ok and absf(a.inspect("peer","route",10.0)["trust"]-2.0/3.0) < 1e-12
	ok = ok and a.verify("peer","stock",0.0,10.0,2.0)["trust"] == 0.25
	ok = ok and b.inspect("peer","route",10.0)["trust"] == 0.5
	ok = ok and c.restore_checkpoint(bytes_to_var(var_to_bytes(a.checkpoint())))
	ok = ok and a.verify("other","route",1.0,11.0) == c.verify("other","route",1.0,11.0)
	ok = ok and a.checkpoint() == c.checkpoint() and a.inspect("peer","route",11.0)["trust"] == 0.5
	var saved: Dictionary = a.checkpoint()
	var bad: Dictionary = saved.duplicate(true)
	bad["rows"][0]["good"] = -1.0
	ok = ok and not a.restore_checkpoint(bad) and a.checkpoint() == saved
	ok = ok and a.inspect("peer","stock",51.0)["trust"] == 0.5 and a.inspect("peer","stock",50.0)["status"] == "invalid"
	if not ok:
		push_error("social memory contract failed")
		quit(1)
		return
	print("DEVTOOLS_SOCIAL_MEMORY_OK")
	quit(0)
