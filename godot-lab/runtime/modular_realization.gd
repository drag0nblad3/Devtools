extends RefCounted
## Convert a trusted modular-attachments manifest to a detached pivot hierarchy.
## No asset loading, mesh construction, animation or automatic gameplay rules.

static func _vec(value: Variant) -> bool:
	if not value is Array or value.size() != 3:
		return false
	for v: Variant in value:
		if not (v is int or v is float) or not is_finite(float(v)) or absf(float(v)) > 100000000.0:
			return false
	return true

static func _v(value: Array) -> Vector3:
	return Vector3(value[0],value[1],value[2])

static func build(manifest: Dictionary, max_parts: int = 128) -> Dictionary:
	var parts: Variant = manifest.get("parts")
	if manifest.get("status") != "complete" or not parts is Array or parts.is_empty() or max_parts < 1 or max_parts > 128 or parts.size() > max_parts:
		return {"status":"invalid"}
	var frames: Dictionary = {}
	var ids: Dictionary = {}
	for i: int in range(parts.size()):
		var row: Variant = parts[i]
		if not row is Dictionary:
			return {"status":"invalid"}
		var id: Variant = row.get("id")
		var part: Variant = row.get("part")
		var parent: Variant = row.get("parent")
		var axes: Variant = row.get("basis")
		if not id is String or id.is_empty() or id.length() > 160 or ids.has(id) or not part is String or part.is_empty() or part.length() > 160 or (i == 0 and parent != null) or (i > 0 and (not parent is String or not ids.has(parent))) or not _vec(row.get("position")) or not axes is Array or axes.size() != 3:
			return {"status":"invalid"}
		for axis: Variant in axes:
			if not _vec(axis):
				return {"status":"invalid"}
		var basis := Basis(_v(axes[0]),_v(axes[1]),_v(axes[2]))
		if absf(basis.determinant()-1.0) > 0.00001 or absf(basis.x.length_squared()-1.0) > 0.00001 or absf(basis.y.length_squared()-1.0) > 0.00001 or absf(basis.z.length_squared()-1.0) > 0.00001 or absf(basis.x.dot(basis.y)) > 0.00001 or absf(basis.y.dot(basis.z)) > 0.00001 or absf(basis.z.dot(basis.x)) > 0.00001:
			return {"status":"invalid"}
		frames[id] = Transform3D(basis,_v(row["position"]))
		ids[id] = true
	# No engine nodes allocated before every row is validated.
	var root := Node3D.new()
	var pivots: Dictionary = {}
	for row: Dictionary in parts:
		var id: String = row["id"]
		var parent: Variant = row.get("parent")
		var frame: Transform3D = frames[id]
		var pivot := Node3D.new()
		pivot.set_meta("module_id",id)
		pivot.set_meta("module_part",row["part"])
		if parent == null:
			root.add_child(pivot)
			pivot.transform = frame
		else:
			var parent_frame: Transform3D = frames[parent]
			var parent_pivot: Node3D = pivots[parent]
			parent_pivot.add_child(pivot)
			pivot.transform = parent_frame.affine_inverse()*frame
		pivots[id] = pivot
	return {"status":"complete","root":root,"pivots":pivots}
