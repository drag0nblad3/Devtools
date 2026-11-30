extends SceneTree
const Geometry = preload("res://runtime/occupancy_geometry.gd")

func _initialize() -> void:
	call_deferred("_run")

func _matches(rows: Array[Dictionary], expected: Array) -> bool:
	if rows.size() != expected.size():
		return false
	for i: int in range(rows.size()):
		var rect: Rect2i = rows[i]["rect"]
		var e: Dictionary = expected[i]
		if rows[i]["kind"] != int(e["kind"]) or rect != Rect2i(int(e["x"]),int(e["y"]),int(e["width"]),int(e["height"])):
			return false
	return true

func _run() -> void:
	var args: PackedStringArray = OS.get_cmdline_user_args()
	if args.size() != 1:
		push_error("expected generated portfolio path")
		quit(1)
		return
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(args[0]))
	if not parsed is Dictionary or not parsed.get("selected") is Array or parsed["selected"].is_empty():
		quit(1)
		return
	# Synthetic trusted generated data. Production consumers must validate
	# their own schema, bounds, seed/version and asset references.
	var layout: Dictionary = parsed["selected"][0]["content"]["layout"]
	var w: int = int(layout["width"])
	var h: int = int(layout["height"])
	if w < 1 or h < 1 or w*h > 2000000 or layout["floor"].size() != w*h or not layout["audit"]["ok"]:
		quit(1)
		return
	var floor := PackedInt32Array()
	for value: Variant in layout["floor"]:
		if value != 0 and value != 1:
			quit(1)
			return
		floor.append(int(value))
	var wall_cells: PackedInt32Array = Geometry.boundary_walls(w,h,floor)
	var floor_rows: Array[Dictionary] = Geometry.regions(w,h,floor)
	var wall_rows: Array[Dictionary] = Geometry.regions(w,h,wall_cells)
	if not _matches(floor_rows,layout["floorRegions"]) or not _matches(wall_rows,layout["wallRegions"]):
		push_error("portable/native occupancy partition divergence")
		quit(1)
		return
	var floor_node: Node3D = Geometry.build_boxes(floor_rows,1.0,-0.25,0.25)
	var wall_node: Node3D = Geometry.build_boxes(wall_rows,1.0,0.0,2.0)
	if floor_node == null or wall_node == null:
		if floor_node != null: floor_node.free()
		if wall_node != null: wall_node.free()
		quit(1)
		return
	root.add_child(floor_node)
	root.add_child(wall_node)
	await physics_frame
	await physics_frame
	var space: PhysicsDirectSpaceState3D = floor_node.get_world_3d().direct_space_state
	var good: bool = true
	var rooms: int = 0
	for room: Dictionary in layout["rooms"]:
		var x: float = float(room["center"][0])+0.5
		var z: float = float(room["center"][1])+0.5
		var hit: Dictionary = space.intersect_ray(PhysicsRayQueryParameters3D.create(Vector3(x,3,z),Vector3(x,-1,z)))
		if hit.is_empty() or absf(hit["position"].y) > 0.0001:
			good = false
			break
		rooms += 1
	var wall_count: int = 0
	for row: Dictionary in wall_rows:
		var rect: Rect2i = row["rect"]
		var x: float = float(rect.position.x)+0.5
		var z: float = float(rect.position.y)+0.5
		var hit: Dictionary = space.intersect_ray(PhysicsRayQueryParameters3D.create(Vector3(x,3,z),Vector3(x,-1,z)))
		if hit.is_empty() or absf(hit["position"].y-2.0) > 0.0001:
			good = false
			break
		wall_count += 1
	floor_node.free()
	wall_node.free()
	if not good or rooms == 0 or wall_count == 0:
		push_error("generated pack collision alignment failed")
		quit(1)
		return
	print("DEVTOOLS_PROCEDURAL_PACK_OK rooms=",rooms," floor_regions=",floor_rows.size()," wall_regions=",wall_count)
	quit(0)
