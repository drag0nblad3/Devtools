extends RefCounted
## Native hysteretic preset application. Caller supplies real frame duration
## and an atomic application callback; profiles contain decorative settings
## only. Important gameplay feedback must bypass discretionary budgets.
var _profiles: Array[Dictionary] = []
var _apply: Callable
var _index: int = 0
var _target: float = 16.67
var _down: int = 8
var _up: int = 90
var _cooldown: int = 30
var _headroom: float = 0.7
var _slow: int = 0
var _fast: int = 0
var _remaining: int = 0

func configure(profiles: Array[Dictionary], apply: Callable, initial: int, target_ms: float = 16.67, down_frames: int = 8, up_frames: int = 90, cooldown: int = 30, headroom: float = 0.7) -> bool:
	if profiles.is_empty() or profiles.size() > 32 or initial < 0 or initial >= profiles.size() or not apply.is_valid() or not is_finite(target_ms) or target_ms <= 0 or down_frames < 1 or up_frames < 1 or cooldown < 0 or not is_finite(headroom) or headroom <= 0 or headroom >= 1:
		return false
	var ids: Dictionary = {}
	for p: Dictionary in profiles:
		if not p.get("id") is String or str(p["id"]).is_empty() or ids.has(p["id"]) or not p.get("settings") is Dictionary:
			return false
		ids[p["id"]] = true
	if apply.call(profiles[initial]["settings"].duplicate(true)) != true:
		return false
	_profiles = profiles.duplicate(true)
	_apply = apply
	_index = initial
	_target = target_ms
	_down = down_frames
	_up = up_frames
	_cooldown = cooldown
	_headroom = headroom
	_slow = 0
	_fast = 0
	_remaining = 0
	return true

func level() -> String:
	return "" if _profiles.is_empty() else str(_profiles[_index]["id"])

func observe(duration_ms: float) -> Dictionary:
	if _profiles.is_empty() or not is_finite(duration_ms) or duration_ms < 0.0:
		return {"status":"invalid"}
	if _remaining > 0:
		_remaining -= 1
		return {"status":"cooldown","level":level()}
	_slow = mini(_down,_slow+1) if duration_ms > _target else 0
	_fast = mini(_up,_fast+1) if duration_ms < _target*_headroom else 0
	var next: int = _index
	if _slow >= _down and _index > 0:
		next -= 1
	elif _fast >= _up and _index < _profiles.size()-1:
		next += 1
	if next == _index:
		return {"status":"stable","level":level()}
	_slow = 0
	_fast = 0
	_remaining = _cooldown
	if _apply.call(_profiles[next]["settings"].duplicate(true)) != true:
		return {"status":"rejected","level":level()}
	var before := level()
	_index = next
	return {"status":"changed","from":before,"level":level()}
