extends RefCounted
## Main-thread heightfield authority. Integer heights, sparse journal and
## deterministic base-relative checkpoint. No nodes, threads or file writes.
var _base := PackedInt32Array()
var _grid := PackedInt32Array()
var _width: int
var _height: int
var _chunk: int
var _base_id: String
var _revision: int = 0
var _undo: Array[Dictionary] = []
var _redo: Array[Dictionary] = []
var _stored: int = 0
var _max_entries: int
var _max_changes: int
var _overrides: Dictionary = {}
var _configured: bool = false
var _sampler: Callable
var _max_overrides: int = 16000000

func configure(width: int,height: int,chunk: int,base: PackedInt32Array,base_id: String,max_entries: int = 100,max_changes: int = 1000000) -> bool:
	if _configured or width < 2 or height < 2 or width > 16000000 or height > 16000000 or width*height > 16000000 or base.size() != width*height or chunk < 1 or chunk > 256 or base_id.is_empty() or base_id.length() > 256 or max_entries < 0 or max_entries > 10000 or max_changes < 0 or max_changes > 10000000:
		return false
	_width = width
	_height = height
	_chunk = chunk
	_base_id = base_id
	_base = base.duplicate()
	_grid = base.duplicate()
	_max_entries = max_entries
	_max_changes = max_changes
	_configured = true
	return true

## The same authority and journal can use an immutable deterministic base
## sampler instead of allocating two dense arrays. Coordinates remain finite.
## Sampler(x,y) -> signed 32-bit integer; caller owns seed/config identity.
func configure_procedural(width: int,height: int,chunk: int,sampler: Callable,base_id: String,max_entries: int = 100,max_changes: int = 1000000,max_overrides: int = 1000000) -> bool:
	if _configured or width < 2 or height < 2 or width > 16000000 or height > 16000000 or width*height > 16000000 or chunk < 1 or chunk > 256 or not sampler.is_valid() or base_id.is_empty() or base_id.length()>256 or max_entries<0 or max_entries>10000 or max_changes<0 or max_changes>10000000 or max_overrides<0 or max_overrides>16000000:
		return false
	_width = width
	_height = height
	_chunk = chunk
	_base_id = base_id
	_sampler = sampler
	_max_entries = max_entries
	_max_changes = max_changes
	_max_overrides = max_overrides
	_configured = true
	return true

func _base_at(index: int) -> Variant:
	if not _sampler.is_valid():
		return _base[index] if not _base.is_empty() else null
	@warning_ignore("integer_division")
	var value: Variant = _sampler.call(index%_width,index/_width)
	return value if value is int and value >= -2147483648 and value <= 2147483647 else null

func _current(index: int) -> Variant:
	if not _grid.is_empty():
		return _grid[index]
	if _overrides.has(index):
		return _overrides[index]
	return _base_at(index)

func revision() -> int:
	return _revision

func stats() -> Dictionary:
	return {"revision":_revision,"undo":_undo.size(),"redo":_redo.size(),"stored_changes":_stored,"overrides":_overrides.size(),"dense_samples":_grid.size()}

func all_chunks(max_chunks: int = 100000) -> Array[Vector2i]:
	var keys: Array[Vector2i] = []
	if not _configured or max_chunks < 1 or ceili(float(_width-1)/_chunk)*ceili(float(_height-1)/_chunk) > max_chunks:
		return keys
	for y: int in range(ceili(float(_height-1)/_chunk)):
		for x: int in range(ceili(float(_width-1)/_chunk)):
			keys.append(Vector2i(x,y))
	return keys

func height_at(x: int,y: int) -> Variant:
	if x < 0 or y < 0 or x >= _width or y >= _height:
		return null
	return _current(y*_width+x)

## Same packed format as heightfield_window_worker; desired revision is
## per chunk and may be older than the current unrelated world revision.
func snapshot(key: Vector2i,desired_revision: int,spacing: float = 1.0,height_scale: float = 1.0,uv_scale: float = 1.0) -> PackedFloat64Array:
	var out := PackedFloat64Array()
	if not _configured or desired_revision < 0 or desired_revision > _revision or key.x < 0 or key.y < 0 or key.x*_chunk >= _width-1 or key.y*_chunk >= _height-1:
		return out
	var x0: int = key.x*_chunk
	var y0: int = key.y*_chunk
	var left: int = maxi(0,x0-1)
	var top: int = maxi(0,y0-1)
	var right: int = mini(_width-1,x0+_chunk+1)
	var bottom: int = mini(_height-1,y0+_chunk+1)
	out.resize(8+(right-left+1)*(bottom-top+1))
	var header := PackedFloat64Array([_width,_height,key.x,key.y,_chunk,spacing,height_scale,uv_scale])
	for i: int in range(8):
		out[i] = header[i]
	var k: int = 8
	for y: int in range(top,bottom+1):
		for x: int in range(left,right+1):
			var value: Variant = _current(y*_width+x)
			if value == null:
				return PackedFloat64Array()
			out[k] = value
			k += 1
	return out

