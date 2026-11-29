extends SceneTree
const Loader = preload("res://assembly_loader.gd")
const Lod = preload("res://runtime/lod_policy.gd")
const Switcher = preload("res://runtime/assembly_lod.gd")
const Motion = preload("res://runtime/motion_math.gd")
const Bake = preload("res://runtime/scene_bake.gd")
const MANIFEST := "res://assemblies/assembly.json"
var _failed := false

func _initialize() -> void:
	call_deferred("_run")


func _expect(ok: bool, message: String) -> void:
	if not ok:
		push_error(message)
		_failed = true


func _run() -> void:
	_test_lod()
	_test_ik()
	_test_model()
	if not _failed:
		print("DEVTOOLS_RUNTIME_OK")
	quit(1 if _failed else 0)


func _test_lod() -> void:
	var thresholds: Array[float] = [120.0, 45.0]
	_expect(Lod.choose(110.0, 0, thresholds) == 0, "LOD hysteresis high")
	_expect(Lod.choose(95.0, 0, thresholds) == 1, "LOD downshift")
	_expect(Lod.choose(125.0, 1, thresholds) == 1, "LOD hysteresis low")
	_expect(Lod.choose(150.0, 1, thresholds) == 0, "LOD upshift")
	_expect(Lod.choose(20.0, 0, thresholds) == 2, "LOD multi-level")
	_expect(Lod.choose(150.0, 2, thresholds) == 0, "LOD multi-level up")
	_expect(Lod.choose(-1.0, 0, thresholds) == -1, "Invalid pixels")
	_expect(is_equal_approx(Lod.orthographic_pixels(0.5, 5.0, 1000.0), 200.0), "Orthographic pixels")
	_expect(Lod.perspective_pixels(1.0, 5.0, 60.0, 720.0) > Lod.perspective_pixels(1.0, 10.0, 60.0, 720.0), "Perspective distance")


func _test_ik() -> void:
	for target: Vector3 in [Vector3(1, 0, 0), Vector3(10, 0, 0), Vector3.ZERO, Vector3(0, 1, 0)]:
		var solution := Motion.two_bone(Vector3.ZERO, target, Vector3.UP, 1.2, 0.8)
		_expect(not solution.is_empty(), "IK solution")
		if solution.is_empty():
			continue
		var joint: Vector3 = solution["joint"]
		var end: Vector3 = solution["end"]
		_expect(absf(joint.length() - 1.2) < 0.0001, "Upper length")
		_expect(absf(end.distance_to(joint) - 0.8) < 0.0001, "Lower length")
		if target.length() == 1.0:
			_expect(end.is_equal_approx(target), "Reachable target")
	_expect(Motion.two_bone(Vector3.ZERO, Vector3.ONE, Vector3.UP, -1, 1).is_empty(), "Reject negative bone")
	_expect(Motion.foot_cycle(0.0, 1.0, 0.2).is_equal_approx(Motion.foot_cycle(1.0, 1.0, 0.2)), "Gait loops")
	_expect(Motion.foot_cycle(0.82, 1.0, 0.2).y > 0.1, "Swing lift")


func _test_model() -> void:
	var model: Node3D = Loader.build(MANIFEST, 0)
	_expect(model != null, "Missing model")
	if model == null:
		return
	var switcher := Switcher.new()
	_expect(switcher.bind(model, MANIFEST), "LOD cache bind")
	var shoulder := model.get_node("Body/LeftShoulder") as Node3D
	var elbow := shoulder.get_node("LeftElbow") as Node3D
	var visual := shoulder.get_node("Visual") as MeshInstance3D
	var before: int = visual.mesh.get_faces().size()
	shoulder.rotate_z(0.42)
	var saved_rotation := shoulder.rotation
	var saved_elbow := elbow.position
	_expect(switcher.set_level(2), "LOD switch")
	_expect(visual.mesh.get_faces().size() < before, "LOD reduces geometry")
	_expect(shoulder.rotation.is_equal_approx(saved_rotation) and elbow.position.is_equal_approx(saved_elbow), "LOD preserves pose")
	_expect(switcher.set_level(0) and visual.mesh.get_faces().size() == before, "LOD restore")
	var path := "user://devtools_test_%d.scn" % Time.get_ticks_usec()
	_expect(Bake.save_generated(model, path) == OK, "Bake save")
	if FileAccess.file_exists(path):
		var packed := ResourceLoader.load(path, "PackedScene", ResourceLoader.CACHE_MODE_IGNORE) as PackedScene
		_expect(packed != null, "Bake load")
		if packed != null:
			var copy := packed.instantiate()
			var copy_shoulder := copy.get_node_or_null("Body/LeftShoulder") as Node3D
			_expect(copy_shoulder != null and copy_shoulder.rotation.is_equal_approx(saved_rotation), "Baked pivot")
			var copy_visual := copy.get_node_or_null("Body/LeftShoulder/Visual") as MeshInstance3D
			_expect(copy_visual != null and copy_visual.mesh != null and copy_visual.mesh.get_faces().size() == before, "Baked geometry")
			copy.free()
		_expect(Bake.save_generated(model, path) == ERR_ALREADY_EXISTS, "Bake overwrite guard")
		DirAccess.remove_absolute(ProjectSettings.globalize_path(path))
	model.free()
