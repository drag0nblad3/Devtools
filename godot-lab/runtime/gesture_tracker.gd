extends RefCounted
## Logical pixels and monotonic milliseconds; caller owns event routing.
var _points: Dictionary = {}
var _mode: String = "idle"
var _time: float = 0.0
var _slop: float
var _hold: float
var _generation: int = 0

func _init(slop: float = 10.0, hold_ms: float = 450.0) -> void:
	_slop = slop if is_finite(slop) and slop > 0.0 else 10.0
	_hold = hold_ms if is_finite(hold_ms) and hold_ms > 0.0 else 450.0

func _tick(now: float) -> bool:
	if not is_finite(now) or now < _time:
		return false
	_time = now
	return true

func cancel(now: float) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	if not _tick(now):
		return out
	if _mode != "idle":
		out.append({"kind":"cancel","mode":_mode})
	_points.clear()
	_mode = "idle"
	return out

func sync(generation: int, now: float) -> Array[Dictionary]:
	if not _tick(now) or generation < 0 or generation == _generation:
		return []
	_generation = generation
	return cancel(now)

func down(id: int, p: Vector2, now: float) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	if not _tick(now) or not p.is_finite() or _points.has(id) or _points.size() >= 2 or _mode == "suppressed":
		return out
	_points[id] = {"start":p,"pos":p,"time":now}
	if _points.size() == 1:
		_mode = "pending"
	else:
		if _mode in ["drag","hold"]:
			out.append({"kind":"cancel","mode":_mode})
		_mode = "pinch"
		out.append({"kind":"pinch_start"})
	return out

func move(id: int, p: Vector2, now: float) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	if not _tick(now) or not p.is_finite() or not _points.has(id):
		return out
	var current: Dictionary = _points[id]
	var previous: Vector2 = current["pos"]
	current["pos"] = p
	if _mode == "pinch":
		var other: Vector2 = Vector2.ZERO
		for key: int in _points:
			if key != id:
				other = _points[key]["pos"]
				break
		var a: Vector2 = other-previous
		var b: Vector2 = other-p
		var valid: bool = a.length() > 0.000001 and b.length() > 0.000001
		out.append({"kind":"pinch","center":(p+other)*0.5,"delta":(p-previous)*0.5,"scale":b.length()/a.length() if valid else 1.0,"rotation":a.angle_to(b) if valid else 0.0})
	elif _mode == "pending" and p.distance_to(current["start"]) >= _slop:
		_mode = "drag"
		out.append({"kind":"drag_start","position":current["start"]})
		out.append({"kind":"drag","position":p,"delta":p-Vector2(current["start"])})
	elif _mode == "drag":
		out.append({"kind":"drag","position":p,"delta":p-previous})
	return out

func advance(now: float) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	if not _tick(now) or _mode != "pending":
		return out
	var current: Dictionary = _points.values()[0]
	if now-current["time"] >= _hold:
		_mode = "hold"
		out.append({"kind":"hold","position":current["pos"]})
	return out

func up(id: int, p: Vector2, now: float) -> Array[Dictionary]:
	if not _tick(now) or not p.is_finite() or not _points.has(id):
		return []
	var out: Array[Dictionary] = move(id,p,now)
	if _mode == "pending":
		out.append_array(advance(now))
	var old: String = _mode
	_points.erase(id)
	_mode = "suppressed" if not _points.is_empty() else "idle"
	match old:
		"pinch": out.append({"kind":"pinch_end"})
		"drag": out.append({"kind":"drag_end","position":p})
		"pending": out.append({"kind":"tap","position":p})
	return out
