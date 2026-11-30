extends RefCounted
## Exclusive bundled reservations with indexed expiry and no assignment policy.
const Agenda = preload("res://runtime/event_agenda.gd")
var _agenda: RefCounted
var _leases: Dictionary = {}
var _by_resource: Dictionary = {}
var _capacity: int
var _max_resources: int

func _init(capacity: int = 10000, max_resources: int = 32) -> void:
	_capacity = clampi(capacity,1,100000)
	_max_resources = clampi(max_resources,1,mini(256,2000000/_capacity))
	_agenda = Agenda.new(_capacity)

func _label(s: String) -> bool:
	return not s.is_empty() and s.length() <= 160

func _ready() -> bool:
	return _agenda.next_due() < 0 or _agenda.next_due() > _agenda.now()

func _ttl(ttl: int) -> bool:
	return ttl > 0 and ttl <= 9223372036854775807-_agenda.now()

func _erase(token: int) -> Dictionary:
	var l: Dictionary = _leases[token]
	for id: String in l["resources"]:
		_by_resource.erase(id)
	_leases.erase(token)
	return l

func count() -> int:
	return _leases.size()

func advance(now: int, budget: int = 100) -> Dictionary:
	var r: Dictionary = _agenda.drain(now,budget)
	if r["status"] == "invalid":
		return r
	var expired: Array[Dictionary] = []
	for e: Dictionary in r["events"]:
		expired.append(_erase(e["id"]))
	return {"status":r["status"],"expired":expired,"next_due":r["next_due"]}

func claim(owner: String, resources: Array[String], ttl: int) -> Dictionary:
	if not _label(owner) or resources.is_empty() or resources.size() > _max_resources or not _ttl(ttl):
		return {"status":"invalid"}
	var seen: Dictionary = {}
	for id: String in resources:
		if not _label(id) or seen.has(id):
			return {"status":"invalid"}
		seen[id] = true
	if not _ready():
		return {"status":"expiry_pending"}
	for id: String in resources:
		if _by_resource.has(id):
			return {"status":"conflict"}
	if _leases.size() >= _capacity:
		return {"status":"capacity"}
	var expires: int = _agenda.now()+ttl
	var token: int = _agenda.add("expire",expires)
	if token < 0:
		return {"status":"capacity"}
	var ids: Array[String] = resources.duplicate()
	ids.sort()
	var l: Dictionary = {"token":token,"owner":owner,"resources":ids,"expires":expires}
	_leases[token] = l
	for id: String in ids:
		_by_resource[id] = token
	return {"status":"granted","lease":l.duplicate(true)}

func renew(owner: String, token: int, ttl: int) -> Dictionary:
	if not _label(owner) or token < 1 or not _ttl(ttl):
		return {"status":"invalid"}
	if not _ready():
		return {"status":"expiry_pending"}
	if not _leases.has(token) or _leases[token]["owner"] != owner:
		return {"status":"not_owned"}
	var expires: int = _agenda.now()+ttl
	if not _agenda.reschedule(token,expires):
		return {"status":"invalid"}
	_leases[token]["expires"] = expires
	return {"status":"renewed","lease":_leases[token].duplicate(true)}

func release(owner: String, token: int) -> Dictionary:
	if not _label(owner) or token < 1:
		return {"status":"invalid"}
	if not _ready():
		return {"status":"expiry_pending"}
	if not _leases.has(token) or _leases[token]["owner"] != owner:
		return {"status":"not_owned"}
	if not _agenda.cancel(token):
		return {"status":"invalid"}
	_erase(token)
	return {"status":"released"}

func inspect(resource: String) -> Dictionary:
	if not _label(resource):
		return {"status":"invalid"}
	if not _ready():
		return {"status":"expiry_pending"}
	if not _by_resource.has(resource):
		return {"status":"free"}
	return {"status":"reserved","lease":_leases[_by_resource[resource]].duplicate(true)}

## Expiry agenda and resource ownership are restored as one component.
func checkpoint() -> Dictionary:
	var leases: Array[Dictionary] = []
	for l: Dictionary in _leases.values():
		leases.append(l.duplicate(true))
	leases.sort_custom(func(a: Dictionary,b: Dictionary) -> bool: return a["token"] < b["token"])
	return {"version":1,"capacity":_capacity,"max_resources":_max_resources,"agenda":_agenda.checkpoint(),"leases":leases}

func restore_checkpoint(data: Dictionary) -> bool:
	var cap: Variant = data.get("capacity")
	var maximum: Variant = data.get("max_resources")
	var agenda_data: Variant = data.get("agenda")
	var rows: Variant = data.get("leases")
	if data.get("version") != 1 or not cap is int or cap < 1 or cap > 100000 or not maximum is int or maximum < 1 or maximum > 256 or cap*maximum > 2000000 or not agenda_data is Dictionary or agenda_data.get("capacity") != cap or not rows is Array or rows.size() > cap:
		return false
	var candidate := Agenda.new(cap)
	if not candidate.restore_checkpoint(agenda_data) or candidate.count() != rows.size():
		return false
	var expiry: Dictionary = {}
	for e: Dictionary in agenda_data["events"]:
		if e["kind"] != "expire" or e["priority"] != 0 or not e["payload"].is_empty():
			return false
		expiry[e["id"]] = e["due"]
	var leases: Dictionary = {}
	var resources: Dictionary = {}
	for l: Variant in rows:
		if not l is Dictionary:
			return false
		var token: Variant = l.get("token")
		var owner: Variant = l.get("owner")
		var ids: Variant = l.get("resources")
		var expires: Variant = l.get("expires")
		if not token is int or not expiry.has(token) or leases.has(token) or not owner is String or not _label(owner) or not ids is Array or ids.is_empty() or ids.size() > maximum or not expires is int or expires != expiry[token]:
			return false
		var checked: Array[String] = []
		for id: Variant in ids:
			if not id is String or not _label(id) or resources.has(id):
				return false
			resources[id] = token
			checked.append(id)
		checked.sort()
		leases[token] = {"token":token,"owner":owner,"resources":checked,"expires":expires}
	_capacity = cap
	_max_resources = maximum
	_agenda = candidate
	_leases = leases
	_by_resource = resources
	return true