func _dirty(indices: PackedInt32Array) -> Array[Vector2i]:
	var seen: Dictionary = {}
	for index: int in indices:
		var x: int = index%_width
		@warning_ignore("integer_division")
		var y: int = index/_width
		@warning_ignore("integer_division")
		var x0: int = maxi(0,x-2)/_chunk
		@warning_ignore("integer_division")
		var x1: int = mini(_width-2,x+1)/_chunk
		@warning_ignore("integer_division")
		var y0: int = maxi(0,y-2)/_chunk
		@warning_ignore("integer_division")
		var y1: int = mini(_height-2,y+1)/_chunk
		for j: int in range(y0,y1+1):
			for i: int in range(x0,x1+1):
				seen[Vector2i(i,j)] = true
	var keys: Array[Vector2i] = []
	keys.assign(seen.keys())
	keys.sort_custom(func(a: Vector2i,b: Vector2i) -> bool: return a.x < b.x if a.y == b.y else a.y < b.y)
	return keys

func _receipt(status: String,keys: Array[Vector2i] = []) -> Dictionary:
	return {"status":status,"revision":_revision,"chunks":keys}

# Validate the prospective override count and sample bases before queue
# admission so a failure cannot leave either side partially committed.
func _prepare(row: Dictionary,reverse: bool) -> Dictionary:
	var indices: PackedInt32Array = row["indices"]
	var values: PackedInt32Array = row["from"] if reverse else row["to"]
	var bases := PackedInt32Array()
	var count: int = _overrides.size()
	for i: int in range(indices.size()):
		var base: Variant = _base_at(indices[i])
		if base == null:
			return {"status":"invalid"}
		bases.append(base)
		count += int(values[i] != base)-int(_overrides.has(indices[i]))
	return {"status":"complete","bases":bases} if count <= _max_overrides else {"status":"override_budget"}

func _apply(row: Dictionary,reverse: bool,bases: PackedInt32Array) -> void:
	var indices: PackedInt32Array = row["indices"]
	var values: PackedInt32Array = row["from"] if reverse else row["to"]
	for i: int in range(indices.size()):
		var index: int = indices[i]
		if not _grid.is_empty():
			_grid[index] = values[i]
		if values[i] == bases[i]:
			_overrides.erase(index)
		else:
			_overrides[index] = values[i]
	_revision += 1

## Optional synchronous admission callback(keys,next_revision)->bool.
## It must not reenter the authority. No mutation on rejected admission.
func commit(expected: int,indices: PackedInt32Array,from: PackedInt32Array,to: PackedInt32Array,admit: Callable = Callable()) -> Dictionary:
	if expected != _revision:
		return _receipt("stale")
	if not _configured or indices.size() != from.size() or indices.size() != to.size() or indices.size() > 1000000 or _revision >= 9007199254740991:
		return _receipt("invalid")
	var changed := PackedInt32Array()
	var before := PackedInt32Array()
	var after := PackedInt32Array()
	var seen: Dictionary = {}
	for i: int in range(indices.size()):
		var index: int = indices[i]
		if index < 0 or index >= _width*_height or seen.has(index):
			return _receipt("invalid")
		seen[index] = true
		if _current(index) != from[i]:
			return _receipt("conflict")
		if from[i] != to[i]:
			changed.append(index)
			before.append(from[i])
			after.append(to[i])
	var row: Dictionary = {"indices":changed,"from":before,"to":after}
	var count: int = changed.size()
	if count == 0:
		return _receipt("unchanged")
	if _max_entries > 0 and count > _max_changes:
		return _receipt("history_budget")
	var prepared: Dictionary = _prepare(row,false)
	if prepared["status"] != "complete":
		return _receipt(prepared["status"])
	var keys: Array[Vector2i] = _dirty(row["indices"])
	if admit.is_valid() and admit.call(keys,_revision+1) != true:
		return _receipt("admission")
	_apply(row,false,prepared["bases"])
	for old: Dictionary in _redo:
		_stored -= old["indices"].size()
	_redo.clear()
	if _max_entries > 0:
		var evicted: int = 0
		while evicted < _undo.size() and (_undo.size()-evicted >= _max_entries or _stored+count > _max_changes):
			_stored -= _undo[evicted]["indices"].size()
			evicted += 1
		if evicted > 0:
			_undo = _undo.slice(evicted)
		_undo.append(row)
		_stored += count
	return _receipt("committed",keys)

