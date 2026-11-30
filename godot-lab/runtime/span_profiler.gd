extends RefCounted
## One synchronous stack per thread. Explicit timestamps allow deterministic tests.
var _groups: Dictionary = {}
var _stack: Array[Dictionary] = []
var _serial: int = 0
var _last: int = 0
var _root_time: int = 0
var _max_groups: int = 128
var _samples: int = 256
var _depth: int = 64

func configure(groups: int = 128, samples: int = 256, depth: int = 64) -> bool:
	if not _stack.is_empty() or groups < 1 or groups > 4096 or samples < 1 or samples > 4096 or groups*samples > 1000000 or depth < 1 or depth > 1024:
		return false
	_max_groups = groups
	_samples = samples
	_depth = depth
	_groups.clear()
	_last = 0
	_root_time = 0
	return true

func begin(label: String, now: int = -1) -> int:
	if label.is_empty() or label.length() > 160 or _stack.size() >= _depth or _serial >= 9223372036854775806:
		return -1
	var t: int = Time.get_ticks_usec() if now == -1 else now
	if t < _last:
		return -1
	_last = t
	_serial += 1
	var key: String = label
	if not _groups.has(key) and _groups.size()-int(_groups.has("")) >= _max_groups:
		key = ""
	if not _groups.has(key):
		_groups[key] = {"count":0,"inclusive":0,"exclusive":0,"max":0,"recent":[],"cursor":0}
	_stack.append({"token":_serial,"key":key,"start":t,"child":0})
	return _serial

func end(token: int, now: int = -1) -> Dictionary:
	if _stack.is_empty() or _stack.back()["token"] != token:
		return {"status":"invalid"}
	var t: int = Time.get_ticks_usec() if now == -1 else now
	if t < _last:
		return {"status":"invalid"}
	var span: Dictionary = _stack.back()
	var elapsed: int = t-int(span["start"])
	var exclusive: int = elapsed-int(span["child"])
	var g: Dictionary = _groups[span["key"]]
	if exclusive < 0 or elapsed > 9223372036854775807-int(g["inclusive"]) or exclusive > 9223372036854775807-int(g["exclusive"]):
		return {"status":"overflow"}
	_last = t
	_stack.pop_back()
	g["count"] += 1
	g["inclusive"] += elapsed
	g["exclusive"] += exclusive
	g["max"] = maxi(g["max"],elapsed)
	var recent: Array = g["recent"]
	if recent.size() < _samples:
		recent.append(elapsed)
	else:
		recent[g["cursor"]] = elapsed
		g["cursor"] = (int(g["cursor"])+1)%_samples
	if _stack.is_empty():
		_root_time += elapsed
	else:
		_stack.back()["child"] += elapsed
	return {"status":"complete","elapsed_usec":elapsed,"exclusive_usec":exclusive}

func report() -> Dictionary:
	if not _stack.is_empty():
		return {"status":"open_spans"}
	var groups: Array[Dictionary] = []
	for key: String in _groups:
		var g: Dictionary = _groups[key]
		var recent: Array = g["recent"].duplicate()
		recent.sort()
		groups.append({"label":key,"count":g["count"],"inclusive_usec":g["inclusive"],"exclusive_usec":g["exclusive"],"max_usec":g["max"],"recent_count":recent.size(),"p50_usec":recent[ceili(recent.size()*0.5)-1],"p95_usec":recent[ceili(recent.size()*0.95)-1],"p99_usec":recent[ceili(recent.size()*0.99)-1],"exclusive_share":float(g["exclusive"])/float(_root_time) if _root_time > 0 else 0.0})
	groups.sort_custom(func(a: Dictionary,b: Dictionary) -> bool: return a["exclusive_usec"] > b["exclusive_usec"] or (a["exclusive_usec"] == b["exclusive_usec"] and a["label"] < b["label"]))
	return {"status":"complete","root_usec":_root_time,"groups":groups}
