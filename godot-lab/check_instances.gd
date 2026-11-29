extends SceneTree
const Instances = preload("res://runtime/static_instances.gd")
const Governor = preload("res://runtime/quality_governor.gd")
var failed := false

func _initialize() -> void:
	call_deferred("_run")

func expect(ok: bool, msg: String) -> void:
	if not ok:
		push_error(msg)
		failed = true

func _run() -> void:
	var mesh := BoxMesh.new()
	mesh.size = Vector3(0.4, 1, 0.4)
	var placements: Array[Transform3D] = []
	for x: int in range(-3, 3):
		for z: int in range(-3, 3):
			placements.append(Transform3D(Basis(Vector3.UP, float(x + z) * 0.2), Vector3(x, 0.5, z)))
	var group := Instances.build(mesh, placements, null, 3.0)
	expect(group != null, "Instance build")
	if group != null:
		var count: int = 0
		var actual := AABB()
		var first := true
		for child: MultiMeshInstance3D in group.get_children():
			count += child.multimesh.instance_count
			var bounds: AABB = child.transform * child.multimesh.custom_aabb
			actual = bounds if first else actual.merge(bounds)
			first = false
		var expected: AABB = placements[0] * mesh.get_aabb()
		for t: Transform3D in placements:
			expected = expected.merge(t * mesh.get_aabb())
		expect(count == 36 and group.get_child_count() == 4, "Instance count/chunks")
		expect(actual.is_equal_approx(expected), "Instance world bounds")
		group.free()
	var invalid: Array[Transform3D] = [Transform3D(Basis.from_scale(Vector3(-1, 1, 1)), Vector3.ZERO)]
	expect(Instances.build(mesh, invalid, null) == null, "Reject reflected transform")
	var g := Governor.new()
	for i: int in range(10):
		g.update(50, 0.1)
	expect(g.level == 0, "Ignore short spike")
	for i: int in range(20):
		g.update(50, 0.1)
	expect(g.level == 1, "Sustained slow downgrade")
	for i: int in range(10):
		g.update(50, 0.1)
	expect(g.level == 1, "Cooldown")
	for i: int in range(120):
		g.update(100, 0.1, false)
	expect(g.level == 1, "Ignore loading")
	for i: int in range(160):
		g.update(12, 0.1)
	expect(g.level == 0, "Sustained recovery")
	g.reset(2)
	expect(g.level == 2 and g.smoothed_ms == 0.0, "Quality reset")
	if not failed:
		print("DEVTOOLS_INSTANCES_OK")
	quit(1 if failed else 0)