func travel(expected: int,reverse: bool,admit: Callable = Callable()) -> Dictionary:
	if expected != _revision:
		return _receipt("stale")
	var source: Array[Dictionary] = _undo if reverse else _redo
	var target: Array[Dictionary] = _redo if reverse else _undo
	if source.is_empty():
		return _receipt("empty")
	if _revision >= 9007199254740991:
		return _receipt("invalid")
	var row: Dictionary = source.back()
	var prepared: Dictionary = _prepare(row,reverse)
	if prepared["status"] != "complete":
		return _receipt(prepared["status"])
	var keys: Array[Vector2i] = _dirty(row["indices"])
	if admit.is_valid() and admit.call(keys,_revision+1) != true:
		return _receipt("admission")
	_apply(row,reverse,prepared["bases"])
	source.pop_back()
	target.append(row)
	return _receipt("committed",keys)

## Packed arrays in manifest-compatible dictionaries; not portable JSON schema.
func checkpoint() -> Dictionary:
	var indices := PackedInt32Array(_overrides.keys())
	indices.sort()
	var values := PackedInt32Array()
	for index: int in indices:
		values.append(_overrides[index])
	return {"schema":1,"base_id":_base_id,"width":_width,"height":_height,"chunk":_chunk,"revision":_revision,"indices":indices,"values":values,"undo":_undo.duplicate(true),"redo":_redo.duplicate(true),"max_entries":_max_entries,"max_changes":_max_changes,"max_overrides":_max_overrides}

func _validate_rows(rows: Array,overrides: Dictionary,reverse: bool,limit: int) -> int:
	var changed: Dictionary = {}
	var count: int = 0
	for j: int in range(rows.size()-1,-1,-1):
		var row: Variant = rows[j]
		if not row is Dictionary or not row.get("indices") is PackedInt32Array or not row.get("from") is PackedInt32Array or not row.get("to") is PackedInt32Array:
			return -1
		var ids: PackedInt32Array = row["indices"]
		var before: PackedInt32Array = row["to"] if reverse else row["from"]
		var after: PackedInt32Array = row["from"] if reverse else row["to"]
		if ids.is_empty() or ids.size() > 1000000 or ids.size() != before.size() or ids.size() != after.size() or count+ids.size() > limit:
			return -1
		var seen: Dictionary = {}
		for i: int in range(ids.size()):
			var index: int = ids[i]
			if index < 0 or index >= _width*_height or seen.has(index) or before[i] == after[i]:
				return -1
			var original: Variant = overrides[index] if overrides.has(index) else _base_at(index)
			if original == null or changed.get(index,original) != before[i]:
				return -1
			seen[index] = true
			changed[index] = after[i]
		count += ids.size()
	return count

## Restore into a fresh configured authority only. No partial publication.
func restore(saved: Dictionary) -> bool:
	if not _configured or _revision != 0 or not _overrides.is_empty() or saved.get("schema") != 1 or saved.get("base_id") != _base_id or saved.get("width") != _width or saved.get("height") != _height or saved.get("chunk") != _chunk or saved.get("max_entries") != _max_entries or saved.get("max_changes") != _max_changes or saved.get("max_overrides",16000000) != _max_overrides:
		return false
	var rev: Variant = saved.get("revision")
	var ids: Variant = saved.get("indices")
	var values: Variant = saved.get("values")
	var undo: Variant = saved.get("undo")
	var redo: Variant = saved.get("redo")
	if not rev is int or rev < 0 or rev > 9007199254740991 or not ids is PackedInt32Array or not values is PackedInt32Array or ids.size() != values.size() or ids.size() > mini(_width*_height,_max_overrides) or not undo is Array or not redo is Array or undo.size()+redo.size() > _max_entries or undo.size()+redo.size() > rev:
		return false
	var grid: PackedInt32Array = _base.duplicate()
	var overrides: Dictionary = {}
	var last: int = -1
	for i: int in range(ids.size()):
		var index: int = ids[i]
		if index <= last or index >= _width*_height:
			return false
		var base: Variant = _base_at(index)
		if base == null or values[i] == base:
			return false
		last = index
		if not grid.is_empty():
			grid[index] = values[i]
		overrides[index] = values[i]
	var a: int = _validate_rows(undo,overrides,true,_max_changes)
	if a < 0:
		return false
	var b: int = _validate_rows(redo,overrides,false,_max_changes-a)
	if b < 0:
		return false
	_grid = grid
	_overrides = overrides
	_revision = rev
	_undo.assign(undo.duplicate(true))
	_redo.assign(redo.duplicate(true))
	_stored = a+b
	return true
