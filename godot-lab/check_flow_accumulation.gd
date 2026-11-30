extends SceneTree
const Flow = preload("res://runtime/flow_accumulation.gd")

func _initialize() -> void:
	var r: Dictionary = Flow.solve(PackedInt32Array([2,2,3,-1,-1]),PackedFloat64Array([4,2,1,0,5]),PackedFloat64Array([0.25,0,0.5,0,0]))
	if r["status"] != "complete" or r["gross"] != PackedFloat64Array([4,2,6,3,5]) or r["held"] != PackedFloat64Array([1,0,3,3,5]) or r["residual"] != 0.0 or Flow.solve(PackedInt32Array([1,0,-1]))["status"] != "cycle" or Flow.solve(PackedInt32Array([-1,-1]),PackedFloat64Array(),PackedFloat64Array(),1)["status"] != "budget":
		quit(1)
		return
	# A large converging acyclic graph; all original unit inputs must
	# reach one outlet. Independent path-count oracle for the binary tree.
	var n: int = 65535
	var receiver := PackedInt32Array()
	receiver.resize(n)
	receiver[0] = -1
	for i: int in range(1,n): receiver[i] = (i-1)>>1
	var large: Dictionary = Flow.solve(receiver)
	if large["status"] != "complete" or large["gross"][0] != n or large["gross"][1] != 32767.0 or large["gross"][n-1] != 1.0 or large["total_held"] != n or large["residual"] != 0.0:
		quit(1)
		return
	print("DEVTOOLS_FLOW_ACCUMULATION_OK nodes=",n," retained=",large["total_held"])
	quit(0)
