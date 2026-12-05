extends Control
## Bounded 2D heightfield preview and brush proposal surface. No terrain
## mutation, mesh rebuilding or gesture-to-world 3D projection here.
signal brush_proposed(cell: Vector2i, radius: int, delta: int, revision: int)

var _width: int = 0
var _height: int = 0
var _values := PackedInt32Array()
var _revision: int = 0
var brush_radius: int = 1
var brush_delta: int = 1
var _low: int = 0
var _high: int = 0

func configure(width: int, height: int, values: PackedInt32Array, revision: int) -> bool:
	if width < 1 or height < 1 or width > 128 or height > 128 or values.size() != width * height or revision < _revision:
		return false
	_width = width
	_height = height
	_values = values.duplicate()
	_revision = revision
	_low = _values[0]
	_high = _values[0]
	for value: int in _values:
		_low = mini(_low, value)
		_high = maxi(_high, value)
	queue_redraw()
	return true

func cell_at(point: Vector2) -> Vector2i:
	if _width == 0 or _height == 0 or size.x <= 0.0 or size.y <= 0.0 or not point.is_finite() or not Rect2(Vector2.ZERO, size).has_point(point):
		return Vector2i(-1, -1)
	return Vector2i(clampi(floori(point.x / size.x * _width), 0, _width - 1), clampi(floori(point.y / size.y * _height), 0, _height - 1))

func propose_at(point: Vector2) -> bool:
	var cell := cell_at(point)
	if cell.x < 0 or brush_radius < 0 or brush_radius > 128 or brush_delta == 0:
		return false
	brush_proposed.emit(cell, brush_radius, brush_delta, _revision)
	return true

func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		if propose_at(event.position):
			accept_event()

func _draw() -> void:
	if _width == 0 or _height == 0:
		return
	var cell_size := Vector2(size.x / _width, size.y / _height)
	var span: float = maxf(1.0, float(_high) - float(_low))
	for y: int in range(_height):
		for x: int in range(_width):
			var fraction: float = (float(_values[y * _width + x]) - float(_low)) / span
			draw_rect(Rect2(Vector2(x, y) * cell_size, cell_size), Color(0.16, 0.23, 0.28).lerp(Color(0.72, 0.84, 0.59), fraction))
