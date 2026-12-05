extends MeshInstance3D
## Bounded local-space ribbon from ordered samples and a supplied view axis.
## Rebuilds a small ArrayMesh only on explicit refresh, not every frame.
var _points: Array[Vector3] = []
var _times: Array[float] = []
var _capacity: int = 64
var _life: float = 0.5
var _now: float = 0.0
var _spacing: float = 0.01

func configure(capacity: int = 64, life: float = 0.5, spacing: float = 0.01) -> bool:
	if capacity < 2 or capacity > 4096 or not is_finite(life) or life <= 0.0 or not is_finite(spacing) or spacing <= 0.0:
		return false
	_capacity = capacity
	_life = life
	_spacing = spacing
	if material_override == null:
		var material := StandardMaterial3D.new()
		material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		material.vertex_color_use_as_albedo = true
		material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		material.cull_mode = BaseMaterial3D.CULL_DISABLED
		material_override = material
	clear()
	return true

func _expire(now: float) -> void:
	_now = now
	while not _times.is_empty() and now-_times[0] >= _life:
		_times.pop_front()
		_points.pop_front()

func append_sample(point: Vector3, now: float) -> bool:
	if not point.is_finite() or not is_finite(now) or now < _now:
		return false
	_expire(now)
	if not _points.is_empty() and _points.back().distance_to(point) < _spacing:
		return false
	_points.append(point)
	_times.append(now)
	if _points.size() > _capacity:
		_points.pop_front()
		_times.pop_front()
	return true

func refresh(now: float, view_axis: Vector3, width: float, tint: Color = Color.WHITE) -> bool:
	if not is_finite(now) or now < _now or not view_axis.is_finite() or view_axis.length_squared() < 0.00000001 or not is_finite(width) or width <= 0.0 or not is_finite(tint.r) or not is_finite(tint.g) or not is_finite(tint.b) or not is_finite(tint.a):
		return false
	_expire(now)
	if _points.size() < 2:
		mesh = null
		return true
	var vertices := PackedVector3Array()
	var colors := PackedColorArray()
	var uvs := PackedVector2Array()
	var indices := PackedInt32Array()
	var axis := view_axis.normalized()
	var previous_side := Vector3.ZERO
	for i: int in _points.size():
		var tangent := _points[mini(i+1,_points.size()-1)]-_points[maxi(0,i-1)]
		if tangent.length_squared() < 0.00000001:
			tangent = _points[i]-_points[i-1] if i > 0 else _points[1]-_points[0]
		var side := tangent.cross(axis)
		if side.length_squared() < 0.00000001:
			side = tangent.cross(Vector3.RIGHT if absf(tangent.normalized().y) > 0.9 else Vector3.UP)
		side = side.normalized()
		if i > 0 and side.dot(previous_side) < 0.0:
			side = -side
		previous_side = side
		var alpha := clampf(1.0-(now-_times[i])/_life,0.0,1.0)
		var color := tint
		color.a *= alpha
		var half := width*0.5*alpha
		vertices.append(_points[i]-side*half)
		vertices.append(_points[i]+side*half)
		colors.append(color)
		colors.append(color)
		var u := float(i)/float(_points.size()-1)
		uvs.append(Vector2(u,0))
		uvs.append(Vector2(u,1))
		if i > 0:
			var k: int = i*2
			indices.append_array(PackedInt32Array([k-2,k-1,k,k-1,k+1,k]))
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_COLOR] = colors
	arrays[Mesh.ARRAY_TEX_UV] = uvs
	arrays[Mesh.ARRAY_INDEX] = indices
	var result := ArrayMesh.new()
	result.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	mesh = result
	return true

func sample_count() -> int:
	return _points.size()

func clear() -> void:
	_points.clear()
	_times.clear()
	mesh = null
