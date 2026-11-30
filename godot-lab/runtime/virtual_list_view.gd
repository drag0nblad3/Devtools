extends Control
## Virtualized variable-height rows; caller provides measured logical heights
## and a row factory. Scroll position is explicit, so the consumer owns gestures.

var _rows: Array[Dictionary] = []
var _offsets := PackedFloat64Array([0.0])
var _mounted: Dictionary = {}
var _factory: Callable
var _scroll: float = 0.0
var _overscan: float = 32.0

func _ready() -> void:
	clip_contents = true
	resized.connect(_refresh)
	_refresh()

func configure(rows: Array[Dictionary], factory: Callable, overscan: float = 32.0) -> bool:
	if rows.size() > 100000 or not factory.is_valid() or not is_finite(overscan) or overscan < 0.0:
		return false
	var offsets := PackedFloat64Array([0.0])
	var seen: Dictionary = {}
	for row: Dictionary in rows:
		var id: String = str(row.get("id", ""))
		var height: float = float(row.get("height", 0.0))
		if id.is_empty() or seen.has(id) or not is_finite(height) or height <= 0.0 or not is_finite(offsets[-1] + height) or offsets[-1] + height <= offsets[-1]:
			return false
		seen[id] = true
		offsets.append(offsets[-1] + height)
	_clear()
	_rows.assign(rows.duplicate(true))
	_offsets = offsets
	_factory = factory
	_overscan = overscan
	_scroll = clampf(_scroll, 0.0, maxf(0.0, content_height() - size.y))
	_refresh()
	return true

func content_height() -> float:
	return _offsets[-1]

func mounted_count() -> int:
	return _mounted.size()

func set_scroll(offset: float) -> void:
	if not is_finite(offset):
		return
	_scroll = clampf(offset, 0.0, maxf(0.0, content_height() - size.y))
	_refresh()

func _clear() -> void:
	for node: Control in _mounted.values():
		if is_instance_valid(node):
			remove_child(node)
			node.queue_free()
	_mounted.clear()

func _first_visible(start: float) -> int:
	var low: int = 0
	var high: int = _rows.size()
	while low < high:
		var mid: int = (low + high) >> 1
		if _offsets[mid + 1] <= start:
			low = mid + 1
		else:
			high = mid
	return low

func _refresh() -> void:
	if not is_inside_tree() or not _factory.is_valid():
		return
	_scroll = clampf(_scroll, 0.0, maxf(0.0, content_height() - size.y))
	var first: int = _first_visible(maxf(0.0, _scroll - _overscan))
	var end: float = minf(content_height(), _scroll + size.y + _overscan)
	var needed: Dictionary = {}
	var i: int = first
	while i < _rows.size() and _offsets[i] < end:
		needed[i] = true
		i += 1
	for index: int in _mounted.keys():
		if not needed.has(index):
			var old: Control = _mounted[index]
			_mounted.erase(index)
			remove_child(old)
			old.queue_free()
	for index: int in needed.keys():
		var node: Control
		if _mounted.has(index):
			node = _mounted[index]
		else:
			var item: Variant = _factory.call(_rows[index].duplicate(true), index)
			if not item is Control or item.get_parent() != null:
				push_error("Virtual list factory must return an unparented Control")
				continue
			node = item as Control
			add_child(node)
			_mounted[index] = node
		node.position = Vector2(0.0, _offsets[index] - _scroll)
		node.size = Vector2(size.x, _offsets[index + 1] - _offsets[index])
