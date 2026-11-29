extends SceneTree
const Support = preload("res://runtime/support_cascade.gd")
const Assign = preload("res://runtime/group_assignment.gd")

func _initialize() -> void:
	var mass := PackedFloat64Array([8,1,1,0])
	var anchor := PackedByteArray([0,0,0,1])
	var a := PackedInt32Array([0,0,1,2])
	var b := PackedInt32Array([1,2,3,3])
	var cap := PackedFloat64Array([6,6,20,20])
	var share := PackedFloat64Array([1,1,1,1])
	var stable := Support.solve(mass,anchor,a,b,cap,share)
	var collapse := Support.solve(mass,anchor,a,b,cap,share,PackedInt32Array([1]))
	var bounded := Support.solve(mass,anchor,a,b,cap,share,PackedInt32Array([1]),1)
	if stable["status"] != "stable" or stable["loads"][3] != 10.0 or stable["forces"][0] != 4.0 or collapse["status"] != "stable" or collapse["destroyed"][0] != 1 or collapse["broken"][1] != 1 or collapse["loads"][3] != 1.0 or bounded["status"] != "budget":
		push_error("Native support cascade parity")
		quit(1)
		return
	var r := Assign.solve(2,2,PackedFloat64Array([9,8,8,0]),PackedByteArray([1,1,1,1]))
	if r["status"] != "complete" or r["total"] != 16.0 or r["assignments"] != PackedInt32Array([1,0]):
		push_error("Native coordinated assignment")
		quit(1)
		return
	var idle := Assign.solve(2,1,PackedFloat64Array([99,-1]),PackedByteArray([0,1]))
	if idle["assignments"] != PackedInt32Array([-1,-1]):
		push_error("Native forbidden/idle assignment")
		quit(1)
		return
	var rng := RandomNumberGenerator.new()
	rng.seed = 17
	for _trial: int in range(40):
		var values := PackedFloat64Array()
		var allowed := PackedByteArray()
		for i: int in 9:
			values.append(float(rng.randi_range(-3,10)))
			allowed.append(1 if rng.randf() > 0.2 else 0)
		var best: float = 0.0
		for x: int in range(-1,3):
			for y: int in range(-1,3):
				for z: int in range(-1,3):
					var picks: Array[int] = [x,y,z]
					var used: Dictionary = {}
					var total: float = 0.0
					var valid: bool = true
					for i: int in 3:
						var j: int = picks[i]
						if j < 0:
							continue
						if used.has(j) or allowed[i*3+j] == 0:
							valid = false
							break
						used[j] = true
						total += values[i*3+j]
					if valid:
						best = maxf(best,total)
		var result := Assign.solve(3,3,values,allowed)
		if result["status"] != "complete" or result["total"] != best:
			push_error("Native assignment exhaustive parity")
			quit(1)
			return
	print("DEVTOOLS_ADVANCED_SIM_OK")
	quit(0)
