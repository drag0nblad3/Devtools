extends RefCounted
## Main-thread controller. Caller owns terrain, snapshots, parent and shutdown.
## One persistent numeric pool per controller; no worker touches the scene.
const Pool = preload("res://runtime/numeric_worker_pool.gd")
const Kernel = preload("res://runtime/heightfield_window_worker.gd")
const VisualLOD = preload("res://runtime/heightfield_visual_lod.gd")
var _pool := Pool.new()
var _parent: Node3D
var _dirty: Dictionary = {}
var _jobs: Dictionary = {}
var _active: Dictionary = {}
var _published: Dictionary = {}
var _nodes: Dictionary = {}
var _revision: int = -1
var _capacity: int = 0
var _in_flight: int = 0
var _running: bool = false
var _serial: int = 0
var _dispatch_count: int = 0
var _fair_every: int = 8
var _max_attempts: int = 3
var _resident_limit: int = 4096
var _blocked: Dictionary = {}
var _visual_steps: Dictionary = {}
var _resource_weights: Dictionary = {}
var _weight_used: int = 0
var _weight_limit: int = 0
var _lod_cache: Dictionary = {}
var _lod_cache_weight: int = 0
var _lod_cache_limit: int = 0
var _lod_cache_hits: int = 0

func start(parent: Node3D, workers: int = 2, capacity: int = 4096, in_flight: int = 8, resident_limit: int = 4096, fair_every: int = 8, max_attempts: int = 3, weight_limit: int = 0, lod_cache_limit: int = 0) -> bool:
	if _running or not is_instance_valid(parent) or capacity < 1 or capacity > 100000 or in_flight < workers or in_flight > capacity or resident_limit < 1 or resident_limit > 100000 or fair_every < 1 or max_attempts < 1 or max_attempts > 100 or weight_limit < 0 or lod_cache_limit < 0:
		return false
	if not _pool.start(Kernel.build,workers,in_flight):
		return false
	_parent = parent
	_capacity = capacity
	_in_flight = in_flight
	_resident_limit = resident_limit
	_fair_every = fair_every
	_max_attempts = max_attempts
	_weight_limit = weight_limit
	_lod_cache_limit = lod_cache_limit
	_running = true
	return true

## Atomic admission. Each dirty key keeps its own revision.
func invalidate(keys: Array[Vector2i], revision: int) -> bool:
	if not _running or revision <= _revision or keys.size() > _capacity:
		return false
	var seen: Dictionary = {}
	var added: int = 0
	for key: Vector2i in keys:
		if key.x < 0 or key.y < 0 or seen.has(key):
			return false
		seen[key] = true
		if not _dirty.has(key):
			added += 1
	if _dirty.size()+added > _capacity:
		return false
	_revision = revision
	for cache_id: Vector3i in _lod_cache.keys():
		if seen.has(Vector2i(cache_id.x,cache_id.y)):
			_cache_remove(cache_id)
	for key: Vector2i in keys:
		if not _dirty.has(key):
			_serial += 1
			_dirty[key] = {"revision":revision,"order":_serial,"attempts":0}
		else:
			_dirty[key]["revision"] = revision
			_dirty[key]["attempts"] = 0
		_blocked.erase(key)
	return true

## For streamed worlds: edits outside the resident or requested set advance
## world revision without forcing offscreen mesh allocation. Authoritative
## data remains in the consumer and is sampled when the chunk is requested.
func invalidate_resident(keys: Array[Vector2i], revision: int) -> bool:
	if not _running or revision <= _revision:
		return false
	var selected: Array[Vector2i] = []
	var seen: Dictionary = {}
	for key: Vector2i in keys:
		if key.x < 0 or key.y < 0 or seen.has(key):
			return false
		seen[key] = true
		if _dirty.has(key) or _nodes.has(key):
			selected.append(key)
	return invalidate(selected,revision)

## Streaming admission for previously unloaded chunks at the current revision.
## Edits still use invalidate, which advances the world revision.
func request(keys: Array[Vector2i], revision: int) -> bool:
	if not _running or revision < 0 or revision != _revision or keys.size() > _capacity:
		return false
	var seen: Dictionary = {}
	var added: int = 0
	for key: Vector2i in keys:
		if key.x < 0 or key.y < 0 or seen.has(key):
			return false
		seen[key] = true
		if not _dirty.has(key) and not is_current(key):
			added += 1
	if _dirty.size()+added > _capacity:
		return false
	for key: Vector2i in keys:
		if not _dirty.has(key) and not is_current(key):
			_serial += 1
			_dirty[key] = {"revision":revision,"order":_serial,"attempts":0}
	return true

