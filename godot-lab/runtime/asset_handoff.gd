extends RefCounted
## Owns one AssetRequests coordinator. Main-thread only; no scene changes.
const Requests = preload("res://runtime/asset_requests.gd")
var _loader: RefCounted
var _generation: int = 0
var _state: String = "idle"
var _entries: Dictionary = {}
var _tickets: Dictionary = {}
var _failure: String = ""

func _init(capacity: int = 64, parallel: int = 2, cache_limit: int = 16) -> void:
	_loader = Requests.new(capacity,parallel,cache_limit)

static func _path(value: Variant) -> bool:
	return value is String and value.length() <= 1024 and (value.begins_with("res://") or value.begins_with("user://")) and not value.contains("..")

func begin(entries: Array[Dictionary]) -> Dictionary:
	if entries.is_empty() or entries.size() > 256 or _generation >= 9223372036854775806:
		return {"status":"invalid"}
	var next: Dictionary = {}
	var paths: Dictionary = {}
	for e: Dictionary in entries:
		var key: Variant = e.get("id")
		var path: Variant = e.get("path")
		var fallback: Variant = e.get("fallback","")
		var hint: Variant = e.get("hint","")
		if not key is String or key.is_empty() or key.length() > 160 or next.has(key) or not _path(path) or not fallback is String or (not fallback.is_empty() and not _path(fallback)) or not hint is String or hint.length() > 160 or not e.get("required",true) is bool or not e.get("priority",0) is int:
			return {"status":"invalid"}
		for p: String in [path,fallback]:
			if not p.is_empty():
				if paths.has(p):
					return {"status":"invalid"}
				paths[p] = true
		next[key] = {"id":key,"path":path,"fallback":fallback,"hint":hint,"required":e.get("required",true),"priority":e.get("priority",0),"state":"waiting","resource":null,"used_fallback":false,"progress":0.0}
	_cancel_current()
	_generation += 1
	_entries = next
	_state = "loading"
	_failure = ""
	return {"status":"loading","generation":_generation}

func _cancel_current() -> void:
	for ticket: int in _tickets:
		if _tickets[ticket]["generation"] == _generation:
			_loader.cancel(ticket)
	_entries.clear()

func cancel(generation: int) -> bool:
	if generation != _generation or _state not in ["loading","ready"]:
		return false
	_cancel_current()
	_state = "cancelled"
	return true

func view() -> Dictionary:
	var ready: int = 0
	var failed: int = 0
	var sum: float = 0.0
	for e: Dictionary in _entries.values():
		if e["state"] == "ready": ready += 1
		if e["state"] == "failed": failed += 1
		sum += e["progress"]
	return {"status":_state,"generation":_generation,"ready":ready,"failed":failed,"total":_entries.size(),"progress":sum/maxi(1,_entries.size()),"failure":_failure,"draining":_tickets.size()}

func poll(budget: int = 16) -> Dictionary:
	if budget < 1 or budget > 1024:
		return {"status":"invalid"}
	var used: int = 0
	# Submit before polling. Retired paths may temporarily reject; drain old
	# work first on subsequent polls. At most one submission per entry/poll.
	if _state == "loading":
		var keys: Array = _entries.keys()
		keys.sort_custom(func(a: String,b: String) -> bool: return _entries[a]["priority"] > _entries[b]["priority"] or (_entries[a]["priority"] == _entries[b]["priority"] and a < b))
		var occupied_paths: Dictionary = {}
		for ticket: Dictionary in _tickets.values(): occupied_paths[ticket["path"]] = true
		for key: String in keys:
			if used >= maxi(1,budget/2) or _tickets.size() >= _loader.stats()["capacity"]: break
			var e: Dictionary = _entries[key]
			if e["state"] != "waiting" or occupied_paths.has(e["path"]): continue
			used += 1
			var receipt: Dictionary = _loader.request(e["path"],e["priority"],e["hint"])
			if receipt["status"] == "queued":
				_tickets[receipt["id"]] = {"generation":_generation,"id":key,"path":e["path"]}
				e["state"] = "active"
	# Even budget=1 must advance an outstanding loader on alternate calls:
	# submission only occurs for waiting entries, and active paths are skipped.
	if used < budget:
		var result: Dictionary = _loader.poll(budget-used)
		used += result["used"]
		for p: Dictionary in result["progress"]:
			var t: Dictionary = _tickets.get(p["id"],{})
			if _state == "loading" and t.get("generation",-1) == _generation:
				_entries[t["id"]]["progress"] = p["progress"]
		for receipt: Dictionary in result["events"]:
			var ticket: Dictionary = _tickets.get(receipt["id"],{})
			_tickets.erase(receipt["id"])
			if _state != "loading" or ticket.get("generation",-1) != _generation: continue
			var e: Dictionary = _entries[ticket["id"]]
			var resource: Variant = receipt.get("resource")
			if receipt["status"] == "loaded" and resource is Resource and (e["hint"].is_empty() or resource.is_class(e["hint"])):
				e["state"] = "ready"
				e["resource"] = resource
				e["progress"] = 1.0
			elif not e["fallback"].is_empty() and not e["used_fallback"]:
				e["path"] = e["fallback"]
				e["used_fallback"] = true
				e["state"] = "waiting"
				e["progress"] = 0.0
			else:
				e["state"] = "failed"
				e["progress"] = 1.0
				if e["required"]:
					_failure = e["id"]
					_cancel_current()
					_state = "failed"
					break
		# A failure may have interrupted iteration: retire every delivered ID.
		for receipt: Dictionary in result["events"]: _tickets.erase(receipt["id"])
	if _state == "loading":
		var complete: bool = true
		for e: Dictionary in _entries.values():
			if e["state"] not in ["ready","failed"]: complete = false
		if complete: _state = "ready"
	var snapshot: Dictionary = view()
	snapshot["used"] = used
	return snapshot

func take(generation: int) -> Dictionary:
	if generation != _generation or _state != "ready":
		return {"status":"unavailable"}
	var resources: Dictionary = {}
	var missing: Array[String] = []
	var fallback: Array[String] = []
	for e: Dictionary in _entries.values():
		if e["state"] == "ready":
			resources[e["id"]] = e["resource"]
			if e["used_fallback"]: fallback.append(e["id"])
		else: missing.append(e["id"])
	_entries.clear()
	_state = "taken"
	return {"status":"complete","generation":generation,"resources":resources,"missing_optional":missing,"fallback":fallback}
