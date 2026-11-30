extends SceneTree
const Geometry = preload("res://runtime/occupancy_geometry.gd")

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var width: int = 7
	var height: int = 7
	var cells := PackedInt32Array()
	cells.resize(width*height)
	for y: int in range(2,5):
		for x: int in range(2,5):
			cells[y*width+x] = 1
	var floor: Array[Dictionary] = Geometry.regions(width,height,cells)
	var wall_cells: PackedInt32Array = Geometry.boundary_walls(width,height,cells)
	var walls: Array[Dictionary] = Geometry.regions(width,height,wall_cells)
	var reconstructed := PackedInt32Array()
	reconstructed.resize(cells.size())
	for row: Dictionary in walls:
		var rect: Rect2i = row["rect"]
		for y: int in range(rect.position.y,rect.end.y):
			for x: int in range(rect.position.x,rect.end.x):
				if cells[y*width+x] != 0 or reconstructed[y*width+x] != 0:
					quit(1)
					return
				reconstructed[y*width+x] = row["kind"]
	if floor.size() != 1 or reconstructed != wall_cells or walls.size() != 4:
		quit(1)
		return
	var floor_node: Node3D = Geometry.build_boxes(floor,1.0,-0.25,0.25)
	var wall_node: Node3D = Geometry.build_boxes(walls,1.0,0.0,2.0)
	if floor_node == null or wall_node == null or Geometry.build_boxes(walls,1.0,0.0,2.0,{},true,1) != null:
		quit(1)
		return
	root.add_child(floor_node)
	root.add_child(wall_node)
	await physics_frame
	await physics_frame
	var space: PhysicsDirectSpaceState3D = floor_node.get_world_3d().direct_space_state
	var down: Dictionary = space.intersect_ray(PhysicsRayQueryParameters3D.create(Vector3(3.5,3,3.5),Vector3(3.5,-2,3.5)))
	var sideways: Dictionary = space.intersect_ray(PhysicsRayQueryParameters3D.create(Vector3(3.5,1,3.5),Vector3(0.5,1,3.5)))
	var outside: Dictionary = space.intersect_ray(PhysicsRayQueryParameters3D.create(Vector3(0.5,3,0.5),Vector3(0.5,-2,0.5)))
	var ok: bool = not down.is_empty() and absf(down["position"].y) < 0.0001 and not sideways.is_empty() and absf(sideways["position"].x-2.0) < 0.0001 and outside.is_empty()
	floor_node.free()
	wall_node.free()
	if not ok:
		push_error("occupancy collision alignment mismatch")
		quit(1)
		return
	print("DEVTOOLS_OCCUPANCY_GEOMETRY_OK floor=9 wall_rects=4 collision=verified")
	quit(0)
