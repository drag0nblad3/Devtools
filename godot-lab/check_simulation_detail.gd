extends SceneTree
const Detail = preload("res://runtime/simulation_detail.gd")

func _initialize() -> void:
	var s := Detail.new()
	var tiers: Array[Dictionary] = [{"id":"near","enter":10.0,"exit":14.0,"interval":1},{"id":"medium","enter":25.0,"exit":30.0,"interval":4},{"id":"far","interval":12}]
	var observers := PackedVector3Array([Vector3.ZERO])
	if not s.configure(tiers):
		quit(1)
		return
	var counts := PackedInt32Array()
	counts.resize(1200)
	var peak: int = 0
	for tick: int in range(12):
		var n: int = 0
		for i: int in range(counts.size()):
			var r: Dictionary = s.update(str(i),Vector3(100,0,0),observers,tick)
			if r["tier"] != "far":
				quit(1)
				return
			if r["run"]:
				counts[i] += 1
				n += 1
		peak = maxi(peak,n)
	for n: int in counts:
		if n != 1:
			quit(1)
			return
	var p: Dictionary = s.update("0",Vector3(24,0,0),observers,12)
	if p["tier"] != "medium" or not p["run"] or s.update("0",Vector3(27,0,0),observers,13)["tier"] != "medium" or s.update("0",Vector3(100,0,0),observers,14,true)["tier"] != "near" or s.update("0",Vector3(100,0,0),observers,14,true)["run"]:
		push_error("detail hysteresis or wake failure")
		quit(1)
		return
	print("DEVTOOLS_SIMULATION_DETAIL_OK optional_runs=1200 full_runs=14400 peak=",peak)
	quit(0)
