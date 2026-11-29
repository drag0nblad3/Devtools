extends RefCounted
## Audits visible, axis-aligned logical UI targets in a known viewport/canvas space.
## Set devtools_target=true to include non-buttons or false to exclude a button.
## Set devtools_group to separate independent/modal interaction layers.

static func bounds(node: Control) -> Rect2:
	var t := node.get_global_transform_with_canvas()
	var points: Array[Vector2] = [t * Vector2.ZERO, t * Vector2(node.size.x, 0), t * node.size, t * Vector2(0, node.size.y)]
	var box := Rect2(points[0], Vector2.ZERO)
	for p: Vector2 in points:
		box = box.expand(p)
	return box


static func _rect(r: Rect2) -> Array:
	return [r.position.x, r.position.y, r.size.x, r.size.y]


static func scan(root: Control, safe: Rect2, min_target: Vector2 = Vector2(48, 48), overlap_tolerance: float = 0.05) -> Dictionary:
	if root == null or not safe.has_area() or min_target.x <= 0 or min_target.y <= 0 or not is_finite(overlap_tolerance) or overlap_tolerance < 0.0 or overlap_tolerance > 1.0:
		return {"ok": false, "targets": [], "issues": [{"code": "invalid_settings"}]}
	var candidates: Array[Node] = [root]
	candidates.append_array(root.find_children("*", "Control", true, false))
	var targets: Array[Dictionary] = []
	var issues: Array[Dictionary] = []
	for node: Control in candidates:
		if not node.is_visible_in_tree() or not bool(node.get_meta("devtools_target", node is BaseButton)):
			continue
		if node is BaseButton and node.disabled:
			continue
		var path := str(root.get_path_to(node))
		var box := bounds(node)
		var group := str(node.get_meta("devtools_group", "default"))
		targets.append({"path": path, "group": group, "bounds": box})
		if box.size.x < min_target.x - 0.01 or box.size.y < min_target.y - 0.01:
			issues.append({"code": "small_target", "path": path, "rect": _rect(box)})
		if not safe.grow(0.01).encloses(box):
			issues.append({"code": "outside_safe_area", "path": path, "rect": _rect(box)})
		var ancestor: Node = node.get_parent()
		while ancestor != null:
			if ancestor is Control and ancestor.clip_contents and not bounds(ancestor).grow(0.01).encloses(box):
				issues.append({"code": "clipped_target", "path": path, "ancestor": str(root.get_path_to(ancestor))})
				break
			if ancestor == root:
				break
			ancestor = ancestor.get_parent()
	for i: int in targets.size():
		var a: Dictionary = targets[i]
		var x: Rect2 = a["bounds"]
		if not x.has_area():
			continue
		for j: int in range(i + 1, targets.size()):
			var b: Dictionary = targets[j]
			var y: Rect2 = b["bounds"]
			if a["group"] != b["group"] or not y.has_area():
				continue
			var area := x.intersection(y).get_area()
			var fraction: float = area / minf(x.get_area(), y.get_area())
			if fraction > overlap_tolerance:
				issues.append({"code": "overlap", "path": a["path"], "other": b["path"], "fraction": fraction})
	var serialized: Array[Dictionary] = []
	for target: Dictionary in targets:
		serialized.append({"path": target["path"], "group": target["group"], "rect": _rect(target["bounds"])})
	return {"ok": issues.is_empty(), "safe": _rect(safe), "targets": serialized, "issues": issues}
