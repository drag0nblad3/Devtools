extends RefCounted
## Synchronous, trusted consumer rule callbacks; no scene/world access.
const Manifest = preload("res://runtime/save_manifest.gd")

class DrawReceipt extends RefCounted:
	var _rng := RandomNumberGenerator.new()
	var count: int = 0
	var active: bool = true
	var invalid: bool = false

	func next() -> float:
		if not active:
			return NAN
		count += 1
		return _rng.randf()

	func integer(maximum: int) -> int:
		if not active:
			return -1
		if maximum < 1 or maximum > 2147483647:
			invalid = true
			return -1
		count += 1
		return _rng.randi_range(0,maximum-1)

var _adapter: Dictionary = {}
var _state: Variant
var _rng := RandomNumberGenerator.new()
var _history: Array[Dictionary] = []
var _limit: int = 0
var _busy: bool = false
var revision: int = 0

static func _copy(value: Variant) -> Variant:
	return bytes_to_var(var_to_bytes(value))

static func _safe(value: Variant) -> bool:
	return Manifest._safe(value,0,[0])

func configure(adapter: Dictionary, initial: Variant, seed_value: int = 1, undo_limit: int = 32) -> bool:
	if _busy or not Manifest._id(adapter.get("id")) or not adapter.get("version") is int or adapter["version"] < 1 or undo_limit < 0 or undo_limit > 256 or not _safe(initial):
		return false
	for key: String in ["validate","apply","invariant"]:
		if not adapter.get(key) is Callable or not adapter[key].is_valid():
			return false
	_busy = true
	var ok: Variant = adapter["invariant"].call(_copy(initial))
	_busy = false
	if not ok is bool or not ok:
		return false
	_adapter = adapter.duplicate()
	_state = _copy(initial)
	_rng.seed = seed_value
	_limit = undo_limit
	_history.clear()
	revision = 0
	return true

func view() -> Variant:
	return _copy(_state)

func _validate(command: Variant) -> Dictionary:
	if not _safe(command):
		return {}
	var result: Variant = _adapter["validate"].call(_copy(_state),_copy(command))
	if not result is Dictionary or not result.get("legal") is bool or not _safe(result):
		return {}
	return _copy(result)

func preview(command: Variant) -> Dictionary:
	if _busy or _adapter.is_empty():
		return {}
	_busy = true
	var result: Dictionary = _validate(command)
	_busy = false
	if result.is_empty():
		return {}
	return {"revision":revision,"command":_copy(command),"command_bytes":var_to_bytes(command),"validation":result}

func commit(command: Variant, expected_revision: int = -1, prior: Dictionary = {}) -> Dictionary:
	if _busy or _adapter.is_empty() or expected_revision < -1 or revision >= 9223372036854775806:
		return {"status":"invalid","revision":revision}
	if (expected_revision >= 0 and expected_revision != revision) or (not prior.is_empty() and prior.get("revision") != revision):
		return {"status":"stale","revision":revision}
	if not _safe(command):
		return {"status":"invalid","revision":revision}
	if not prior.is_empty() and prior.get("command_bytes") != var_to_bytes(command):
		return {"status":"preview_mismatch","revision":revision}
	_busy = true
	var validation: Dictionary = _validate(command)
	if validation.is_empty() or not validation["legal"]:
		_busy = false
		return {"status":"invalid" if validation.is_empty() else "illegal","revision":revision,"validation":validation}
	var draws := DrawReceipt.new()
	draws._rng.state = _rng.state
	var result: Variant = _adapter["apply"].call(_copy(_state),_copy(command),draws)
	draws.active = false
	if draws.invalid or not result is Dictionary or not result.has("state") or not result.get("revealed") is bool or not result.get("reversible") is bool or not result.get("events",[]) is Array or result.get("events",[]).size() > 10000 or not _safe(result):
		_busy = false
		return {"status":"failed","revision":revision}
	var valid: Variant = _adapter["invariant"].call(_copy(result["state"]))
	if not valid is bool or not valid:
		_busy = false
		return {"status":"failed","revision":revision}
	var can_undo: bool = result["reversible"] and not result["revealed"] and draws.count == 0 and _limit > 0
	if can_undo:
		_history.append({"state":_state,"rng":_rng.state})
		if _history.size() > _limit:
			_history.pop_front()
	else:
		_history.clear()
	_state = _copy(result["state"])
	_rng.state = draws._rng.state
	revision += 1
	_busy = false
	return {"status":"committed","revision":revision,"events":_copy(result.get("events",[])),"random_calls":draws.count,"revealed":result["revealed"],"can_undo":can_undo}

func undo(expected_revision: int = -1) -> Dictionary:
	if _busy or _adapter.is_empty() or expected_revision < -1 or revision >= 9223372036854775806:
		return {"status":"invalid","revision":revision}
	if expected_revision >= 0 and expected_revision != revision:
		return {"status":"stale","revision":revision}
	if _history.is_empty():
		return {"status":"unavailable","revision":revision}
	var old: Dictionary = _history.pop_back()
	_state = old["state"]
	_rng.state = old["rng"]
	revision += 1
	return {"status":"undone","revision":revision,"can_undo":not _history.is_empty()}

func checkpoint() -> Dictionary:
	if _busy or _adapter.is_empty():
		return {}
	return {"id":_adapter["id"],"version":_adapter["version"],"state":_copy(_state),"rng":_rng.state,"revision":revision}

func restore_checkpoint(saved: Dictionary) -> bool:
	if _busy or _adapter.is_empty() or saved.get("id") != _adapter["id"] or saved.get("version") != _adapter["version"] or not saved.has("state") or not saved.get("rng") is int or not saved.get("revision") is int or saved["revision"] < 0 or not _safe(saved["state"]):
		return false
	_busy = true
	var valid: Variant = _adapter["invariant"].call(_copy(saved["state"]))
	_busy = false
	if not valid is bool or not valid:
		return false
	_state = _copy(saved["state"])
	_rng.state = saved["rng"]
	revision = saved["revision"]
	_history.clear()
	return true
