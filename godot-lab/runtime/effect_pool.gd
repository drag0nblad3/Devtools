extends Node3D
## Bounded visual-only burst pool. All positions are local to this node.
## Uses analytic trajectories and a fixed MultiMesh; no physics or gameplay events.
var capacity: int = 256
var _view: MultiMeshInstance3D
var _particles: Array[Dictionary] = []
var dropped: int = 0

func setup(limit: int = 256, mesh: Mesh = null) -> bool:
	if _view != null or limit < 1 or limit > 4096:
		return false
	capacity = limit
	if mesh == null:
		var sphere := SphereMesh.new()
		sphere.radius = 0.5
		sphere.height = 1.0
		sphere.radial_segments = 8
		sphere.rings = 4
		mesh = sphere
	var material := StandardMaterial3D.new()
	material.vertex_color_use_as_albedo = true
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	var multi := MultiMesh.new()
	multi.transform_format = MultiMesh.TRANSFORM_3D
	multi.use_colors = true
	multi.mesh = mesh
	multi.instance_count = capacity
	multi.visible_instance_count = 0
	_view = MultiMeshInstance3D.new()
	_view.multimesh = multi
	_view.material_override = material
	add_child(_view)
	return true


func burst(origin: Vector3, count: int, seed_value: int, tint: Color, speed: float = 2.0, life: float = 0.6, particle_size: float = 0.12, gravity: Vector3 = Vector3(0, -4, 0), axis: Vector3 = Vector3.UP, cone: float = PI) -> int:
	if _view == null or count < 0 or count > 4096 or not origin.is_finite() or not gravity.is_finite() or not is_finite(speed) or not is_finite(life) or not is_finite(particle_size) or speed < 0.0 or life <= 0.0 or particle_size <= 0.0 or not is_finite(tint.r) or not is_finite(tint.g) or not is_finite(tint.b) or not axis.is_finite() or axis.length_squared() < 0.00000001 or not is_finite(cone) or cone < 0.0 or cone > PI:
		return 0
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_value
	var up := axis.normalized()
	var helper := Vector3.RIGHT if absf(up.y) > 0.9 else Vector3.UP
	var tangent := (helper - up * helper.dot(up)).normalized()
	var bitangent := tangent.cross(up).normalized()
	var accepted: int = mini(count, capacity - _particles.size())
	dropped += count - accepted
	for i: int in range(accepted):
		var y: float = rng.randf_range(cos(cone), 1.0)
		var angle: float = rng.randf_range(0.0, TAU)
		var horizontal: float = sqrt(maxf(0.0, 1.0 - y * y))
		var direction := tangent * (horizontal * cos(angle)) + up * y + bitangent * (horizontal * sin(angle))
		_particles.append({"origin": origin, "velocity": direction * speed * rng.randf_range(0.55, 1.0), "gravity": gravity, "age": 0.0, "life": life * rng.randf_range(0.7, 1.0), "size": particle_size * rng.randf_range(0.7, 1.3), "color": tint})
	_refresh()
	return accepted


func advance(dt: float) -> void:
	if _view == null or not is_finite(dt) or dt < 0.0:
		return
	for i: int in range(_particles.size() - 1, -1, -1):
		var p: Dictionary = _particles[i]
		p["age"] = float(p["age"]) + dt
		if float(p["age"]) >= float(p["life"]):
			# Swap-delete; order has no semantic significance for opaque effects.
			_particles[i] = _particles.back()
			_particles.pop_back()
	_refresh()


func _refresh() -> void:
	var multi: MultiMesh = _view.multimesh
	var bounds := AABB()
	for i: int in _particles.size():
		var p: Dictionary = _particles[i]
		var t: float = p["age"]
		var ratio: float = clampf(t / float(p["life"]), 0.0, 1.0)
		var position: Vector3 = p["origin"] + p["velocity"] * t + p["gravity"] * (0.5 * t * t)
		var scale_value: float = float(p["size"]) * maxf(0.001, 1.0 - ratio)
		var transform_value := Transform3D(Basis.from_scale(Vector3.ONE * scale_value), position)
		multi.set_instance_transform(i, transform_value)
		var color: Color = p["color"]
		multi.set_instance_color(i, color.lerp(Color(0, 0, 0, 1), ratio * 0.55))
		var box: AABB = transform_value * multi.mesh.get_aabb()
		bounds = box if i == 0 else bounds.merge(box)
	multi.custom_aabb = bounds
	multi.visible_instance_count = _particles.size()


func snapshot() -> Array[Vector3]:
	var out: Array[Vector3] = []
	for p: Dictionary in _particles:
		var t: float = p["age"]
		out.append(p["origin"] + p["velocity"] * t + p["gravity"] * (0.5 * t * t))
	return out


func active_count() -> int:
	return _particles.size()


func reset() -> void:
	_particles.clear()
	dropped = 0
	if _view != null:
		_refresh()
