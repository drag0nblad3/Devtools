extends RefCounted
## Moving point index for local sensing and neighbor searches.
var _size: float
var _capacity: int
var _points: Dictionary = {}
var _buckets: Dictionary = {}

func _init(cell_size: float = 4.0, capacity: int = 100000) -> void:
	_size = cell_size if is_finite(cell_size) and cell_size > 0.0 else 4.0
	_capacity = clampi(capacity,1,1000000)

func _valid(p: Vector3) -> bool:
	return p.is_finite() and absf(p.x/_size) < 1000000000.0 and absf(p.y/_size) < 1000000000.0 and absf(p.z/_size) < 1000000000.0

func _cell(p: Vector3) -> Vector3i:
	return Vector3i(floori(p.x/_size),floori(p.y/_size),floori(p.z/_size))

func _detach(id: String, cell: Vector3i) -> void:
	var bucket: Dictionary = _buckets[cell]
	bucket.erase(id)
	if bucket.is_empty():
		_buckets.erase(cell)

func put(id: String, position: Vector3) -> bool:
	if id.is_empty() or not _valid(position) or (not _points.has(id) and _points.size() >= _capacity):
		return false
	var cell: Vector3i = _cell(position)
	if _points.has(id):
		var previous: Vector3i = _points[id]["cell"]
		if previous != cell:
			_detach(id,previous)
	if not _buckets.has(cell):
		_buckets[cell] = {}
	_buckets[cell][id] = true
	_points[id] = {"position":position,"cell":cell}
	return true

func remove(id: String) -> bool:
	if not _points.has(id):
		return false
	_detach(id,_points[id]["cell"])
	_points.erase(id)
	return true

func count() -> int:
	return _points.size()

func radius(center: Vector3, distance_limit: float, max_checks: int = 10000, max_cells: int = 10000) -> Dictionary:
	if not _valid(center) or not is_finite(distance_limit) or distance_limit < 0.0 or max_checks < 1 or max_cells < 1 or max_cells > 1000000:
		return {"status":"invalid"}
	var extent := Vector3.ONE * distance_limit
	if not _valid(center-extent) or not _valid(center+extent):
		return {"status":"invalid"}
	var lo: Vector3i = _cell(center-extent)
	var hi: Vector3i = _cell(center+extent)
	var dx: int = hi.x-lo.x+1
	var dy: int = hi.y-lo.y+1
	var dz: int = hi.z-lo.z+1
	if dx > max_cells or dy > max_cells or dz > max_cells or float(dx)*float(dy)*float(dz) > float(max_cells):
		return {"status":"range_limit","hits":[],"checks":0,"cells":0}
	var hits: Array[Dictionary] = []
	var checks: int = 0
	var cells: int = 0
	var r2: float = distance_limit*distance_limit
	for z: int in range(lo.z,hi.z+1):
		for y: int in range(lo.y,hi.y+1):
			for x: int in range(lo.x,hi.x+1):
				cells += 1
				var bucket: Dictionary = _buckets.get(Vector3i(x,y,z),{})
				for id: String in bucket:
					if checks >= max_checks:
						hits.sort_custom(func(a: Dictionary,b: Dictionary) -> bool: return a["id"] < b["id"])
						return {"status":"budget","hits":hits,"checks":checks,"cells":cells}
					checks += 1
					var p: Vector3 = _points[id]["position"]
					var d2: float = center.distance_squared_to(p)
					if d2 <= r2:
						hits.append({"id":id,"position":p,"distance_squared":d2})
	hits.sort_custom(func(a: Dictionary,b: Dictionary) -> bool: return a["id"] < b["id"])
	return {"status":"complete","hits":hits,"checks":checks,"cells":cells}
