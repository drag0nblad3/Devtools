extends RefCounted
## Explicit opt-in debug-only inspection of consumer-supplied data.
const Manifest = preload("res://runtime/save_manifest.gd")
var _providers: Dictionary = {}
var _enabled: bool = false
var _busy: bool = false
var _max_bytes: int
var _serial: int = 0

func _init(max_bytes: int = 65536) -> void:
	_max_bytes = clampi(max_bytes,256,1048576)

func enable(value: bool) -> bool:
	if _busy:
		return false
	_enabled = value and OS.is_debug_build()
	return _enabled == value

func register(kind: String, provider: Callable) -> bool:
	if _busy or not OS.is_debug_build() or not Manifest._id(kind) or not provider.is_valid() or _providers.has(kind) or _providers.size() >= 64:
		return false
	_providers[kind] = provider
	return true

func unregister(kind: String) -> bool:
	return not _busy and _providers.erase(kind)

func inspect(kind: String, id: String) -> Dictionary:
	if not _enabled or not OS.is_debug_build():
		return {"status":"disabled"}
	if _busy or not Manifest._id(id) or not _providers.has(kind) or _serial >= 9223372036854775806:
		return {"status":"invalid"}
	_busy = true
	var candidate: Variant = _providers[kind].call(id)
	_busy = false
	if candidate == null:
		return {"status":"missing"}
	if not candidate is Dictionary or not Manifest._safe(candidate,0,[0]):
		return {"status":"invalid_data"}
	var bytes: PackedByteArray = var_to_bytes(candidate)
	if bytes.size() > _max_bytes:
		return {"status":"oversize"}
	_serial += 1
	return {"status":"complete","serial":_serial,"kind":kind,"id":id,"data":bytes_to_var(bytes)}
