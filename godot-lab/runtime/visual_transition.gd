extends RefCounted
## Caller-clocked presentation channels; no Tween lifetime or game callbacks.
var _from: Dictionary = {}
var _to: Dictionary = {}
var _start: float = 0.0
var _duration: float = 0.0
var _now: float = 0.0
var _smooth: bool = true
var _configured: bool = false

func _valid(values: Dictionary) -> bool:
	if values.size() > 128:
		return false
	for key: Variant in values:
		if not key is String or str(key).is_empty() or str(key).length() > 100 or (not values[key] is float and not values[key] is int) or not is_finite(float(values[key])):
			return false
	return true

func configure(initial: Dictionary) -> bool:
	if not _valid(initial):
		return false
	_from = initial.duplicate()
	_to = initial.duplicate()
	_start = 0.0
	_duration = 0.0
	_now = 0.0
	_configured = true
	return true

func sample(now: float) -> Dictionary:
	if not _configured or not is_finite(now) or now < _now:
		return {"status":"invalid"}
	_now = now
	var t := clampf((now-_start)/_duration,0.0,1.0) if _duration > 0.0 else 1.0
	var w := t*t*(3.0-2.0*t) if _smooth else t
	var values: Dictionary = {}
	for key: String in _to:
		values[key] = float(_from[key])*(1.0-w)+float(_to[key])*w
	return {"status":"complete" if t == 1.0 else "pending","values":values}

func retarget(now: float, values: Dictionary, duration: float = 0.2, smooth: bool = true) -> Dictionary:
	if not _valid(values) or not is_finite(duration) or duration < 0.0:
		return {"status":"invalid"}
	for key: String in values:
		if not _to.has(key):
			return {"status":"invalid"}
	var current := sample(now)
	if current["status"] == "invalid":
		return current
	_from = current["values"]
	_to.merge(values,true)
	_start = now
	_duration = duration
	_smooth = smooth
	return sample(now)
