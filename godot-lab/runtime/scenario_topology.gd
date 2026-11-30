extends RefCounted
## Constructive connected grid topology. Geometry and gameplay validation are separate.
static func _neighbors(i: int,w: int,h: int) -> Array[int]:
	var result: Array[int] = []
	var x: int = i%w
	var y: int = i/w
	if x > 0: result.append(i-1)
	if x+1 < w: result.append(i+1)
	if y > 0: result.append(i-w)
	if y+1 < h: result.append(i+w)
	return result

static func _expand(i: int,w: int,h: int,occupied: Dictionary,frontier: Array[Vector2i]) -> void:
	for j: int in _neighbors(i,w,h):
		if not occupied.has(j):
			frontier.append(Vector2i(i,j))

static func _edge(a: int,b: int) -> Vector2i:
	return Vector2i(mini(a,b),maxi(a,b))

static func generate(w: int,h: int,rooms: int,loops: int,seed_value: int) -> Dictionary:
	if w < 1 or h < 1 or w > 256 or h > 256 or rooms < 1 or rooms > mini(w*h,4096) or loops < 0 or loops > 8192:
		return {}
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_value
	var start: int = rng.randi_range(0,w*h-1)
	var occupied: Dictionary = {start:true}
	var frontier: Array[Vector2i] = []
	var edges: Array[Vector2i] = []
	var seen: Dictionary = {}
	_expand(start,w,h,occupied,frontier)
	while occupied.size() < rooms and not frontier.is_empty():
		var k: int = rng.randi_range(0,frontier.size()-1)
		var pair: Vector2i = frontier[k]
		frontier[k] = frontier.back()
		frontier.pop_back()
		if occupied.has(pair.y):
			continue
		occupied[pair.y] = true
		var e: Vector2i = _edge(pair.x,pair.y)
		edges.append(e)
		seen[e] = true
		_expand(pair.y,w,h,occupied,frontier)
	var extras: Array[Vector2i] = []
	for a: int in occupied:
		for b: int in _neighbors(a,w,h):
			if a < b and occupied.has(b) and not seen.has(Vector2i(a,b)):
				extras.append(Vector2i(a,b))
	var added: int = 0
	while added < loops and not extras.is_empty():
		var k: int = rng.randi_range(0,extras.size()-1)
		edges.append(extras[k])
		extras[k] = extras.back()
		extras.pop_back()
		added += 1
	var ids: Array = occupied.keys()
	ids.sort()
	edges.sort_custom(func(a: Vector2i,b: Vector2i) -> bool: return a.x < b.x or (a.x == b.x and a.y < b.y))
	return {"width":w,"height":h,"start":start,"rooms":ids,"edges":edges,"loops":added,"status":"complete" if added == loops else "loop_shortfall"}

static func distances(adjacency: Dictionary,start: int) -> Dictionary:
	if not adjacency.has(start):
		return {}
	var d: Dictionary = {start:0}
	var queue: Array[int] = [start]
	var cursor: int = 0
	while cursor < queue.size():
		var a: int = queue[cursor]
		cursor += 1
		for b: int in adjacency[a]:
			if not d.has(b):
				d[b] = d[a]+1
				queue.append(b)
	return d

static func index(graph: Dictionary) -> Dictionary:
	var w: Variant = graph.get("width")
	var h: Variant = graph.get("height")
	var rooms: Variant = graph.get("rooms")
	var edges: Variant = graph.get("edges")
	var start: Variant = graph.get("start")
	if not w is int or not h is int or w < 1 or h < 1 or w > 256 or h > 256 or not rooms is Array or rooms.is_empty() or rooms.size() > 4096 or not edges is Array or edges.size() > 8192 or not start is int:
		return {}
	var adj: Dictionary = {}
	for a: Variant in rooms:
		if not a is int or a < 0 or a >= w*h or adj.has(a):
			return {}
		adj[a] = []
	if not adj.has(start):
		return {}
	var seen: Dictionary = {}
	for edge: Variant in edges:
		if not edge is Vector2i or not adj.has(edge.x) or not adj.has(edge.y) or not _neighbors(edge.x,w,h).has(edge.y):
			return {}
		var canonical: Vector2i = _edge(edge.x,edge.y)
		if seen.has(canonical):
			return {}
		seen[canonical] = true
		adj[edge.x].append(edge.y)
		adj[edge.y].append(edge.x)
	return adj if distances(adj,start).size() == adj.size() else {}

static func place(graph: Dictionary,count: int,min_distance: int,anchors: Array[int],excluded: Array[int],seed_value: int,max_checks: int = 128) -> Dictionary:
	var adj: Dictionary = index(graph)
	if adj.is_empty() or count < 0 or count > 128 or min_distance < 0 or min_distance > 4096 or anchors.size() > 128 or excluded.size() > 4096 or max_checks < 0 or max_checks > 256:
		return {"status":"invalid"}
	var blocked: Dictionary = {}
	var nearest: Dictionary = {}
	var ids: Array = adj.keys()
	ids.sort()
	for id: int in ids:
		nearest[id] = 4097
	for id: int in excluded:
		if not adj.has(id): return {"status":"invalid"}
		blocked[id] = true
	var seen: Dictionary = {}
	for id: int in anchors:
		if not adj.has(id) or seen.has(id): return {"status":"invalid"}
		seen[id] = true
		blocked[id] = true
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_value
	var selected: Array[int] = []
	var checks: int = 0
	for id: int in anchors:
		if checks >= max_checks: return {"status":"budget","selected":selected,"checks":checks}
		_update_distances(adj,id,nearest)
		checks += 1
	while selected.size() < count:
		var best: int = -1
		var ties: Array[int] = []
		for id: int in ids:
			var d: int = nearest[id]
			if blocked.has(id) or d < min_distance: continue
			if d > best:
				best = d
				ties.clear()
			if d == best: ties.append(id)
		if ties.is_empty(): return {"status":"shortfall","selected":selected,"checks":checks}
		var pick: int = ties[rng.randi_range(0,ties.size()-1)]
		selected.append(pick)
		blocked[pick] = true
		if selected.size() < count:
			if checks >= max_checks: return {"status":"budget","selected":selected,"checks":checks}
			_update_distances(adj,pick,nearest)
			checks += 1
	return {"status":"complete","selected":selected,"checks":checks}

static func _update_distances(adj: Dictionary,start: int,nearest: Dictionary) -> void:
	var d: Dictionary = distances(adj,start)
	for id: int in d:
		nearest[id] = mini(nearest[id],d[id])
