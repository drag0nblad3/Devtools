extends SceneTree
const Field = preload("res://runtime/scalar_field.gd")

func _initialize() -> void:
	var f := Field.new()
	var blocked: Array[Vector3i] = [Vector3i(2,0,0),Vector3i(2,1,0),Vector3i(2,0,1),Vector3i(2,1,1)]
	if not f.configure(Vector3i(4,2,2),blocked) or not f.deposit(Vector3i.ZERO,10.0):
		push_error("field setup failed")
		quit(1)
		return
	var a := f.snapshot()
	if not f.begin_step(Vector3(0.1,0.1,0.1),0.2) or f.advance(3)["status"] != "pending" or f.snapshot() != a or f.deposit(Vector3i.ZERO,1.0):
		push_error("partial step exposed or changed state")
		quit(1)
		return
	if not f.cancel_step() or f.snapshot() != a or not f.begin_step(Vector3(0.1,0.1,0.1),0.2):
		push_error("cancel failed")
		quit(1)
		return
	var used: int = 0
	for i: int in range(6):
		var r: Dictionary = f.advance(3)
		used += r["used"]
		if r["used"] > 3 or (i < 5 and r["status"] != "pending") or (i == 5 and r["status"] != "complete"):
			push_error("slice accounting failed")
			quit(1)
			return
	if used != 16 or absf(f.total()-8.0) > 0.00001 or absf(f.sample(Vector3i(0,0,1))-0.8) > 0.00001 or f.sample(Vector3i(3,0,0)) != 0.0 or f.begin_step(Vector3(0.5,0.5,0.5)):
		push_error("field mass, boundary or coefficient failed")
		quit(1)
		return
	for i: int in range(50):
		if not f.begin_step(Vector3(0.1,0.1,0.1)) or f.advance(16)["status"] != "complete":
			push_error("repeated diffusion failed")
			quit(1)
			return
	if absf(f.total()-8.0) > 0.00001 or f.sample(Vector3i(3,1,1)) != 0.0:
		push_error("wall leak or mass error")
		quit(1)
		return
	print("DEVTOOLS_SCALAR_FIELD_OK cells=16 slice=3 mass=",f.total())
	quit(0)
