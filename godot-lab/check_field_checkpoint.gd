extends SceneTree
const Convert = preload("res://runtime/field_checkpoint.gd")
const Dense = preload("res://runtime/scalar_field.gd")
const Sparse = preload("res://runtime/sparse_field.gd")
const Active = preload("res://runtime/active_field.gd")

func _finish(model: RefCounted, dense: bool) -> bool:
	var ok: bool = model.begin_step(Vector3(0.125,0.125,0.0625),0.125) if dense else model.begin_step(PackedFloat64Array([0.125,0.125,0.125,0.125,0.0625,0.0625]),0.125)
	if not ok:
		return false
	while true:
		var r: Dictionary = model.advance(7)
		if r["status"] == "complete":
			return true
		if r["status"] != "pending":
			return false
	return false

func _initialize() -> void:
	var shape := Vector3i(9,7,3)
	var origin := Sparse.new()
	origin.configure(shape,1000)
	var wall := Vector3i(3,4,1)
	origin.set_blocked(wall)
	origin.deposit(Vector3i(2,4,1),4.0)
	origin.deposit(Vector3i(5,1,0),2.0)
	if not _finish(origin,false):
		quit(1)
		return
	var saved: Dictionary = origin.checkpoint()
	var expected := Sparse.new()
	expected.restore_checkpoint(saved)
	_finish(expected,false)
	var backends: Array[String] = ["dense","sparse","packed-active"]
	for source: String in backends:
		var packet: Dictionary = Convert.convert(saved,source,1000)
		for target: String in backends:
			var converted: Dictionary = Convert.convert(packet,target,1000)
			var model: RefCounted = Dense.new() if target == "dense" else (Sparse.new() if target == "sparse" else Active.new())
			if converted.is_empty() or not model.restore_checkpoint(bytes_to_var(var_to_bytes(converted))) or model.revision != saved["revision"]:
				push_error("field conversion restore failed")
				quit(1)
				return
			for z: int in range(shape.z):
				for y: int in range(shape.y):
					for x: int in range(shape.x):
						var p := Vector3i(x,y,z)
						if model.sample(p) != origin.sample(p):
							quit(1)
							return
			if model.deposit(wall,1.0) or not _finish(model,target=="dense"):
				quit(1)
				return
			for z: int in range(shape.z):
				for y: int in range(shape.y):
					for x: int in range(shape.x):
						var p := Vector3i(x,y,z)
						if absf(model.sample(p)-expected.sample(p)) > 0.000000000001:
							quit(1)
							return
	var huge := Sparse.new()
	huge.configure(Vector3i(1000000,1000000,1000000),10)
	huge.deposit(Vector3i(999999,999999,999999),1.0)
	var huge_saved: Dictionary = huge.checkpoint()
	var invalid: Dictionary = saved.duplicate(true)
	invalid["walls"][Vector3i(2,4,1)] = true
	if not Convert.convert(saved,"packed-active",1).is_empty() or not Convert.convert(huge_saved,"dense").is_empty() or Convert.convert(huge_saved,"sparse") != huge_saved or not Convert.convert(invalid,"dense").is_empty() or origin.checkpoint() != saved:
		quit(1)
		return
	print("DEVTOOLS_FIELD_CHECKPOINT_OK conversions=9")
	quit(0)
