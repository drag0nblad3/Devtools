extends RefCounted
## Build an ArrayMesh surface from caller-supplied geometry and four skin influences.
static func build(vertices: PackedVector3Array, normals: PackedVector3Array, indices: PackedInt32Array, bones: PackedInt32Array, weights: PackedFloat32Array, bone_count: int, uvs: PackedVector2Array = PackedVector2Array()) -> ArrayMesh:
	if vertices.is_empty() or vertices.size() > 100000 or normals.size() != vertices.size() or indices.is_empty() or indices.size() % 3 != 0 or indices.size() > 600000 or bones.size() != vertices.size()*4 or weights.size() != bones.size() or bone_count < 1 or bone_count > 256:
		return null
	if not uvs.is_empty() and uvs.size() != vertices.size():
		return null
	for uv: Vector2 in uvs:
		if not uv.is_finite():
			return null
	for i: int in vertices.size():
		if not vertices[i].is_finite() or not normals[i].is_finite() or absf(normals[i].length()-1.0) > 0.001:
			return null
		var total: float = 0.0
		for j: int in range(4):
			var k: int = i*4+j
			if bones[k] < 0 or bones[k] >= bone_count or not is_finite(weights[k]) or weights[k] < 0.0 or weights[k] > 1.0:
				return null
			total += weights[k]
		if absf(total-1.0) > 0.001:
			return null
	for index: int in indices:
		if index < 0 or index >= vertices.size():
			return null
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_INDEX] = indices
	if not uvs.is_empty():
		arrays[Mesh.ARRAY_TEX_UV] = uvs
	arrays[Mesh.ARRAY_BONES] = bones
	arrays[Mesh.ARRAY_WEIGHTS] = weights
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	return mesh
