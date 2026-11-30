extends RefCounted
var _slots: Dictionary = {}
var _items: Dictionary = {}
var _occupied: Dictionary = {}
var revision: int = 0

static func _id(v: Variant) -> bool:
	return v is String and not v.is_empty() and v.length() <= 160

static func _tags(v: Variant) -> bool:
	if not v is Array or v.size() > 128:
		return false
	var seen: Dictionary = {}
	for t: Variant in v:
		if not _id(t) or seen.has(t):
			return false
		seen[t] = true
	return true

func configure(slots: Array[Dictionary], items: Array[Dictionary]) -> bool:
	if slots.size() > 256 or items.size() > 10000:
		return false
	var next_slots: Dictionary = {}
	var next_items: Dictionary = {}
	for s: Dictionary in slots:
		if not _id(s.get("id")) or next_slots.has(s["id"]):
			return false
		var row: Dictionary = {}
		for key: String in ["all","any","none"]:
			if not _tags(s.get(key,[])):
				return false
			var list: Array = s.get(key,[]).duplicate()
			list.sort()
			row[key] = list
		next_slots[s["id"]] = row
	for item: Dictionary in items:
		if not _id(item.get("id")) or next_items.has(item["id"]) or not _tags(item.get("tags",[])):
			return false
		var list: Array = item.get("tags",[]).duplicate()
		list.sort()
		next_items[item["id"]] = list
	_slots = next_slots
	_items = next_items
	_occupied.clear()
	revision = 0
	return true

func _fits(slot: String, item: Variant) -> bool:
	if not _id(item) or not _items.has(item):
		return false
	var s: Dictionary = _slots[slot]
	var tags: Array = _items[item]
	for tag: String in s["all"]:
		if not tags.has(tag):
			return false
	for tag: String in s["none"]:
		if tags.has(tag):
			return false
	if s["any"].is_empty():
		return true
	for tag: String in s["any"]:
		if tags.has(tag):
			return true
	return false

func view() -> Array[Dictionary]:
	return _view(_occupied)

func _view(occupied: Dictionary) -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	for slot: String in _slots:
		result.append({"slot":slot,"item":occupied.get(slot)})
	return result

func plan(changes: Array[Dictionary]) -> Dictionary:
	if changes.is_empty() or changes.size() > _slots.size():
		return {"status":"invalid","revision":revision}
	var next: Dictionary = _occupied.duplicate()
	var seen: Dictionary = {}
	for c: Dictionary in changes:
		var slot: Variant = c.get("slot")
		if not _slots.has(slot) or seen.has(slot) or not c.has("item") or (c["item"] != null and not _fits(slot,c["item"])):
			return {"status":"invalid","revision":revision}
		seen[slot] = true
		if c["item"] == null:
			next.erase(slot)
		else:
			next[slot] = c["item"]
	var unique: Dictionary = {}
	for item: String in next.values():
		if unique.has(item):
			return {"status":"duplicate_item","revision":revision}
		unique[item] = true
	return {"status":"ready","revision":revision,"slots":_view(next)}

func commit(changes: Array[Dictionary], expected_revision: int = -1) -> Dictionary:
	if expected_revision != -1 and expected_revision != revision:
		return {"status":"stale","revision":revision}
	var p: Dictionary = plan(changes)
	if p["status"] != "ready":
		return p
	if p["slots"] != view():
		if revision >= 9223372036854775806:
			return {"status":"overflow","revision":revision}
		_publish(p["slots"])
		revision += 1
	return {"status":"committed","revision":revision,"slots":view()}

func _publish(rows: Array) -> void:
	_occupied.clear()
	for row: Dictionary in rows:
		if row["item"] != null:
			_occupied[row["slot"]] = row["item"]

func checkpoint() -> Dictionary:
	return {"version":1,"definitions":_slots.duplicate(true),"items":_items.duplicate(true),"revision":revision,"slots":view()}

func restore_checkpoint(saved: Dictionary) -> bool:
	if saved.get("version") != 1 or saved.get("definitions") != _slots or saved.get("items") != _items or not saved.get("revision") is int or saved["revision"] < 0 or not saved.get("slots") is Array or saved["slots"].size() != _slots.size():
		return false
	var rows: Array[Dictionary] = []
	for row: Variant in saved["slots"]:
		if not row is Dictionary:
			return false
		rows.append(row)
	if not rows.is_empty():
		var p: Dictionary = plan(rows)
		if p["status"] != "ready":
			return false
		_publish(p["slots"])
	revision = saved["revision"]
	return true
