extends Control
## Optional drag presentation adapter. Caller owns authoritative slot state,
## permissions, preview and commit. This control only emits a proposal.
signal drop_requested(source: String, target: String, item: String, revision: int)

var slot_id: String = ""
var item_id: String = ""
var item_kind: String = ""
var accepted_kinds: PackedStringArray = []
var revision: int = 0

func configure(id: String, item: String, kind: String, accepts: PackedStringArray, current_revision: int) -> bool:
	if id.is_empty() or current_revision < 0 or (item.is_empty() != kind.is_empty()):
		return false
	slot_id = id
	item_id = item
	item_kind = kind
	accepted_kinds = accepts.duplicate()
	revision = current_revision
	return true

func _get_drag_data(_at_position: Vector2) -> Variant:
	if slot_id.is_empty() or item_id.is_empty():
		return null
	var preview := Label.new()
	preview.text = item_id
	set_drag_preview(preview)
	return {"source": slot_id, "item": item_id, "kind": item_kind, "revision": revision}

func _can_drop_data(_at_position: Vector2, data: Variant) -> bool:
	if not data is Dictionary or slot_id.is_empty():
		return false
	return data.get("source") is String and data.get("source") != slot_id and data.get("item") is String and not str(data.get("item")).is_empty() and data.get("kind") is String and accepted_kinds.has(data.get("kind")) and data.get("revision") is int and data.get("revision") == revision

func _drop_data(at_position: Vector2, data: Variant) -> void:
	if _can_drop_data(at_position, data):
		drop_requested.emit(data["source"], slot_id, data["item"], data["revision"])
