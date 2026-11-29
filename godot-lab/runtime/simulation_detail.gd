extends RefCounted
## Deterministic optional processing detail. Never skip mandatory simulation rules.
var _tiers: Array[Dictionary] = []
var _items: Dictionary = {}
var _capacity: int = 0
var _tick: int = 0

func configure(tiers: Array[Dictionary], capacity: int = 100000) -> bool:
	if tiers.is_empty() or tiers.size() > 16 or capacity < 1 or capacity > 1000000:
		return false
	var seen: Dictionary = {}
	var previous_enter: float = -1.0
	var previous_exit: float = -1.0
	var previous_interval: int = 0
	for i: int in range(tiers.size()):
		var t: Dictionary = tiers[i]
		var id: Variant = t.get("id")
		var interval: Variant = t.get("interval")
		if not id is String or id.is_empty() or seen.has(id) or not interval is int or interval < 1 or interval < previous_interval:
			return false
		seen[id] = true
		previous_interval = interval
		if i == tiers.size()-1:
			if t.has("enter") or t.has("exit"):
				return false
		else:
			var enter: Variant = t.get("enter")
			var exit: Variant = t.get("exit")
			if not (enter is int or enter is float) or not (exit is int or exit is float) or not is_finite(float(enter)) or not is_finite(float(exit)) or enter < 0.0 or enter <= previous_enter or exit < enter or exit <= previous_exit:
				return false
			previous_enter = enter
			previous_exit = exit
	_tiers = tiers.duplicate(true)
	_items.clear()
	_capacity = capacity
	_tick = 0
	return true

func update(id: String, position: Vector3, observers: PackedVector3Array, tick: int, critical: bool = false) -> Dictionary:
	if _capacity == 0 or id.is_empty() or not position.is_finite() or observers.size() > 64 or tick < _tick:
		return {"status":"invalid"}
	var distance: float = INF
	for p: Vector3 in observers:
		if not p.is_finite():
			return {"status":"invalid"}
		distance = minf(distance,position.distance_to(p))
	if not _items.has(id) and _items.size() >= _capacity:
		return {"status":"capacity"}
	_tick = tick
	var old: Dictionary = _items.get(id,{})
	var level: int = old.get("level",_tiers.size()-1)
	if critical:
		level = 0
	else:
		while level > 0 and distance <= _tiers[level-1]["enter"]:
			level -= 1
		while level < _tiers.size()-1 and distance > _tiers[level]["exit"]:
			level += 1
	var tier: Dictionary = _tiers[level]
	var interval: int = tier["interval"]
	var phase: int = posmod(hash(id),interval)
	var due: bool = critical or (not old.is_empty() and level < old["level"]) or tick%interval == phase
	var last: int = old.get("last",-1)
	var run: bool = due and last != tick
	_items[id] = {"level":level,"last":tick if run else last}
	return {"status":"complete","tier":tier["id"],"level":level,"interval":interval,"changed":old.is_empty() or level != old.get("level"),"run":run,"distance":distance if is_finite(distance) else null}

func remove(id: String) -> bool:
	return _items.erase(id)
