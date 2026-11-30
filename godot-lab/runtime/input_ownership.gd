extends RefCounted
var _stack: Array[Dictionary] = []
var _serial: int = 0
var generation: int = 0
var _capacity: int

func _init(capacity: int = 32) -> void:
	_capacity = clampi(capacity,1,256)

func owner() -> String:
	return "" if _stack.is_empty() else _stack.back()["owner"]

func push(id: String, back_policy: String = "close") -> int:
	if id.is_empty() or id.length() > 160 or back_policy not in ["close","consume","delegate"] or _stack.size() >= _capacity or _serial >= 9223372036854775806:
		return -1
	_serial += 1
	_stack.append({"token":_serial,"owner":id,"back":back_policy})
	generation += 1
	return _serial

func pop(token: int) -> bool:
	if _stack.is_empty() or _stack.back()["token"] != token:
		return false
	_stack.pop_back()
	generation += 1
	return true

func clear() -> void:
	if not _stack.is_empty():
		_stack.clear()
		generation += 1

func allows(id: String, expected_generation: int) -> bool:
	return expected_generation == generation and id == owner()

func back() -> Dictionary:
	if _stack.is_empty():
		return {"status":"unhandled"}
	var top: Dictionary = _stack.back().duplicate()
	match top["back"]:
		"close":
			pop(top["token"])
			top["status"] = "closed"
		"consume": top["status"] = "consumed"
		"delegate": top["status"] = "delegated"
	return top
