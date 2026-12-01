extends SceneTree
const Controller = preload("runtime/heightfield_rebuild_controller.gd")
const Worker = preload("runtime/heightfield_window_worker.gd")
const LOD = preload("runtime/heightfield_visual_lod.gd")
func _initialize() -> void:
	var input := PackedFloat64Array([33,33,0,0,32,1,1,1])
	for i: int in range(1089):
		input.append(0.0)
	var node: Node3D = Controller.stage(Worker.build(input))
	var ok: bool = node != null
	if ok:
		var mesh: ArrayMesh = node.get_meta("full_mesh")
		var errors: Dictionary = LOD.errors(mesh,33,33)
		ok = ok and LOD.choose(errors,1.0,100.0,2.0)==32 and LOD.choose(errors,0.0,100.0,2.0)==1
		var body: StaticBody3D = node.get_child(1)
		var collider: CollisionShape3D = body.get_child(0)
		var shape: Shape3D = collider.shape
		ok = ok and Controller._apply_visual(node,8)
		var visual: MeshInstance3D = node.get_child(0)
		var reduced: ArrayMesh = visual.mesh
		ok = ok and reduced.surface_get_array_index_len(0)==176*3 and collider.shape==shape
		var arrays: Array = reduced.surface_get_arrays(0)
		var perimeter: Dictionary = {}
		for p: Vector3 in arrays[Mesh.ARRAY_VERTEX]:
			if p.x==0 or p.x==32 or p.z==0 or p.z==32:
				perimeter[p]=true
		ok = ok and perimeter.size()==128 and Controller._apply_visual(node,1) and visual.mesh==mesh and collider.shape==shape
		node.free()
	if ok:
		print("DEVTOOLS_HEIGHTFIELD_LOD_OK")
	else:
		push_error("native heightfield LOD regression")
	quit(0 if ok else 1)
