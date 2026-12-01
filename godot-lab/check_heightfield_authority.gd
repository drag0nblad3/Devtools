extends SceneTree
const Authority = preload("runtime/heightfield_authority.gd")
const Worker = preload("runtime/heightfield_window_worker.gd")
func _initialize() -> void:
	var base := PackedInt32Array()
	base.resize(81)
	var a := Authority.new()
	var ok: bool = a.configure(9,9,4,base,"seed17",2,20)
	var indices := PackedInt32Array([40])
	var zero := PackedInt32Array([0])
	var five := PackedInt32Array([5])
	var seven := PackedInt32Array([7])
	var reject := func(_keys: Array[Vector2i],_rev: int) -> bool: return false
	ok = ok and a.commit(0,indices,zero,five,reject)["status"] == "admission" and a.revision() == 0
	var r: Dictionary = a.commit(0,indices,zero,five)
	ok = ok and r["status"] == "committed" and r["chunks"].size() == 4
	ok = ok and a.commit(1,indices,five,seven)["status"] == "committed"
	ok = ok and a.travel(2,true)["status"] == "committed"
	var saved: Dictionary = bytes_to_var(var_to_bytes(a.checkpoint()))
	var b := Authority.new()
	ok = ok and b.configure(9,9,4,base,"seed17",2,20)
	var bad: Dictionary = saved.duplicate(true)
	bad["values"] = PackedInt32Array([6])
	ok = ok and not b.restore(bad) and b.revision() == 0
	ok = ok and b.restore(saved) and b.height_at(4,4) == 5 and b.revision() == 3
	ok = ok and b.travel(3,false)["status"] == "committed" and b.height_at(4,4) == 7
	var mesh: PackedFloat64Array = Worker.build(b.snapshot(Vector2i(0,0),4))
	ok = ok and mesh.size() == 202 and mesh[2+8*24+1] == 7.0
	ok = ok and b.travel(4,true)["status"] == "committed" and b.travel(5,true)["status"] == "committed"
	ok = ok and b.height_at(4,4) == 0 and b.stats()["overrides"] == 0
	if ok:
		print("DEVTOOLS_HEIGHTFIELD_AUTHORITY_OK")
	else:
		push_error("heightfield authority regression")
	quit(0 if ok else 1)
