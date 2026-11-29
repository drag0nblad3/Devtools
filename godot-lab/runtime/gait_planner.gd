extends RefCounted
## Visual world-space foot locking and bounded swing scheduling.
## Caller provides grounded desired foot positions and applies IK to model joints.
var max_swings: int = 1
var stride_threshold: float = 0.45
var swing_duration: float = 0.24
var lift: float = 0.15
var _feet: Array[Dictionary] = []
var _cursor: int = 0

func reset(positions: PackedVector3Array) -> bool:
	if positions.size() < 2 or positions.size() > 32:
		return false
	for p: Vector3 in positions:
		if not p.is_finite():
			return false
	_feet.clear()
	for p: Vector3 in positions:
		_feet.append({"at": p, "from": p, "to": p, "elapsed": 0.0, "swing": false})
	_cursor = 0
	return true

func advance(desired: PackedVector3Array, dt: float) -> bool:
	if _feet.is_empty() or desired.size() != _feet.size() or not is_finite(dt) or dt < 0.0 or dt > 0.5 or max_swings < 1 or max_swings >= _feet.size() or not is_finite(stride_threshold) or stride_threshold <= 0.0 or not is_finite(swing_duration) or swing_duration <= 0.0 or not is_finite(lift) or lift < 0.0:
		return false
	for p: Vector3 in desired:
		if not p.is_finite():
			return false
	# Advance existing swings first; stance feet stay exactly in world space.
	var active: int = 0
	for f: Dictionary in _feet:
		if not f["swing"]:
			continue
		f["elapsed"] = float(f["elapsed"]) + dt
		var t: float = clampf(float(f["elapsed"]) / swing_duration, 0.0, 1.0)
		var a: Vector3 = f["from"]
		var b: Vector3 = f["to"]
		var blend: float = t * t * (3.0 - 2.0 * t)
		f["at"] = a.lerp(b, blend) + Vector3.UP * (lift * sin(PI * t))
		if t >= 1.0:
			f["at"] = b
			f["swing"] = false
		else:
			active += 1
	# Stable round-robin tie-breaking, largest displacement first.
	while active < max_swings:
		var chosen: int = -1
		var best: float = stride_threshold
		for j: int in _feet.size():
			var i: int = (_cursor + j) % _feet.size()
			var f: Dictionary = _feet[i]
			if f["swing"]:
				continue
			var p: Vector3 = f["at"]
			var distance: float = p.distance_to(desired[i])
			if distance > best:
				best = distance
				chosen = i
		if chosen < 0:
			break
		var foot: Dictionary = _feet[chosen]
		foot["from"] = foot["at"]
		foot["to"] = desired[chosen]
		foot["elapsed"] = 0.0
		foot["swing"] = true
		active += 1
		_cursor = (chosen + 1) % _feet.size()
	return true

func positions() -> PackedVector3Array:
	var out := PackedVector3Array()
	for f: Dictionary in _feet:
		out.append(f["at"])
	return out

func swinging() -> PackedInt32Array:
	var out := PackedInt32Array()
	for i: int in _feet.size():
		if _feet[i]["swing"]:
			out.append(i)
	return out
