extends RefCounted
## Conservative quality recommendation using smoothed frame times and dwell periods.
## 0 is highest quality. Caller decides which purely visual settings to change.

var level: int = 0
var max_level: int = 2
var target_ms: float = 1000.0 / 30.0
var down_seconds: float = 2.0
var up_seconds: float = 8.0
var cooldown_seconds: float = 5.0
var smoothed_ms: float = 0.0
var _slow: float = 0.0
var _fast: float = 0.0
var _cooldown: float = 0.0


func reset(new_level: int = 0) -> void:
	level = clampi(new_level, 0, maxi(max_level, 0))
	smoothed_ms = 0.0
	_slow = 0.0
	_fast = 0.0
	_cooldown = 0.0


func update(frame_ms: float, elapsed: float, eligible: bool = true) -> int:
	if not eligible:
		# Loading, backgrounding and deliberate pauses cannot trigger a shift.
		_slow = 0.0
		_fast = 0.0
		smoothed_ms = 0.0
		return level
	if not is_finite(frame_ms) or not is_finite(elapsed) or frame_ms <= 0.0 or elapsed <= 0.0 or elapsed > 0.5 or target_ms <= 0.0:
		return level
	var weight: float = 1.0 - exp(-elapsed / 0.75)
	smoothed_ms = frame_ms if smoothed_ms == 0.0 else lerpf(smoothed_ms, frame_ms, weight)
	_cooldown = maxf(0.0, _cooldown - elapsed)
	if _cooldown > 0.0:
		return level
	if smoothed_ms > target_ms * 1.15:
		_slow += elapsed
		_fast = 0.0
	elif smoothed_ms < target_ms * 0.75:
		_fast += elapsed
		_slow = 0.0
	else:
		_slow = 0.0
		_fast = 0.0
	if _slow >= down_seconds and level < max_level:
		level += 1
		_shift()
	elif _fast >= up_seconds and level > 0:
		level -= 1
		_shift()
	return level


func _shift() -> void:
	_slow = 0.0
	_fast = 0.0
	_cooldown = cooldown_seconds
