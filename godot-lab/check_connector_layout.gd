extends SceneTree
const Geometry = preload("res://runtime/occupancy_geometry.gd")
const Stairs = preload("res://runtime/stair_geometry.gd")
const Clearance = preload("res://runtime/connector_clearance.gd")

func _initialize() -> void:
	call_deferred("_run")

func _v(a: Array) -> Vector3:
	return Vector3(a[0],a[1],a[2])

func _mask(a: Array) -> PackedInt32Array:
	var result := PackedInt32Array()
	for v: Variant in a:
		result.append(int(v))
	return result

func _upper(rows: Array[Dictionary]) -> Node3D:
	var slab: Node3D = Geometry.build_boxes(rows,1.0,1.75,0.25)
	var body: StaticBody3D = slab.get_child(0)
	body.collision_layer = 3
	return slab

func _run() -> void:
	var args: PackedStringArray = OS.get_cmdline_user_args()
	if args.size() != 1:
		quit(1)
		return
	var value: Variant = JSON.parse_string(FileAccess.get_file_as_string(args[0]))
	if not value is Dictionary:
		quit(1)
		return
	var w: int = int(value["width"])
	var h: int = int(value["height"])
	var full: Array[Dictionary] = Geometry.regions(w,h,_mask(value["full"]))
	var cut: Array[Dictionary] = Geometry.regions(w,h,_mask(value["upper"]))
	var expected: Array = value["regions"]
	if cut.size() != expected.size() or int(value["removed"]) != 21:
		quit(1)
		return
	for i: int in range(cut.size()):
		var e: Dictionary = expected[i]
		if cut[i]["kind"] != int(e["kind"]) or cut[i]["rect"] != Rect2i(int(e["x"]),int(e["y"]),int(e["width"]),int(e["height"])):
			quit(1)
			return
	var start: Vector3 = _v(value["start"])
	var finish: Vector3 = _v(value["finish"])
	var p: Dictionary = Stairs.plan(start,finish,value["stairWidth"],value["maxRise"],value["minTread"])
	if p["status"] != "ready":
		quit(1)
		return
	var lower: Node3D = Geometry.build_boxes(full,1.0,-0.25,0.25)
	var upper: Node3D = _upper(cut)
	var stair: Node3D = Stairs.build(start,finish,value["stairWidth"],value["maxRise"],value["minTread"])
	root.add_child(lower)
	root.add_child(upper)
	root.add_child(stair)
	await physics_frame
	await physics_frame
	var space: PhysicsDirectSpaceState3D = lower.get_world_3d().direct_space_state
	var samples := PackedVector3Array([Vector3(0.5,0,2.5)])
	for row: Dictionary in p["steps"]:
		samples.append(row["surface"])
	samples.append(Vector3(7.5,2,2.5))
	var clear: Dictionary = Clearance.audit(space,samples,0.2,1.2)
	upper.free()
	upper = _upper(full)
	root.add_child(upper)
	await physics_frame
	await physics_frame
	var blocked: Dictionary = Clearance.audit(space,samples,0.2,1.2)
	lower.free()
	upper.free()
	stair.free()
	if clear["status"] != "clear" or blocked["status"] != "blocked":
		push_error("opening/connector physical integration mismatch: "+str(clear)+" "+str(blocked))
		quit(1)
		return
	print("DEVTOOLS_CONNECTOR_LAYOUT_OK samples=",samples.size()," opening=verified blocked_without_opening=verified")
	quit(0)
