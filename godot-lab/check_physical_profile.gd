extends SceneTree
const Support = preload("res://runtime/support_cascade.gd")
const Index = preload("res://runtime/spatial_points.gd")
const Queries = preload("res://runtime/physics_queries.gd")
const Profiler = preload("res://runtime/span_profiler.gd")

func _initialize() -> void:
	var profiler := Profiler.new()
	var span: int = profiler.begin("structure",0)
	var mass := PackedFloat64Array([8,1,1,0])
	var anchor := PackedByteArray([0,0,0,1])
	var sources := PackedInt32Array([0,0,1,2])
	var targets := PackedInt32Array([1,2,3,3])
	var limits := PackedFloat64Array([6,6,20,20])
	var share := PackedFloat64Array([1,1,1,1])
	var stable: Dictionary = Support.solve(mass,anchor,sources,targets,limits,share)
	var fallen: Dictionary = Support.solve(mass,anchor,sources,targets,limits,share,PackedInt32Array([1]))
	if stable["status"] != "stable" or stable["loads"][3] != 10.0 or fallen["status"] != "stable" or fallen["destroyed"][0] != 1:
		quit(1)
		return
	var index := Index.new(4.0)
	for i: int in range(4):
		if fallen["destroyed"][i] == 0:
			index.put(str(i),Vector3(i,0,0))
	var q: Dictionary = index.radius(Vector3.ZERO,10.0)
	if q["status"] != "complete" or q["hits"].size() != 2 or index.count() != 2 or Queries == null:
		quit(1)
		return
	if profiler.end(span,5)["status"] != "complete" or profiler.report()["root_usec"] != 5:
		quit(1)
		return
	print("DEVTOOLS_PHYSICAL_PROFILE_OK")
	quit(0)
