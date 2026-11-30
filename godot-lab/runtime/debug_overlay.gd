extends Node3D
## Explicit world-local diagnostic primitives. Disabled by default and in release.
## No automatic access to game state, no collision or scene-tree scanning.
var _enabled: bool = false
var _mesh := ImmediateMesh.new()
var _instance: MeshInstance3D
var _material := StandardMaterial3D.new()
var _max_segments: int = 4096
var _max_points: int = 4096
var _revision: int = -1
var _vertices: int = 0

func _init() -> void:
	_material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_material.vertex_color_use_as_albedo = true
	_material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_instance = MeshInstance3D.new()
	_instance.mesh = _mesh
	_instance.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_instance.visible = false
	add_child(_instance)

func configure(max_segments: int = 4096,max_points: int = 4096,depth_test: bool = true) -> bool:
	if _enabled or max_segments < 1 or max_segments > 50000 or max_points < 1 or max_points > 50000:
		return false
	_max_segments = max_segments
	_max_points = max_points
	_material.no_depth_test = not depth_test
	return true

func enable(value: bool) -> bool:
	if value and not OS.is_debug_build():
		return false
	_enabled = value
	_instance.visible = value
	if not value:
		clear()
	return true

static func _color(value: Variant) -> bool:
	return value is Color and is_finite(value.r) and is_finite(value.g) and is_finite(value.b) and is_finite(value.a) and value.r >= 0.0 and value.r <= 1.0 and value.g >= 0.0 and value.g <= 1.0 and value.b >= 0.0 and value.b <= 1.0 and value.a >= 0.0 and value.a <= 1.0

static func _point(value: Variant) -> bool:
	return value is Vector3 and value.is_finite() and absf(value.x) <= 1000000.0 and absf(value.y) <= 1000000.0 and absf(value.z) <= 1000000.0

func publish(revision: int,segments: Array[Dictionary],points: Array[Dictionary]) -> Dictionary:
	if not _enabled or not OS.is_debug_build():
		return {"status":"disabled"}
	if revision <= _revision:
		return {"status":"stale","revision":_revision}
	# A point is a three-axis cross: count against a separate point budget.
	if segments.size() > _max_segments or points.size() > _max_points:
		return {"status":"budget","revision":_revision}
	for s: Dictionary in segments:
		if not _point(s.get("a")) or not _point(s.get("b")) or s["a"] == s["b"] or not _color(s.get("color",Color.WHITE)):
			return {"status":"invalid","revision":_revision}
	for p: Dictionary in points:
		var radius: Variant = p.get("radius",0.1)
		if not _point(p.get("at")) or not (radius is int or radius is float) or not is_finite(float(radius)) or radius <= 0 or radius > 10000 or not _color(p.get("color",Color.WHITE)):
			return {"status":"invalid","revision":_revision}
	# All validation precedes mutation. One line surface, no node per item.
	_mesh.clear_surfaces()
	_vertices = 0
	if not segments.is_empty() or not points.is_empty():
		_mesh.surface_begin(Mesh.PRIMITIVE_LINES,_material)
		for s: Dictionary in segments:
			_line(s["a"],s["b"],s.get("color",Color.WHITE))
		for p: Dictionary in points:
			var at: Vector3 = p["at"]
			var r: float = p.get("radius",0.1)
			for axis: Vector3 in [Vector3.RIGHT,Vector3.UP,Vector3.BACK]:
				_line(at-axis*r,at+axis*r,p.get("color",Color.WHITE))
		_mesh.surface_end()
		_vertices = segments.size()*2+points.size()*6
	_revision = revision
	return {"status":"published","revision":revision,"segments":segments.size(),"points":points.size(),"vertices":segments.size()*2+points.size()*6}

func _line(a: Vector3,b: Vector3,color: Color) -> void:
	_mesh.surface_set_color(color)
	_mesh.surface_add_vertex(a)
	_mesh.surface_add_vertex(b)

func clear() -> void:
	_mesh.clear_surfaces()
	_vertices = 0
	# Retain revision: delayed older snapshots cannot resurrect the overlay.

func inspect() -> Dictionary:
	return {"enabled":_enabled,"revision":_revision,"surfaces":_mesh.get_surface_count(),"vertices":_vertices}

## Converts an explicitly provided path to line records. No route search.
static func path(points: PackedVector3Array,color: Color = Color.WHITE,max_segments: int = 4096) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	if max_segments < 1 or max_segments > 50000 or points.size() > max_segments+1 or not _color(color):
		return out
	for p: Vector3 in points:
		if not _point(p): return []
	for i: int in range(1,points.size()):
		if points[i-1] != points[i]: out.append({"a":points[i-1],"b":points[i],"color":color})
	return out
