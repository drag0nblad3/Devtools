extends RefCounted
## Apply validated portable socket placements to existing presentation nodes.
## No node creation, skeleton ownership, collision or rule authority.
static func apply_placements(parent: Node3D, placements: Array, targets: Dictionary) -> bool:
	if not is_instance_valid(parent) or placements.size() > 4096:
		return false
	var planned: Array[Dictionary] = []
	var seen: Dictionary = {}
	for p: Variant in placements:
		if not p is Dictionary or not p.get("id") is String or not targets.has(p["id"]):
			return false
		var node: Variant = targets[p["id"]]
		if not node is Node3D or not is_instance_valid(node) or node.get_parent() != parent or seen.has(node):
			return false
		var pos: Variant = p.get("position")
		var rot: Variant = p.get("rotation")
		var scale_value: Variant = p.get("scale")
		if not pos is Array or pos.size() != 3 or not rot is Array or rot.size() != 4 or not _number(scale_value) or float(scale_value) <= 0.0:
			return false
		for v: Variant in pos + rot:
			if not _number(v):
				return false
		var q := Quaternion(float(rot[0]),float(rot[1]),float(rot[2]),float(rot[3]))
		if absf(q.length() - 1.0) > 0.00001:
			return false
		var t := Transform3D(Basis(q.normalized()).scaled(Vector3.ONE * float(scale_value)),Vector3(float(pos[0]),float(pos[1]),float(pos[2])))
		seen[node] = true
		planned.append({"node":node,"transform":t})
	for entry: Dictionary in planned:
		var node: Node3D = entry["node"]
		node.transform = entry["transform"]
	return true

static func _number(value: Variant) -> bool:
	return (value is float or value is int) and is_finite(float(value)) and absf(float(value)) <= 1.0e12
