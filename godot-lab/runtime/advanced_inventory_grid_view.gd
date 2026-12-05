extends Control
## Presentation only. Emit a cell request; the consumer validates and commits.
signal cell_requested(cell: Vector2i)
var _extent := Vector2i.ONE
var _items: Array[Dictionary] = []
var _blocked: Array[Vector2i] = []
var _revision: int = -1

func set_grid(extent: Vector2i, items: Array, blocked: Array, revision: int) -> bool:
	if extent.x < 1 or extent.y < 1 or extent.x > 64 or extent.y > 64 or revision < 0 or revision < _revision or items.size() > 4096 or blocked.size() > 4096:
		return false
	var occupied: Dictionary = {}
	var ids: Dictionary = {}
	var next_items: Array[Dictionary] = []
	var next_blocked: Array[Vector2i] = []
	var bounds := Rect2i(Vector2i.ZERO,extent)
	for cell: Variant in blocked:
		if not cell is Vector2i or not bounds.has_point(cell) or occupied.has(cell):
			return false
		occupied[cell] = true
		next_blocked.append(cell)
	for item: Variant in items:
		if not item is Dictionary or not item.get("id") is String or String(item["id"]).is_empty() or ids.has(item["id"]) or not item.get("rect") is Rect2i or not item.get("color") is Color:
			return false
		var rect: Rect2i = item["rect"]
		if rect.size.x < 1 or rect.size.y < 1 or not bounds.encloses(rect):
			return false
		for y: int in range(rect.position.y,rect.end.y):
			for x: int in range(rect.position.x,rect.end.x):
				var cell := Vector2i(x,y)
				if occupied.has(cell):
					return false
				occupied[cell] = true
		ids[item["id"]] = true
		next_items.append(item.duplicate())
	_extent = extent
	_items = next_items
	_blocked = next_blocked
	_revision = revision
	queue_redraw()
	return true

func cell_at(point: Vector2) -> Vector2i:
	if size.x <= 0.0 or size.y <= 0.0 or not Rect2(Vector2.ZERO,size).has_point(point):
		return Vector2i(-1,-1)
	return Vector2i(floor(point.x * _extent.x / size.x),floor(point.y * _extent.y / size.y))

func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		var cell := cell_at(event.position)
		if cell.x >= 0:
			cell_requested.emit(cell)
			accept_event()

func _draw() -> void:
	var step := size / Vector2(_extent)
	draw_rect(Rect2(Vector2.ZERO,size),Color("#17202b"))
	for y: int in range(_extent.y):
		for x: int in range(_extent.x):
			draw_rect(Rect2(Vector2(x,y)*step,step),Color("#526477"),false,1.0)
	for cell: Vector2i in _blocked:
		draw_rect(Rect2(Vector2(cell)*step + Vector2.ONE*2.0,step-Vector2.ONE*4.0),Color("#663d46"))
	for item: Dictionary in _items:
		var r: Rect2i = item["rect"]
		var box := Rect2(Vector2(r.position)*step+Vector2.ONE*2.0,Vector2(r.size)*step-Vector2.ONE*4.0)
		draw_rect(box,item["color"])
		draw_rect(box,Color("#d8e2ef"),false,2.0)