## Explicit eviction, safe idle/main-thread phase. Reload via request at
## current authority revision. Cancelled work cannot resurrect an evicted node.
func unload(key: Vector2i) -> bool:
	if not _running:
		return false
	var existed: bool = _dirty.has(key) or _nodes.has(key)
	if _active.has(key):
		var id: int = _active[key]
		_pool.cancel(id)
		_jobs.erase(id)
		_active.erase(key)
	_dirty.erase(key)
	_blocked.erase(key)
	_published.erase(key)
	_visual_steps.erase(key)
	for cache_id: Vector3i in _lod_cache.keys():
		if cache_id.x == key.x and cache_id.y == key.y:
			_cache_remove(cache_id)
	_weight_used -= int(_resource_weights.get(key,0))
	_resource_weights.erase(key)
	var node: Node3D = _nodes.get(key)
	_nodes.erase(key)
	if is_instance_valid(node):
		if node.get_parent() != null:
			node.get_parent().remove_child(node)
		node.queue_free()
	return existed

func _fail(key: Vector2i,reason: String) -> void:
	var row: Dictionary = _dirty[key]
	row["attempts"] += 1
	if row["attempts"] >= _max_attempts:
		_blocked[key] = reason

func retry(key: Vector2i) -> bool:
	if not _blocked.has(key):
		return false
	_blocked.erase(key)
	_dirty[key]["attempts"] = 0
	return true

func blocked() -> Dictionary:
	return _blocked.duplicate()

## Snapshot callback (key, desired_revision) -> packed numeric window.
## Priority is squared distance to the nearest active gameplay focus in chunk units.
## Oldest insertion wins ties. Only available slots are filled; no deep worker backlog.
func dispatch(snapshot: Callable, focuses: Array[Vector2], budget: int = 4) -> int:
	if not _running or not snapshot.is_valid() or budget < 1 or focuses.size() > 64 or _jobs.size() >= _in_flight:
		return 0
	for focus: Vector2 in focuses:
		if not focus.is_finite():
			return 0
	var ready: Array[Dictionary] = []
	for key: Vector2i in _dirty:
		if _active.has(key) or _blocked.has(key):
			continue
		var distance: float = INF if not focuses.is_empty() else 0.0
		for focus: Vector2 in focuses:
			distance = minf(distance,Vector2(key).distance_squared_to(focus))
		ready.append({"key":key,"distance":distance,"order":_dirty[key]["order"]})
	ready.sort_custom(func(a: Dictionary,b: Dictionary) -> bool:
		return a["order"] < b["order"] if a["distance"] == b["distance"] else a["distance"] < b["distance"])
	var count: int = 0
	var attempted: int = 0
	while not ready.is_empty() and attempted < budget and _jobs.size() < _in_flight:
		var selected: int = 0
		# Reserve every Nth successful slot for the oldest ready key.
		if (_dispatch_count+1)%_fair_every == 0:
			for i: int in range(1,ready.size()):
				if ready[i]["order"] < ready[selected]["order"]:
					selected = i
		var row: Dictionary = ready.pop_at(selected)
		var key: Vector2i = row["key"]
		attempted += 1
		var rev: int = _dirty[key]["revision"]
		var input: Variant = snapshot.call(key,rev)
		if not input is PackedFloat64Array or input.size() < 8 or input[2] != key.x or input[3] != key.y:
			_fail(key,"snapshot")
			continue
		# Pool revision is a fixed generation; per-key revisions below reject stale results.
		var id: int = _pool.submit(input,0)
		if id < 0:
			break
		_jobs[id] = {"key":key,"revision":rev}
		_active[key] = id
		_dispatch_count += 1
		count += 1
	return count

