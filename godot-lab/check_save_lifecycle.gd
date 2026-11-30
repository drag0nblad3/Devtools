extends SceneTree
const Manifest = preload("res://runtime/save_manifest.gd")
const SaveFile = preload("res://runtime/save_file.gd")
const BIG: int = 9223372036854770000

func _validate_old(v: Variant) -> bool:
	return v is Dictionary and v.get("n") is int

func _validate_new(v: Variant) -> bool:
	return v is Dictionary and v.get("count") is int and v.get("ready") == true

func _migrate(v: Variant) -> Variant:
	return {"count":v["n"],"ready":true}

func _initialize() -> void:
	var old := Manifest.new()
	var current := Manifest.new()
	var a: Array[Dictionary] = [{"id":"world","version":1,"validate":_validate_old}]
	var b: Array[Dictionary] = [{"id":"world","version":2,"validate":_validate_new,"migrations":{1:_migrate}}]
	if not old.configure("fixture",a) or not current.configure("fixture",b):
		quit(1)
		return
	var packet: Dictionary = old.capture({"world":{"n":BIG}},1)
	var ready: Dictionary = current.prepare(packet)
	if ready.is_empty() or ready["components"]["world"]["count"] != BIG or ready["migrated"].size() != 1 or not old.prepare(ready["packet"]).is_empty():
		quit(1)
		return
	var tampered: Dictionary = packet.duplicate(true)
	var bytes: PackedByteArray = tampered["body"]
	bytes[0] = bytes[0]^1
	tampered["body"] = bytes
	if not current.prepare(tampered).is_empty():
		quit(1)
		return
	var path: String = "user://devtools-save-fixture-"+str(OS.get_process_id())+"-"+str(Time.get_ticks_usec())+".bin"
	var success: bool = SaveFile.store_slot(path,current,packet)["status"] == "stored"
	success = success and SaveFile.store_slot(path,current,old.capture({"world":{"n":BIG-1}},2))["status"] == "stored"
	success = success and SaveFile.load_slot(path,current)["components"]["world"]["count"] == BIG-1
	success = success and SaveFile.store_slot(path,current,packet)["status"] == "stale"
	success = success and SaveFile.load_slot(path,old)["status"] == "incompatible"
	success = success and SaveFile.store_slot(path,old,old.capture({"world":{"n":BIG}},3))["status"] == "incompatible"
	success = success and SaveFile.load_slot(path,current)["sequence"] == 2
	var file := FileAccess.open(path,FileAccess.WRITE)
	if file == null:
		quit(1)
		return
	file.store_buffer(PackedByteArray([0,0,0,0]))
	file.close()
	var recovered: Dictionary = SaveFile.load_slot(path,current)
	success = success and recovered["status"] == "recovered" and recovered["components"]["world"]["count"] == BIG
	success = success and SaveFile.store_slot(path,current,old.capture({"world":{"n":BIG-2}},3))["status"] == "stored"
	success = success and SaveFile.load_slot(path,current)["sequence"] == 3
	for suffix: String in ["",".bak",".tmp",".bak.tmp"]:
		if FileAccess.file_exists(path+suffix):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))
	if not success:
		push_error("native save lifecycle failed")
		quit(1)
		return
	print("DEVTOOLS_SAVE_LIFECYCLE_OK int64=verified recovery=verified")
	quit(0)
