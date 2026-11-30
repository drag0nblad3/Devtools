extends RefCounted
## Presentation-only gain model. Caller owns players, stream readiness and buses.
var _time: float = 0.0
var _track: String = ""
var _next: String = ""
var _start: float = 0.0
var _end: float = 0.0
var _transition: int = 0
var _groups: Dictionary = {}
var _ducks: Dictionary = {}
var _serial: int = 0

static func _id(value: String) -> bool:
	return not value.is_empty() and value.length() <= 160

static func _gain(value: float) -> bool:
	return is_finite(value) and value >= 0.0 and value <= 1.0

static func _duration(value: float) -> bool:
	return is_finite(value) and value >= 0.0 and value <= 3600.0

func define_group(id: String, base: float = 1.0, attack: float = 0.1, release: float = 0.3) -> bool:
	if not _id(id) or _groups.has(id) or _groups.size() >= 64 or not _gain(base) or not _duration(attack) or not _duration(release):
		return false
	_groups[id] = {"base":base,"attack":attack,"release":release,"from":1.0,"to":1.0,"start":_time,"end":_time}
	return true

func _envelope(g: Dictionary) -> float:
	if _time >= g["end"]:
		return g["to"]
	return lerpf(g["from"],g["to"],clampf((_time-g["start"])/(g["end"]-g["start"]),0.0,1.0))

func _retarget(id: String) -> void:
	var g: Dictionary = _groups[id]
	var target: float = 1.0
	for request: Dictionary in _ducks.values():
		if request["group"] == id:
			target = minf(target,request["gain"])
	if target == g["to"]:
		return
	var current: float = _envelope(g)
	g["from"] = current
	g["to"] = target
	g["start"] = _time
	g["end"] = _time+float(g["attack"] if target < current else g["release"])

func set_base(id: String, gain: float) -> bool:
	if not _groups.has(id) or not _gain(gain):
		return false
	_groups[id]["base"] = gain
	return true

func duck(group: String, gain: float) -> int:
	if not _groups.has(group) or not _gain(gain) or _ducks.size() >= 256 or _serial >= 9223372036854775806:
		return -1
	_serial += 1
	_ducks[_serial] = {"group":group,"gain":gain}
	_retarget(group)
	return _serial

func release_duck(token: int) -> bool:
	if not _ducks.has(token):
		return false
	var group: String = _ducks[token]["group"]
	_ducks.erase(token)
	_retarget(group)
	return true

func group_gain(id: String) -> float:
	if not _groups.has(id):
		return -1.0
	var g: Dictionary = _groups[id]
	return float(g["base"])*_envelope(g)

## One active crossfade at a time. Caller can explicitly abort to either track,
## then start a replacement. Empty initial track means fade from silence.
func transition(track: String, duration: float) -> Dictionary:
	if not _id(track) or not _duration(duration) or _transition >= 9223372036854775806:
		return {"status":"invalid"}
	if not _next.is_empty():
		return {"status":"busy","token":_transition}
	if track == _track:
		return {"status":"unchanged"}
	_transition += 1
	_next = track
	_start = _time
	_end = _time+duration
	return {"status":"started","token":_transition,"from":_track,"to":_next}

func abort(token: int, keep_incoming: bool = false) -> Dictionary:
	if _next.is_empty() or token != _transition:
		return {"status":"stale"}
	var stop: String = _track if keep_incoming else _next
	if keep_incoming: _track = _next
	_next = ""
	return {"status":"aborted","keep":_track,"stop":stop,"token":token}

func view() -> Dictionary:
	var gains: Dictionary = {}
	for id: String in _groups: gains[id] = group_gain(id)
	if _next.is_empty():
		return {"current":_track,"incoming":"","current_gain":0.0 if _track.is_empty() else 1.0,"incoming_gain":0.0,"groups":gains}
	var p: float = 1.0 if _time >= _end else clampf((_time-_start)/(_end-_start),0.0,1.0)
	return {"current":_track,"incoming":_next,"current_gain":0.0 if _track.is_empty() else cos(p*PI*0.5),"incoming_gain":sin(p*PI*0.5),"groups":gains,"progress":p,"token":_transition}

func advance(now: float) -> Dictionary:
	if not is_finite(now) or now < _time or now > 1000000000000.0:
		return {"status":"invalid"}
	_time = now
	var event: Dictionary = {}
	if not _next.is_empty() and _time >= _end:
		event = {"kind":"finished","stop":_track,"keep":_next,"token":_transition}
		_track = _next
		_next = ""
	return {"status":"complete","event":event,"mix":view()}
