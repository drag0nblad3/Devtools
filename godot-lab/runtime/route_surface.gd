extends RefCounted
## Realize explicit conventional +Y-wound triangle surfaces from portable
## route-ribbon / junction-patch manifests. Main-thread only; no implicit scene edits.
static func _number(v: Variant) -> bool:
	return (v is int or v is float) and is_finite(float(v)) and absf(float(v)) <= 1000000.0

static func build(data: Dictionary, material: Material = null, collision: bool = false) -> Node3D:
	var vs: Variant = data.get("vertices")
	var fs: Variant = data.get("faces")
	var ts: Variant = data.get("uv")
	if not vs is Array or not fs is Array or not ts is Array or vs.size() < 3 or vs.size() > 200000 or fs.is_empty() or fs.size() > 400000 or ts.size() != vs.size():
		return null
	var positions := PackedVector3Array()
	var tex := PackedVector2Array()
	var normals := PackedVector3Array()
	var indices := PackedInt32Array()
	positions.resize(vs.size())
	tex.resize(vs.size())
	normals.resize(vs.size())
	for i: int in range(vs.size()):
		var p: Variant = vs[i]
		var uv: Variant = ts[i]
		if not p is Array or p.size() != 3 or not uv is Array or uv.size() != 2:
			return null
		for v: Variant in p:
			if not _number(v):
				return null
		for v: Variant in uv:
			if not _number(v):
				return null
		positions[i] = Vector3(p[0],p[1],p[2])
		tex[i] = Vector2(uv[0],uv[1])
	for face: Variant in fs:
		if not face is Array or face.size() != 3:
			return null
		var ids := PackedInt32Array()
		for index: Variant in face:
			if not _number(index) or float(index) != floorf(float(index)) or int(index) < 0 or int(index) >= positions.size():
				return null
			ids.append(int(index))
		var a: int = ids[0]
		var b: int = ids[1]
		var c: int = ids[2]
		var normal: Vector3 = (positions[b]-positions[a]).cross(positions[c]-positions[a])
		if not normal.is_finite() or normal.y <= 0.00000001:
			return null
		normals[a] += normal
		normals[b] += normal
		normals[c] += normal
		# Godot renders clockwise front faces; normals remain conventional +Y.
		indices.append(a)
		indices.append(c)
		indices.append(b)
	for i: int in range(normals.size()):
		if normals[i].length_squared() <= 0.0:
			return null
		normals[i] = normals[i].normalized()
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = positions
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_TEX_UV] = tex
	arrays[Mesh.ARRAY_INDEX] = indices
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	if material != null:
		mesh.surface_set_material(0,material)
	var root := Node3D.new()
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	root.add_child(instance)
	if collision:
		var body := StaticBody3D.new()
		var shape := CollisionShape3D.new()
		shape.shape = mesh.create_trimesh_shape()
		body.add_child(shape)
		root.add_child(body)
	return root
