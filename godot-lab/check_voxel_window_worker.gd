extends SceneTree
const Worker = preload("runtime/voxel_window_worker.gd")
const Stage = preload("runtime/voxel_window_stage.gd")
const Pool = preload("runtime/numeric_worker_pool.gd")
func _initialize() -> void:
	call_deferred("_run")
func _window(covered: bool) -> PackedFloat64Array:
	var data := PackedFloat64Array([0,0,0,1,1,1,6])
	data.resize(34)
	data[7+13]=2
	if covered:
		data[7+14]=2
	return data
func _run() -> void:
	var pool := Pool.new()
	var input: PackedFloat64Array = _window(true)
	var expected: PackedFloat64Array = Worker.build(input)
	var ok: bool = expected.size()==66 and pool.start(Worker.build,1,2)
	if ok:
		var id: int = pool.submit(input,0)
		ok = id>=0
		var received := PackedFloat64Array()
		for i: int in range(400):
			var rows: Array[Dictionary] = pool.drain(1)
			if not rows.is_empty():
				ok = ok and rows[0]["id"]==id and rows[0]["status"]=="complete"
				received=rows[0]["output"]
				break
			await create_timer(.005).timeout
		ok = ok and received==expected
		var node: Node3D = Stage.stage(received)
		ok = ok and node!=null and node.get_child_count()==2
		if node!=null:
			node.free()
		var limited: PackedFloat64Array = _window(false)
		limited[6]=1
		ok = ok and Worker.build(limited)==PackedFloat64Array([0]) and Stage.stage(PackedFloat64Array([0]))==null
	pool.shutdown()
	if ok:
		print("DEVTOOLS_VOXEL_WINDOW_OK")
	else:
		push_error("voxel window worker regression")
	quit(0 if ok else 1)
