extends RefCounted
## Voice admission and lifetime bookkeeping only. Caller owns AudioStreamPlayers.
var _limit: int
var _groups: Dictionary = {}
var _voices: Dictionary = {}
var _serial: int = 0
var _time: float = 0.0

func _init(limit: int = 32) -> void:
	_limit = clampi(limit,1,256)

func set_group_limit(group: String, limit: int) -> bool:
	if group.is_empty() or group.length() > 160 or limit < 1 or limit > _limit or (_groups.size() >= 256 and not _groups.has(group)):
		return false
	var count: int = 0
	for v: Dictionary in _voices.values():
		if v["group"] == group:
			count += 1
	if count > limit:
		return false
	_groups[group] = limit
	return true

func view() -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	for v: Dictionary in _voices.values():
		out.append(v.duplicate())
	return out

func advance(now: float) -> Dictionary:
	if not is_finite(now) or now < _time:
		return {"status":"invalid","expired":[]}
	_time = now
	var expired: Array[Dictionary] = []
	for id: int in _voices.keys():
		if _voices[id]["end"] != null and _voices[id]["end"] <= now:
			expired.append(_voices[id].duplicate())
			_voices.erase(id)
	return {"status":"complete","expired":expired}

func request(group: String, priority: int, duration: float = -1.0, protected: bool = false) -> Dictionary:
	if group.is_empty() or group.length() > 160 or not is_finite(duration) or (duration != -1.0 and duration <= 0.0) or (duration > 0.0 and not is_finite(_time+duration)) or _serial >= 9223372036854775806:
		return {"status":"invalid"}
	var group_count: int = 0
	for v: Dictionary in _voices.values():
		if v["group"] == group:
			group_count += 1
	var group_full: bool = group_count >= int(_groups.get(group,_limit))
	var total_full: bool = _voices.size() >= _limit
	var victim: Dictionary = {}
	if group_full or total_full:
		for v: Dictionary in _voices.values():
			if v["protected"] or v["priority"] >= priority or (group_full and v["group"] != group):
				continue
			if victim.is_empty() or v["priority"] < victim["priority"] or (v["priority"] == victim["priority"] and v["id"] < victim["id"]):
				victim = v
		if victim.is_empty():
			return {"status":"denied"}
		_voices.erase(victim["id"])
	_serial += 1
	var voice: Dictionary = {"id":_serial,"group":group,"priority":priority,"protected":protected,"start":_time,"end":null if duration == -1.0 else _time+duration}
	_voices[_serial] = voice
	return {"status":"admitted","voice":voice.duplicate(),"stolen":victim.duplicate()}

func finish(id: int) -> bool:
	return _voices.erase(id)

func clear() -> Array[Dictionary]:
	var old: Array[Dictionary] = view()
	_voices.clear()
	return old
