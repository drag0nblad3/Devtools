extends RefCounted
## Packed numeric columns in a single buffer; stable IDs, dense rows.
var _names: Array[String] = []
var _columns: Dictionary = {}
var _data := PackedFloat64Array()
var _masks := PackedInt32Array()
var _ids := PackedInt64Array()
var _rows: Dictionary = {}
var _capacity: int = 0
var _count: int = 0
var _serial: int = 0
var revision: int = 0

func configure(names: Array[String], capacity: int = 10000) -> bool:
	if _capacity != 0 or names.is_empty() or names.size() > 30 or capacity < 1 or capacity > 1000000 or capacity*names.size() > 10000000:
		return false
	var lookup: Dictionary = {}
	for i: int in range(names.size()):
		if names[i].is_empty() or lookup.has(names[i]):
			return false
		lookup[names[i]] = i
	_names = names.duplicate()
	_columns = lookup
	_capacity = capacity
	_data.resize(capacity*names.size())
	_masks.resize(capacity)
	_ids.resize(capacity)
	return true

func count() -> int:
	return _count

func _valid_values(values: Dictionary) -> bool:
	for name: Variant in values:
		if not _columns.has(name):
			return false
		var v: Variant = values[name]
		if not (v is float or v is int) or not is_finite(float(v)):
			return false
	return true

func _write(row: int, values: Dictionary) -> void:
	for name: Variant in values:
		var col: int = _columns[name]
		_data[col*_capacity+row] = float(values[name])
		_masks[row] = _masks[row] | (1 << col)

func create(values: Dictionary = {}) -> int:
	if _count >= _capacity or not _valid_values(values) or _serial >= 9223372036854775806:
		return -1
	_serial += 1
	var row: int = _count
	_count += 1
	_rows[_serial] = row
	_ids[row] = _serial
	_masks[row] = 0
	_write(row,values)
	revision += 1
	return _serial

func remove(id: int) -> bool:
	if not _rows.has(id):
		return false
	var row: int = _rows[id]
	_rows.erase(id)
	_count -= 1
	if row != _count:
		var moved: int = _ids[_count]
		_ids[row] = moved
		_rows[moved] = row
		_masks[row] = _masks[_count]
		for col: int in range(_names.size()):
			_data[col*_capacity+row] = _data[col*_capacity+_count]
	_ids[_count] = 0
	_masks[_count] = 0
	revision += 1
	return true

func has_component(id: int, name: String) -> bool:
	return _rows.has(id) and _columns.has(name) and (_masks[_rows[id]] & (1 << int(_columns[name]))) != 0

func value(id: int, name: String) -> Variant:
	if not has_component(id,name):
		return null
	return _data[int(_columns[name])*_capacity+int(_rows[id])]

func write(id: int, values: Dictionary) -> bool:
	if not _rows.has(id) or not _valid_values(values):
		return false
	if not values.is_empty():
		_write(_rows[id],values)
		revision += 1
	return true

func unset(id: int, name: String) -> bool:
	if not has_component(id,name):
		return false
	var row: int = _rows[id]
	_masks[row] = _masks[row] & ~(1 << int(_columns[name]))
	revision += 1
	return true

func read(id: int) -> Dictionary:
	var out: Dictionary = {}
	if _rows.has(id):
		for name: String in _names:
			if has_component(id,name):
				out[name] = value(id,name)
	return out

func _mask(names: Array[String]) -> int:
	var mask: int = 0
	for name: String in names:
		if not _columns.has(name):
			return -1
		mask |= 1 << int(_columns[name])
	return mask

func query(required: Array[String], excluded: Array[String], cursor: int = 0, budget: int = 1000, expected_revision: int = -1) -> Dictionary:
	if expected_revision >= 0 and expected_revision != revision:
		return {"status":"stale","revision":revision}
	var mask: int = _mask(required)
	var skip: int = _mask(excluded)
	if mask < 0 or skip < 0 or cursor < 0 or cursor > _count or budget < 1:
		return {"status":"invalid"}
	var end: int = cursor+mini(budget,_count-cursor)
	var result := PackedInt64Array()
	for row: int in range(cursor,end):
		if (_masks[row] & mask) == mask and (_masks[row] & skip) == 0:
			result.append(_ids[row])
	return {"status":"complete" if end == _count else "pending","ids":result,"cursor":end,"scanned":end-cursor,"revision":revision}

## Atomic validated batch: no intermediate state visible, one revision per batch.
func write_batch(ids: PackedInt64Array, patches: Array[Dictionary], expected_revision: int) -> bool:
	if expected_revision != revision or ids.size() != patches.size() or ids.size() > 100000:
		return false
	var seen: Dictionary = {}
	for i: int in range(ids.size()):
		if not _rows.has(ids[i]) or seen.has(ids[i]) or not _valid_values(patches[i]):
			return false
		seen[ids[i]] = true
	for i: int in range(ids.size()):
		_write(_rows[ids[i]],patches[i])
	if not ids.is_empty():
		revision += 1
	return true
