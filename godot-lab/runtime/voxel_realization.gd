extends RefCounted
## Realize portable outward-wound voxel triangles as flat-shaded surfaces.
## Caller owns node attachment, transforms, revision and disposal.
static func _number(v: Variant, limit: float) -> bool:
	return (v is int or v is float) and is_finite(float(v)) and absf(float(v)) <= limit

static func build(data: Dictionary, palette: Dictionary = {}, collision: bool = false, scale_factor: float = 1.0) -> Node3D:
	var vertices: Variant = data.get("vertices")
	var faces: Variant = data.get("faces")
	var materials: Variant = data.get("materials")
	if not vertices is Array or not faces is Array or not materials is Array or vertices.size() > 800000 or faces.size() > 400000 or materials.size() != faces.size() or not is_finite(scale_factor) or scale_factor <= 0.0 or scale_factor > 10000.0:
		return null
	var positions := PackedVector3Array()
	for row: Variant in vertices:
		if not row is Array or row.size() != 3:
			return null
		for v: Variant in row:
			if not _number(v,1000000.0):
				return null
		var point := Vector3(row[0],row[1],row[2])*scale_factor
		if not point.is_finite() or point.abs().length() > 10000000.0:
			return null
		positions.append(point)
	var groups: Dictionary = {}
	for i: int in range(faces.size()):
		var f: Variant = faces[i]
		var m: Variant = materials[i]
		if not f is Array or f.size() != 3 or not _number(m,2147483647.0) or float(m) != floorf(float(m)) or int(m) <= 0:
			return null
		var ids := PackedInt32Array()
		for v: Variant in f:
			if not _number(v,800000.0) or float(v) != floorf(float(v)) or int(v) < 0 or int(v) >= positions.size():
				return null
			ids.append(int(v))
		var a: Vector3 = positions[ids[0]]
		var b: Vector3 = positions[ids[1]]
		var c: Vector3 = positions[ids[2]]
		var normal: Vector3 = (b-a).cross(c-a)
		if not normal.is_finite() or normal.length_squared() <= 0.000000000001:
			return null
		var id: int = int(m)
		if not groups.has(id):
			if groups.size() >= 256:
				return null
			groups[id] = SurfaceTool.new()
			var surface: SurfaceTool = groups[id]
			surface.begin(Mesh.PRIMITIVE_TRIANGLES)
		var tool: SurfaceTool = groups[id]
		var direction: Vector3 = normal.normalized()
		# Godot uses clockwise winding, while the portable mesh is CCW.
		for p: Vector3 in [a,c,b]:
			tool.set_normal(direction)
			tool.add_vertex(p)
	var mesh := ArrayMesh.new()
	var ordered: Array = groups.keys()
	ordered.sort()
	for id: int in ordered:
		var tool: SurfaceTool = groups[id]
		var mat: Variant = palette.get(id)
		if mat != null and not mat is Material:
			return null
		if mat != null:
			tool.set_material(mat)
		tool.commit(mesh)
	var root := Node3D.new()
	if faces.is_empty():
		return root
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	root.add_child(instance)
	if collision:
		var body := StaticBody3D.new()
		var collider := CollisionShape3D.new()
		collider.shape = mesh.create_trimesh_shape()
		body.add_child(collider)
		root.add_child(body)
	return root
