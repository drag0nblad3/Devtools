extends SceneTree
const Authority = preload("runtime/heightfield_authority.gd")
const Controller = preload("runtime/heightfield_rebuild_controller.gd")
const Worker = preload("runtime/heightfield_window_worker.gd")
func _sample(x: int,y: int) -> int:
	return (x+y)%31
func _initialize() -> void:
	var a := Authority.new()
	var ok: bool = a.configure_procedural(2049,2049,32,_sample,"procedural-fixture-v1",8,64,16)
	var index: int = 1024*2049+1024
	var old: int = _sample(1024,1024)
	var ids := PackedInt32Array([index])
	ok = ok and a.stats()["dense_samples"]==0 and a.commit(0,ids,PackedInt32Array([old]),PackedInt32Array([old+7]))["status"]=="committed"
	var saved: Dictionary = bytes_to_var(var_to_bytes(a.checkpoint()))
	var b := Authority.new()
	ok = ok and b.configure_procedural(2049,2049,32,_sample,"procedural-fixture-v1",8,64,16) and b.restore(saved)
	ok = ok and b.height_at(1024,1024)==old+7 and b.stats()["dense_samples"]==0
	var data: PackedFloat64Array = Worker.build(b.snapshot(Vector2i(32,32),1))
	ok = ok and data.size()==2+8*1089 and data[3]==old+7
	ok = ok and b.travel(1,true)["status"]=="committed" and b.height_at(1024,1024)==old and b.stats()["overrides"]==0
	if ok:
		print("DEVTOOLS_PROCEDURAL_HEIGHTFIELD_OK")
	else:
		push_error("procedural heightfield authority regression")
	quit(0 if ok else 1)
