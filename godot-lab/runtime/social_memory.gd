extends RefCounted
## Private discounted evidence, independent of any agent or communication system.
var _config: Dictionary = {}
var _rows: Dictionary = {}
var _now: float = 0.0

static func _label(v: Variant) -> bool:
	return v is String and not v.is_empty() and v.length() <= 160

static func _number(v: Variant, low: float, high: float) -> bool:
	return (v is int or v is float) and is_finite(float(v)) and v >= low and v <= high

func configure(capacity: int = 128, half_life: float = 100.0, prior: float = 0.5, prior_weight: float = 2.0, max_age: float = 1000.0) -> bool:
	if not _config.is_empty() or capacity < 1 or capacity > 10000 or not _number(half_life,0.0,1e12) or half_life <= 0.0 or not _number(prior,0.0,1.0) or not _number(prior_weight,0.0,10000.0) or prior_weight <= 0.0 or not _number(max_age,0.0,1e12):
		return false
	_config = {"capacity":capacity,"half_life":half_life,"prior":prior,"prior_weight":prior_weight,"max_age":max_age}
	return true

func _valid(peer: String, context: String, now: float) -> bool:
	return not _config.is_empty() and _label(peer) and _label(context) and _number(now,_now,1e12)

func _advance(now: float) -> void:
	_now = now
	# Godot dictionary iteration order is insertion order; collect only the
	# expired prefix before mutating.
	var expired: Array[String] = []
	for k: String in _rows:
		if now-float(_rows[k]["at"]) <= _config["max_age"]:
			break
		expired.append(k)
	for k: String in expired: _rows.erase(k)

func _key(peer: String, context: String) -> String:
	return JSON.stringify([peer,context])

func _discount(k: String) -> Array[float]:
	var r: Dictionary = _rows.get(k,{})
	if r.is_empty():
		return [0.0,0.0]
	var d: float = pow(2.0,-(_now-float(r["at"]))/float(_config["half_life"]))
	return [float(r["good"])*d,float(r["bad"])*d]

func inspect(peer: String, context: String, now: float) -> Dictionary:
	if not _valid(peer,context,now):
		return {"status":"invalid"}
	_advance(now)
	var e: Array[float] = _discount(_key(peer,context))
	var trust: float = (float(_config["prior"])*float(_config["prior_weight"])+e[0])/(float(_config["prior_weight"])+e[0]+e[1])
	return {"status":"complete","peer":peer,"context":context,"trust":trust,"evidence":e[0]+e[1]}

func verify(peer: String, context: String, quality: float, now: float, weight: float = 1.0) -> Dictionary:
	if not _valid(peer,context,now) or not _number(quality,0.0,1.0) or not _number(weight,0.0,1000.0) or weight <= 0.0:
		return {"status":"invalid"}
	_advance(now)
	var k: String = _key(peer,context)
	var e: Array[float] = _discount(k)
	var good: float = e[0]+quality*weight
	var bad: float = e[1]+(1.0-quality)*weight
	var scale: float = minf(1.0,1000000.0/(good+bad))
	_rows.erase(k)
	_rows[k] = {"peer":peer,"context":context,"good":good*scale,"bad":bad*scale,"at":now}
	if _rows.size() > _config["capacity"]:
		_rows.erase(_rows.keys()[0])
	return inspect(peer,context,now)

func checkpoint() -> Dictionary:
	if _config.is_empty():
		return {}
	return {"version":1,"config":_config.duplicate(),"now":_now,"rows":_rows.values().duplicate(true)}

func restore_checkpoint(data: Dictionary) -> bool:
	if _config.is_empty() or data.get("version") != 1 or data.get("config") != _config or not _number(data.get("now"),0.0,1e12) or not data.get("rows") is Array or data["rows"].size() > _config["capacity"]:
		return false
	var now: float = data["now"]
	var previous: float = 0.0
	var next: Dictionary = {}
	for r: Variant in data["rows"]:
		if not r is Dictionary or not _label(r.get("peer")) or not _label(r.get("context")) or not _number(r.get("at"),previous,now) or now-float(r["at"]) > _config["max_age"] or not _number(r.get("good"),0.0,1000000.000001) or not _number(r.get("bad"),0.0,1000000.000001):
			return false
		var mass: float = float(r["good"])+float(r["bad"])
		var k: String = _key(r["peer"],r["context"])
		if mass <= 0.0 or mass > 1000000.000001 or next.has(k):
			return false
		previous = r["at"]
		next[k] = {"peer":r["peer"],"context":r["context"],"good":float(r["good"]),"bad":float(r["bad"]),"at":float(r["at"])}
	_rows = next
	_now = now
	return true
