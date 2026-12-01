extends SceneTree
const Worker = preload("runtime/heightfield_window_worker.gd")
const Controller = preload("runtime/heightfield_rebuild_controller.gd")
const LOD = preload("runtime/heightfield_visual_lod.gd")
func _initialize() -> void:
	for size: int in [16,32,64]:
		var input := PackedFloat64Array([size+1,size+1,0,0,size,1,1,1])
		for y: int in range(size+1):
			for x: int in range(size+1):
				input.append((x+y)%7)
		var numeric: Array[int] = []
		var stage: Array[int] = []
		var lod: Array[int] = []
		for repeat: int in range(6):
			var started: int = Time.get_ticks_usec()
			var data: PackedFloat64Array = Worker.build(input)
			var calculated: int = Time.get_ticks_usec()
			var node: Node3D = Controller.stage(data)
			var staged: int = Time.get_ticks_usec()
			if node == null:
				quit(1)
				return
			var mesh: ArrayMesh = node.get_meta("full_mesh")
			var reduced: ArrayMesh = LOD.build(mesh,size+1,size+1,4)
			var ended: int = Time.get_ticks_usec()
			if reduced == null:
				node.free()
				quit(1)
				return
			if repeat>0:
				numeric.append(calculated-started)
				stage.append(staged-calculated)
				lod.append(ended-staged)
			node.free()
		print("DEVTOOLS_TERRAIN_PIPELINE_ROW ",JSON.stringify({"size":size,"numeric_usec":numeric,"resource_stage_usec":stage,"lod_usec":lod,"engine":Engine.get_version_info(),"os":OS.get_name()}))
	print("DEVTOOLS_TERRAIN_PIPELINE_OK")
	quit(0)
