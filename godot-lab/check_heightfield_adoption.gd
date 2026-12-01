extends SceneTree
const Authority = preload("runtime/heightfield_authority.gd")
const Controller = preload("runtime/heightfield_rebuild_controller.gd")
const Manifest = preload("runtime/save_manifest.gd")
const SaveFile = preload("runtime/save_file.gd")
var _base := PackedInt32Array()

func _initialize() -> void:
	call_deferred("_run")

func _new_authority() -> Authority:
	var a := Authority.new()
	if not a.configure(9,9,4,_base,"adoption-flat-v1",8,64):
		return null
	return a

func _validate(saved: Variant) -> bool:
	if not saved is Dictionary:
		return false
	var a: Authority = _new_authority()
	return a != null and a.restore(saved)

func _run() -> void:
	_base.resize(81)
	var a: Authority = _new_authority()
	var parent := Node3D.new()
	root.add_child(parent)
	var c := Controller.new()
	var ok: bool = a != null and c.start(parent,1,4,1,4,2,2)
	ok = ok and c.invalidate(a.all_chunks(),0)
	var ids := PackedInt32Array([40])
	ok = ok and a.commit(0,ids,PackedInt32Array([0]),PackedInt32Array([4]),c.invalidate)["status"] == "committed"
	var manifest := Manifest.new()
	var schemas: Array[Dictionary] = [{"id":"terrain","version":1,"validate":_validate}]
	ok = ok and manifest.configure("terrain-adoption",schemas)
	var path: String = "user://heightfield-adoption-"+str(Time.get_ticks_usec())+".sav"
	var packet: Dictionary = manifest.capture({"terrain":a.checkpoint()},1)
	ok = ok and SaveFile.store_slot(path,manifest,packet)["status"] == "stored"
	var loaded: Dictionary = SaveFile.load_slot(path,manifest)
	ok = ok and loaded.get("status") == "loaded"
	var restored: Authority = _new_authority()
	if ok:
		ok = restored.restore(loaded["components"]["terrain"])
	c.shutdown()
	ok = ok and c.start(parent,1,4,1,4,2,2) and c.invalidate(restored.all_chunks(),restored.revision())
	var focus: Array[Vector2] = [Vector2(1,1)]
	for i: int in range(500):
		if not ok or c.stats()["dirty"] == 0:
			break
		c.dispatch(restored.snapshot,focus,1)
		c.drain(1)
		await create_timer(0.005).timeout
	ok = ok and c.stats()["dirty"] == 0 and c.stats()["published"] == 4 and restored.height_at(4,4) == 4
	ok = ok and restored.travel(1,true,c.invalidate)["status"] == "committed" and c.stats()["dirty"] == 4
	c.shutdown()
	parent.queue_free()
	for suffix: String in ["",".bak",".tmp"]:
		if FileAccess.file_exists(path+suffix):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))
	if ok:
		print("DEVTOOLS_HEIGHTFIELD_ADOPTION_OK")
	else:
		push_error("terrain standalone adoption failed")
	quit(0 if ok else 1)