## Stage both resources before touching the scene. Godot clockwise winding.
static func stage(data: PackedFloat64Array, material: Material = null, collision: bool = true) -> Node3D:
	if data.size() < 2 or not is_finite(data[0]) or not is_finite(data[1]) or data[0] != floorf(data[0]) or data[1] != floorf(data[1]) or data[0] < 2 or data[0] > 257 or data[1] < 2 or data[1] > 257:
		return null
	var columns: int = int(data[0])
	var rows: int = int(data[1])
	var count: int = columns*rows
	if data.size() != 2+8*count:
		return null
	var vertices := PackedVector3Array()
	var normals := PackedVector3Array()
	var uv := PackedVector2Array()
	var indices := PackedInt32Array()
	vertices.resize(count)
	normals.resize(count)
	uv.resize(count)
	for i: int in range(count):
		var k: int = 2+8*i
		for j: int in range(8):
			if not is_finite(data[k+j]) or absf(data[k+j]) > 10000000.0:
				return null
		vertices[i] = Vector3(data[k],data[k+1],data[k+2])
		normals[i] = Vector3(data[k+3],data[k+4],data[k+5])
		uv[i] = Vector2(data[k+6],data[k+7])
		if absf(normals[i].length_squared()-1.0) > 0.001:
			return null
	for y: int in range(rows-1):
		for x: int in range(columns-1):
			var a: int = y*columns+x
			var b: int = a+1
			var d: int = a+columns
			var e: int = d+1
			indices.append_array(PackedInt32Array([a,b,d,b,e,d]))
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_TEX_UV] = uv
	arrays[Mesh.ARRAY_INDEX] = indices
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	if mesh.get_surface_count() != 1:
		return null
	if material != null:
		mesh.surface_set_material(0,material)
	var shape: ConcavePolygonShape3D
	if collision:
		shape = mesh.create_trimesh_shape()
		if shape == null:
			return null
	var root := Node3D.new()
	var visual := MeshInstance3D.new()
	visual.mesh = mesh
	root.add_child(visual)
	root.set_meta("full_mesh",mesh)
	root.set_meta("columns",columns)
	root.set_meta("rows",rows)
	if collision:
		var body := StaticBody3D.new()
		var collider := CollisionShape3D.new()
		collider.shape = shape
		body.add_child(collider)
		root.add_child(body)
	return root

## Call from a safe idle/main-thread phase, never a physics query callback.
## Old render/collision stays together until both replacements are staged.
func drain(budget: int = 2, material: Material = null, collision: bool = true, max_usec: int = -1) -> Dictionary:
	var receipt: Dictionary = {"published":[],"stale":0,"failed":0,"capacity":0}
	if not _running or not is_instance_valid(_parent) or not _parent.is_inside_tree():
		return receipt
	var began: int = Time.get_ticks_usec()
	for i: int in range(maxi(0,budget)):
		if max_usec >= 0 and Time.get_ticks_usec()-began >= max_usec:
			break
		var batch: Array[Dictionary] = _pool.drain(1)
		if batch.is_empty():
			break
		var result: Dictionary = batch[0]
		var id: int = result["id"]
		if not _jobs.has(id):
			continue
		var job: Dictionary = _jobs[id]
		_jobs.erase(id)
		var key: Vector2i = job["key"]
		_active.erase(key)
		var rev: int = job["revision"]
		if _dirty[key]["revision"] != rev:
			receipt["stale"] += 1
			continue
		if not _nodes.has(key) and _nodes.size() >= _resident_limit:
			receipt["capacity"] += 1
			_blocked[key] = "resident_capacity"
			continue
		var replacement: Node3D = stage(result["output"],material,collision) if result["status"] == "complete" else null
		if replacement == null:
			receipt["failed"] += 1
			_fail(key,"worker_or_resource")
			continue
		var requested_step: int = _visual_steps.get(key,1)
		if requested_step > 1 and not _apply_visual(replacement,requested_step):
			replacement.free()
			receipt["failed"] += 1
			_fail(key,"visual_lod")
			continue
		var weight: int = _resource_weight(replacement)
		var previous_weight: int = _resource_weights.get(key,0)
		if _weight_limit > 0 and _weight_used-previous_weight+weight > _weight_limit:
			replacement.free()
			receipt["capacity"] += 1
			_blocked[key] = "resource_weight"
			continue
		var previous: Node3D = _nodes.get(key)
		_parent.add_child(replacement)
		if is_instance_valid(previous):
			_parent.remove_child(previous)
			previous.queue_free()
		_nodes[key] = replacement
		_weight_used += weight-previous_weight
		_resource_weights[key] = weight
		_published[key] = rev
		_dirty.erase(key)
		receipt["published"].append(key)
	return receipt

## Explicit visual-only switching: collision node and full source are unchanged.
## No implicit eviction or collision simplification. Call during idle.
static func _apply_visual(node: Node3D,step: int) -> bool:
	var full: ArrayMesh = node.get_meta("full_mesh")
	var mesh: ArrayMesh = VisualLOD.build(full,node.get_meta("columns"),node.get_meta("rows"),step)
	if mesh == null:
		return false
	var visual: MeshInstance3D = node.get_child(0)
	visual.mesh = mesh
	return true

## Estimate retained payload: vertex attributes + indices + triangle positions
## for static collision. Not actual Godot heap/VRAM or temporary allocations.
static func _mesh_weight(mesh: ArrayMesh) -> int:
	return mesh.surface_get_array_len(0)*32+mesh.surface_get_array_index_len(0)*4

static func _resource_weight(node: Node3D) -> int:
	var full: ArrayMesh = node.get_meta("full_mesh")
	var visual: MeshInstance3D = node.get_child(0)
	var weight: int = _mesh_weight(full)
	if visual.mesh != full:
		weight += _mesh_weight(visual.mesh as ArrayMesh)
	if node.get_child_count() > 1:
		weight += full.surface_get_array_index_len(0)*12
	return weight

