extends MeshInstance3D
## Reusable local-plane annular mesh, with configurable arc and tint.
## Caller supplies actual placement and authoritative selection/range.
func configure(radius: float, width: float, sweep: float = TAU, segments: int = 48, tint: Color = Color(1,0.8,0.2), normal: Vector3 = Vector3.UP) -> bool:
	if not is_finite(radius) or radius <= 0.0 or not is_finite(width) or width <= 0.0 or width >= radius*2.0 or not is_finite(sweep) or sweep <= 0.0 or sweep > TAU or segments < 3 or segments > 1024 or not normal.is_finite() or normal.length_squared() < 0.00000001 or not is_finite(tint.r) or not is_finite(tint.g) or not is_finite(tint.b) or not is_finite(tint.a):
		return false
	var n := normal.normalized()
	var helper := Vector3.RIGHT if absf(n.y) > 0.9 else Vector3.UP
	var u := (helper-n*helper.dot(n)).normalized()
	var v := n.cross(u)
	var vertices := PackedVector3Array()
	var normals := PackedVector3Array()
	var uv := PackedVector2Array()
	var indices := PackedInt32Array()
	for i: int in range(segments+1):
		var t := float(i)/float(segments)
		var dir := u*cos(t*sweep)+v*sin(t*sweep)
		vertices.append(dir*(radius-width*0.5))
		vertices.append(dir*(radius+width*0.5))
		normals.append(n)
		normals.append(n)
		uv.append(Vector2(t,0))
		uv.append(Vector2(t,1))
		if i > 0:
			var k: int = i*2
			indices.append_array(PackedInt32Array([k-2,k,k-1,k-1,k,k+1]))
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_TEX_UV] = uv
	arrays[Mesh.ARRAY_INDEX] = indices
	var result := ArrayMesh.new()
	result.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	mesh = result
	var material := StandardMaterial3D.new()
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	material.albedo_color = tint
	material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	material_override = material
	return true
