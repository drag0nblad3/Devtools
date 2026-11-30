extends RefCounted
## Single writer, trusted local user:// directory; no cloud/locking.
const MAX_BYTES: int = 68000000
const Manifest = preload("res://runtime/save_manifest.gd")

static func _read(path: String, manifest: RefCounted) -> Dictionary:
	if not FileAccess.file_exists(path):
		return {"status":"missing"}
	var file := FileAccess.open(path,FileAccess.READ)
	if file == null or file.get_length() < 1 or file.get_length() > MAX_BYTES:
		return {"status":"invalid"}
	var bytes: PackedByteArray = file.get_buffer(file.get_length())
	file.close()
	var packet: Variant = bytes_to_var(bytes)
	if not packet is Dictionary:
		return {"status":"invalid"}
	if not packet.get("body") is PackedByteArray or not packet.get("sha256") is PackedByteArray or packet["sha256"].size() != 32 or Manifest._hash(packet["body"]) != packet["sha256"]:
		return {"status":"invalid"}
	var prepared: Dictionary = manifest.prepare(packet)
	if prepared.is_empty():
		return {"status":"incompatible"}
	return {"status":"valid","prepared":prepared,"bytes":bytes}

static func _atomic(path: String, bytes: PackedByteArray) -> bool:
	# Caller owns this dedicated slot path and its reserved .tmp/.bak names.
	var temp: String = path+".tmp"
	var file := FileAccess.open(temp,FileAccess.WRITE)
	if file == null:
		return false
	file.store_buffer(bytes)
	file.flush()
	var ok: bool = file.get_error() == OK
	file.close()
	if not ok:
		return false
	return DirAccess.rename_absolute(ProjectSettings.globalize_path(temp),ProjectSettings.globalize_path(path)) == OK

static func load_slot(path: String, manifest: RefCounted) -> Dictionary:
	var a: Dictionary = _read(path,manifest)
	if a["status"] == "incompatible":
		return {"status":"incompatible","source":"primary"}
	var b: Dictionary = _read(path+".bak",manifest)
	if a["status"] == "valid" and (b["status"] != "valid" or a["prepared"]["sequence"] >= b["prepared"]["sequence"]):
		var result: Dictionary = a["prepared"]
		result["status"] = "loaded"
		return result
	if b["status"] == "valid":
		var result: Dictionary = b["prepared"]
		result["status"] = "recovered"
		return result
	if b["status"] == "incompatible":
		return {"status":"incompatible","source":"backup"}
	return {"status":"missing" if a["status"] == "missing" and b["status"] == "missing" else "unrecoverable"}

static func store_slot(path: String, manifest: RefCounted, packet: Dictionary) -> Dictionary:
	var prepared: Dictionary = manifest.prepare(packet)
	if prepared.is_empty():
		return {"status":"invalid"}
	var bytes: PackedByteArray = var_to_bytes(prepared["packet"])
	if bytes.size() > MAX_BYTES:
		return {"status":"invalid"}
	var a: Dictionary = _read(path,manifest)
	var b: Dictionary = _read(path+".bak",manifest)
	if a["status"] == "incompatible" or b["status"] == "incompatible":
		return {"status":"incompatible"}
	var sequence: int = prepared["sequence"]
	if (a["status"] == "valid" and sequence <= a["prepared"]["sequence"]) or (b["status"] == "valid" and sequence <= b["prepared"]["sequence"]):
		return {"status":"stale"}
	var backup_updated: bool = a["status"] == "valid" and (b["status"] != "valid" or a["prepared"]["sequence"] >= b["prepared"]["sequence"])
	if backup_updated and not _atomic(path+".bak",a["bytes"]):
		return {"status":"io_error"}
	if not _atomic(path,bytes):
		return {"status":"io_error"}
	return {"status":"stored","sequence":sequence,"backup_updated":backup_updated}