# LRU of alternate render Mesh resources, never scene nodes or collision.
# Dictionary preserves insertion order. All entries belong to current
# resident revisions, and invalidation/unload removes affected variants.
func _cache_remove(id: Vector3i) -> void:
	if _lod_cache.has(id):
		_lod_cache_weight -= int(_lod_cache[id]["weight"])
		_lod_cache.erase(id)

func _cache_put(id: Vector3i,mesh: ArrayMesh) -> void:
	var weight: int = _mesh_weight(mesh)
	if _lod_cache_limit == 0 or weight > _lod_cache_limit:
		return
	_cache_remove(id)
	while _lod_cache_weight+weight > _lod_cache_limit and not _lod_cache.is_empty():
		var oldest: Vector3i = _lod_cache.keys()[0]
		_cache_remove(oldest)
	_lod_cache[id] = {"mesh":mesh,"weight":weight}
	_lod_cache_weight += weight

func set_visual_step(key: Vector2i,step: int) -> bool:
	if step < 1 or step > 512 or not is_current(key):
		return false
	var node: Node3D = _nodes[key]
	var visual: MeshInstance3D = node.get_child(0)
	var previous: ArrayMesh = visual.mesh as ArrayMesh
	var previous_step: int = _visual_steps.get(key,1)
	if previous_step == step:
		return true
	var id := Vector3i(key.x,key.y,step)
	var cached: bool = _lod_cache.has(id)
	if cached:
		visual.mesh = _lod_cache[id]["mesh"]
	elif not _apply_visual(node,step):
		return false
	var weight: int = _resource_weight(node)
	var prior: int = _resource_weights[key]
	if _weight_limit > 0 and _weight_used-prior+weight > _weight_limit:
		visual.mesh = previous
		return false
	if cached:
		_cache_remove(id)
		_lod_cache_hits += 1
	if previous_step > 1:
		_cache_put(Vector3i(key.x,key.y,previous_step),previous)
	_visual_steps[key] = step
	_weight_used += weight-prior
	_resource_weights[key] = weight
	return true

## Caller supplies nearest camera distance, focal length in pixels and visibility.
## Does not disable collision when hidden. Returns the chosen step or -1.
func choose_visual_step(key: Vector2i,distance: float,focal_pixels: float,max_pixels: float = 2.0,visible: bool = true) -> int:
	if not is_current(key) or not is_finite(distance) or distance < 0.0 or not is_finite(focal_pixels) or focal_pixels <= 0.0 or not is_finite(max_pixels) or max_pixels <= 0.0:
		return -1
	var node: Node3D = _nodes[key]
	var visual: MeshInstance3D = node.get_child(0)
	if not visible:
		visual.visible = false
		return 0
	visual.visible = true
	var full: ArrayMesh = node.get_meta("full_mesh")
	if not node.has_meta("lod_errors"):
		node.set_meta("lod_errors",VisualLOD.errors(full,node.get_meta("columns"),node.get_meta("rows")))
	var errors: Dictionary = node.get_meta("lod_errors")
	var step: int = VisualLOD.choose(errors,distance,focal_pixels,max_pixels,_visual_steps.get(key,1))
	return step if step > 0 and set_visual_step(key,step) else -1

func published_revision(key: Vector2i) -> int:
	return _published.get(key,-1)

func is_current(key: Vector2i) -> bool:
	return _published.has(key) and not _dirty.has(key) and is_instance_valid(_nodes.get(key))

func stats() -> Dictionary:
	return {"dirty":_dirty.size(),"in_flight":_jobs.size(),"published":_published.size(),"blocked":_blocked.size(),"resident_limit":_resident_limit,"resource_weight":_weight_used,"weight_limit":_weight_limit,"lod_cache_weight":_lod_cache_weight,"lod_cache_limit":_lod_cache_limit,"lod_cache_hits":_lod_cache_hits,"pool":_pool.stats()}

## Explicit lifetime. Call before destroying the parent or abandoning controller.
func shutdown() -> void:
	if not _running:
		return
	_pool.shutdown()
	for node: Node3D in _nodes.values():
		if is_instance_valid(node):
			if node.get_parent() != null:
				node.get_parent().remove_child(node)
			node.queue_free()
	_dirty.clear()
	_jobs.clear()
	_active.clear()
	_published.clear()
	_nodes.clear()
	_blocked.clear()
	_visual_steps.clear()
	_resource_weights.clear()
	_lod_cache.clear()
	_lod_cache_weight = 0
	_lod_cache_hits = 0
	_weight_used = 0
	_dispatch_count = 0
	_parent = null
	_revision = -1
	_serial = 0
	_running = false
