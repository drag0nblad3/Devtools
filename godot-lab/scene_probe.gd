extends RefCounted
## Reusable static mesh inventory and real-renderer frame sampling.
## Inventory counts authored triangle faces; render monitors include the whole viewport.

static func inventory(model: Node3D) -> Dictionary:
	var nodes: Array[Node] = model.find_children("*", "MeshInstance3D", true, false)
	var bounds := AABB()
	var first := true
	var triangles: int = 0
	var surfaces: int = 0
	var materials: Dictionary = {}
	var mesh_count: int = 0
	for child: MeshInstance3D in nodes:
		if child.mesh == null:
			continue
		mesh_count += 1
		var box: AABB = child.global_transform * child.mesh.get_aabb()
		bounds = box if first else bounds.merge(box)
		first = false
		triangles += int(child.mesh.get_faces().size() / 3.0)
		surfaces += child.mesh.get_surface_count()
		for i: int in child.mesh.get_surface_count():
			var material := child.get_active_material(i)
			materials[material.get_instance_id() if material != null else 0] = true
	return {"mesh_nodes": mesh_count, "triangles": triangles, "surfaces": surfaces, "materials": materials.size(), "bounds": bounds}


static func fit(camera: Camera3D, bounds: AABB, direction: Vector3, aspect: float = 1.0) -> void:
	var center := bounds.get_center()
	var radius: float = maxf(bounds.size.length() * 0.5, 0.05)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.keep_aspect = Camera3D.KEEP_HEIGHT
	camera.size = radius * 2.3 / minf(aspect, 1.0)
	camera.position = center + direction.normalized() * radius * 3.0
	camera.far = maxf(10.0, radius * 8.0)
	camera.near = maxf(0.001, radius * 0.01)
	camera.look_at(center)


static func percentile(values: Array[float], p: float) -> float:
	var ordered: Array[float] = values.duplicate()
	ordered.sort()
	return ordered[clampi(ceili(p * ordered.size()) - 1, 0, ordered.size() - 1)]


static func sample(tree: SceneTree, warmup: int, count: int) -> Dictionary:
	for i: int in range(warmup):
		await tree.process_frame
		await RenderingServer.frame_post_draw
	var times: Array[float] = []
	var draws: float = 0.0
	var objects: float = 0.0
	var primitives: float = 0.0
	var last := Time.get_ticks_usec()
	for i: int in range(count):
		await tree.process_frame
		await RenderingServer.frame_post_draw
		var now := Time.get_ticks_usec()
		times.append(float(now - last) / 1000.0)
		last = now
		draws += Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)
		objects += Performance.get_monitor(Performance.RENDER_TOTAL_OBJECTS_IN_FRAME)
		primitives += Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME)
	return {"draw_calls": draws / count, "render_objects": objects / count, "render_primitives": primitives / count, "frame_ms_p50": percentile(times, 0.5), "frame_ms_p95": percentile(times, 0.95), "frame_ms_p99": percentile(times, 0.99)}
