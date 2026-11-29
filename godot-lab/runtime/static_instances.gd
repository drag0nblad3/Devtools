extends RefCounted
## Chunk repeated, opaque, static geometry into MultiMeshes.
## Input transforms are relative to the returned root; no gameplay collision is created.

static func build(mesh: Mesh, transforms: Array[Transform3D], material: Material, chunk_size: float = 8.0) -> Node3D:
	if mesh == null or transforms.is_empty() or not is_finite(chunk_size) or chunk_size <= 0.0:
		return null
	var chunks: Dictionary = {}
	for t: Transform3D in transforms:
		if not t.is_finite() or t.basis.determinant() <= 0.000001:
			return null
		var key := Vector2i(floori(t.origin.x / chunk_size), floori(t.origin.z / chunk_size))
		if not chunks.has(key):
			chunks[key] = []
		chunks[key].append(t)
	var root := Node3D.new()
	root.name = "StaticInstances"
	var keys: Array = chunks.keys()
	keys.sort_custom(func(a: Vector2i, b: Vector2i) -> bool: return a.x < b.x or (a.x == b.x and a.y < b.y))
	for key: Vector2i in keys:
		var origin := Vector3(key.x * chunk_size, 0, key.y * chunk_size)
		var list: Array = chunks[key]
		var multi := MultiMesh.new()
		multi.transform_format = MultiMesh.TRANSFORM_3D
		multi.mesh = mesh
		multi.instance_count = list.size()
		var bounds := AABB()
		for i: int in list.size():
			var t: Transform3D = list[i]
			t.origin -= origin
			multi.set_instance_transform(i, t)
			var box: AABB = t * mesh.get_aabb()
			bounds = box if i == 0 else bounds.merge(box)
		multi.custom_aabb = bounds
		var node := MultiMeshInstance3D.new()
		node.name = "Chunk_%s_%s" % [str(key.x), str(key.y)]
		node.multimesh = multi
		node.material_override = material
		root.add_child(node)
		node.position = origin
	return root
