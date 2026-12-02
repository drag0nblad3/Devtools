extends Control
## Small segmented status bar; presentation values only. Caller chooses
## colors/segments and decides whether to display precise information.
var _fraction: float = 1.0
var _preview: float = 1.0
var _segments: int = 1
var _fill: Color = Color(0.3,0.8,0.45)
var _ghost: Color = Color(0.9,0.65,0.15)
var _background: Color = Color(0.12,0.14,0.18)
var _gap: float = 2.0

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	resized.connect(queue_redraw)

func configure(segments: int = 1, fill: Color = Color(0.3,0.8,0.45), ghost: Color = Color(0.9,0.65,0.15), background: Color = Color(0.12,0.14,0.18), gap: float = 2.0) -> bool:
	if segments < 1 or segments > 100 or not is_finite(gap) or gap < 0:
		return false
	_segments = segments
	_fill = fill
	_ghost = ghost
	_background = background
	_gap = gap
	queue_redraw()
	return true

func set_values(fraction: float, preview: float) -> bool:
	if not is_finite(fraction) or not is_finite(preview) or minf(fraction,preview) < 0.0 or maxf(fraction,preview) > 1.0:
		return false
	_fraction = fraction
	_preview = preview
	queue_redraw()
	return true

func _draw() -> void:
	if size.x <= 0.0 or size.y <= 0.0:
		return
	var cell := size.x/float(_segments)
	var gap := minf(_gap,cell*0.5)
	for i: int in _segments:
		var origin := Vector2(i*cell,0)
		var width := cell-gap if i < _segments-1 else cell
		draw_rect(Rect2(origin,Vector2(width,size.y)),_background)
		var f := clampf(_fraction*_segments-i,0.0,1.0)
		var p := clampf(_preview*_segments-i,0.0,1.0)
		if maxf(f,p) > 0.0:
			draw_rect(Rect2(origin,Vector2(width*maxf(f,p),size.y)),_ghost)
		if minf(f,p) > 0.0:
			draw_rect(Rect2(origin,Vector2(width*minf(f,p),size.y)),_fill)
