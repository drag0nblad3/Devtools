extends SceneTree
const Snapshots = preload("res://runtime/position_snapshots.gd")

func _initialize() -> void:
	var bridge := Snapshots.new(4)
	var ids := PackedInt64Array([1,2,3])
	var positions := PackedVector3Array([Vector3.ZERO,Vector3(4,0,0),Vector3(9,0,0)])
	if not bridge.publish(1,ids,positions):
		quit(1)
		return
	positions.fill(Vector3.ONE)
	if bridge.sample(2,0.0) != Vector3(4,0,0) or not bridge.publish(2,PackedInt64Array([2,1,4]),PackedVector3Array([Vector3(8,0,0),Vector3(2,0,0),Vector3(7,0,0)])):
		quit(1)
		return
	if bridge.sample(2,0.5) != Vector3(6,0,0) or bridge.sample(1,0.5) != Vector3(1,0,0) or bridge.sample(3,0.5) != null or bridge.sample(4,0.0) != Vector3(7,0,0):
		push_error("snapshot interpolation identity failed")
		quit(1)
		return
	if bridge.publish(2,ids,positions) or bridge.publish(3,PackedInt64Array([1,1]),PackedVector3Array([Vector3.ZERO,Vector3.ONE])):
		quit(1)
		return
	var r: Dictionary = bridge.sample_batch(PackedInt64Array([4,3,2]),0.5)
	if r["ids"] != PackedInt64Array([4,2]) or r["positions"] != PackedVector3Array([Vector3(7,0,0),Vector3(6,0,0)]) or r["current_tick"] != 2:
		quit(1)
		return
	bridge.clear()
	if bridge.sample(1,0.0) != null or not bridge.publish(0,ids,positions):
		quit(1)
		return
	print("DEVTOOLS_POSITION_SNAPSHOTS_OK")
	quit(0)
