extends RefCounted
## Main-thread coordinator for Godot's threaded resource loader.
## Own each requested path exclusively while in flight; not a global engine cache.
var _jobs: Dictionary = {}
var _paths: Dictionary = {}
var _cache: Dictionary = {}
var _capacity: int
var _parallel: int
var _cache_limit: int
var _serial: int = 0
var _active: int = 0
var _clock: int = 0

func _init(capacity: int = 64, parallel: int = 2, cache_limit: int = 16) -> void:
	_capacity = clampi(capacity,1,1024)
	_parallel = clampi(parallel,1,8)
	_cache_limit = clampi(cache_limit,0,256)

func request(path: String, priority: int = 0, type_hint: String = "") -> Dictionary:
	if (not path.begins_with("res://") and not path.begins_with("user://")) or path.length() > 1024 or path.contains("..") or _jobs.size() >= _capacity or _paths.has(path) or _serial >= 9223372036854775806:
		return {"status":"rejected"}
	_serial += 1
	_jobs[_serial] = {"id":_serial,"path":path,"priority":priority,"hint":type_hint,"state":"queued","cancelled":false}
	_paths[path] = _serial
	return {"status":"queued","id":_serial}

func cancel(id: int) -> bool:
	if not _jobs.has(id):
		return false
	var job: Dictionary = _jobs[id]
	if job["cancelled"]:
		return false
	job["cancelled"] = true
	return true

func _finish(job: Dictionary, status: String, resource: Resource = null) -> Dictionary:
	var id: int = job["id"]
	if job["state"] == "active":
		_active -= 1
	_jobs.erase(id)
	_paths.erase(job["path"])
	var result: Dictionary = {"id":id,"path":job["path"],"status":status}
	if resource != null and status == "loaded":
		result["resource"] = resource
	return result

func _touch(path: String, resource: Resource) -> void:
	if _cache_limit == 0:
		return
	_clock += 1
	_cache[path] = {"resource":resource,"order":_clock}
	if _cache.size() > _cache_limit:
		var victim: String = ""
		var oldest: int = _clock
		for key: String in _cache:
			if _cache[key]["order"] <= oldest:
				victim = key
				oldest = _cache[key]["order"]
		_cache.erase(victim)

func evict(path: String) -> bool:
	return _cache.erase(path)

func clear_cache() -> void:
	_cache.clear()

func stats() -> Dictionary:
	return {"pending":_jobs.size()-_active,"active":_active,"retained":_cache.size(),"capacity":_capacity}

func poll(budget: int = 16) -> Dictionary:
	if budget < 1 or budget > 1024:
		return {"status":"invalid","events":[],"used":0}
	var events: Array[Dictionary] = []
	var used: int = 0
	var progress: Array[Dictionary] = []
	# Snapshot IDs before removal; at most capacity, active at most parallel.
	# Rotate active polling when budget is smaller than the active population.
	var active_ids: Array[int] = []
	for id: int in _jobs:
		if _jobs[id]["state"] == "active":
			active_ids.append(id)
	active_ids.sort_custom(func(a: int,b: int) -> bool: return int(_jobs[a].get("polled",0)) < int(_jobs[b].get("polled",0)) or (int(_jobs[a].get("polled",0)) == int(_jobs[b].get("polled",0)) and a < b))
	for id: int in active_ids:
		if used >= budget:
			break
		var job: Dictionary = _jobs[id]
		used += 1
		_clock += 1
		job["polled"] = _clock
		var p: Array = []
		var status: int = ResourceLoader.load_threaded_get_status(job["path"],p)
		match status:
			ResourceLoader.THREAD_LOAD_IN_PROGRESS:
				progress.append({"id":id,"progress":clampf(float(p[0]),0,1) if not p.is_empty() else 0.0})
			ResourceLoader.THREAD_LOAD_LOADED:
				var resource: Resource = ResourceLoader.load_threaded_get(job["path"])
				if job["cancelled"]:
					events.append(_finish(job,"cancelled"))
				elif resource == null:
					events.append(_finish(job,"failed"))
				else:
					_touch(job["path"],resource)
					events.append(_finish(job,"loaded",resource))
			_:
				events.append(_finish(job,"cancelled" if job["cancelled"] else "failed"))
	# Retire queued cancellations before selecting starts.
	for id: int in _jobs.keys():
		if used >= budget:
			break
		var job: Dictionary = _jobs[id]
		if job["state"] == "queued" and job["cancelled"]:
			used += 1
			events.append(_finish(job,"cancelled"))
	while used < budget and _active < _parallel:
		var next: Dictionary = {}
		for job: Dictionary in _jobs.values():
			if job["state"] != "queued" or job["cancelled"]:
				continue
			if next.is_empty() or job["priority"] > next["priority"] or (job["priority"] == next["priority"] and job["id"] < next["id"]):
				next = job
		if next.is_empty():
			break
		used += 1
		var path: String = next["path"]
		if _cache.has(path) and (next["hint"].is_empty() or _cache[path]["resource"].is_class(next["hint"])):
			var resource: Resource = _cache[path]["resource"]
			_touch(path,resource)
			events.append(_finish(next,"loaded",resource))
		elif not ResourceLoader.exists(path):
			events.append(_finish(next,"missing"))
		else:
			var error: int = ResourceLoader.load_threaded_request(path,next["hint"],false,ResourceLoader.CACHE_MODE_REUSE)
			if error != OK:
				events.append(_finish(next,"failed"))
			else:
				next["state"] = "active"
				_active += 1
	return {"status":"complete" if _jobs.is_empty() else "pending","events":events,"used":used,"progress":progress}
