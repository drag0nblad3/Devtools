extends SceneTree
const Spatial = preload("res://runtime/spatial_points.gd")
const Steering = preload("res://runtime/local_steering.gd")
const Detail = preload("res://runtime/simulation_detail.gd")
const Instances = preload("res://runtime/static_instances.gd")
const Snapshots = preload("res://runtime/position_snapshots.gd")

func _initialize() -> void:
	var index := Spatial.new(4.0)
	index.put("a",Vector3.ZERO)
	index.put("b",Vector3.RIGHT)
	var q: Dictionary = index.radius(Vector3.ZERO,2.0)
	if q["status"] != "complete" or q["hits"].size() != 2:
		quit(1)
		return
	var neighbors: Array[Dictionary] = [{"id":"b","position":Vector2.RIGHT,"velocity":Vector2.ZERO,"radius":0.3}]
	var motion: Dictionary = Steering.steer(Vector2.ZERO,Vector2.ZERO,0.3,Vector2.RIGHT,neighbors,2.0)
	if motion["status"] != "clear":
		quit(1)
		return
	var detail := Detail.new()
	var tiers: Array[Dictionary] = [{"id":"near","enter":2.0,"exit":3.0,"interval":1},{"id":"far","interval":4}]
	var observers := PackedVector3Array([Vector3.ZERO])
	if not detail.configure(tiers) or not detail.update("a",Vector3.ZERO,observers,0)["run"]:
		quit(1)
		return
	var bridge := Snapshots.new(2)
	var ids := PackedInt64Array([1,2])
	if not bridge.publish(0,ids,PackedVector3Array([Vector3.ZERO,Vector3.RIGHT])) or not bridge.publish(1,ids,PackedVector3Array([Vector3(0,0,2),Vector3.RIGHT])) or bridge.sample(1,0.5) != Vector3(0,0,1):
		quit(1)
		return
	# Static mesh grouping is deliberately separate from dynamic agents.
	var transforms: Array[Transform3D] = [Transform3D(Basis.IDENTITY,Vector3.ZERO),Transform3D(Basis.IDENTITY,Vector3(9,0,0))]
	var node: Node3D = Instances.build(BoxMesh.new(),transforms,StandardMaterial3D.new(),8.0)
	if node == null:
		quit(1)
		return
	var ok: bool = node.get_child_count() == 2
	node.free()
	if not ok:
		quit(1)
		return
	print("DEVTOOLS_CROWD_PROFILE_OK")
	quit(0)
