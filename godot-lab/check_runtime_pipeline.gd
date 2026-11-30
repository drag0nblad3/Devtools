extends SceneTree
const Table = preload("res://runtime/entity_table.gd")
const Pool = preload("res://runtime/numeric_worker_pool.gd")
const Snapshots = preload("res://runtime/position_snapshots.gd")
const Clock = preload("res://runtime/agent_clock.gd")

const COUNT: int = 1000
const TICKS: int = 12
const GROUP: int = 250
const DT: float = 0.125
var _activations: int = 0

static func _integrate(input: PackedFloat64Array) -> PackedFloat64Array:
	var output := PackedFloat64Array()
	output.resize(input.size()/2)
	for i: int in range(output.size()):
		output[i] = input[2*i]+input[2*i+1]*DT
	return output

func _decision(_context: Dictionary) -> Dictionary:
	_activations += 1
	return {"delay":4}

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var table := Table.new()
	var fields: Array[String] = ["x","vx"]
	var all_ids := PackedInt64Array()
	var clock := Clock.new(COUNT)
	var snapshots := Snapshots.new(COUNT)
	if not table.configure(fields,COUNT):
		quit(1)
		return
	var initial := PackedVector3Array()
	for i: int in range(COUNT):
		var id: int = table.create({"x":float(i)*0.5,"vx":float(i%7-3)})
		if id != i+1 or not clock.add(str(id),i%4,4,_decision):
			quit(1)
			return
		all_ids.append(id)
		initial.append(Vector3(float(i)*0.5,0,0))
	if not snapshots.publish(0,all_ids,initial):
		quit(1)
		return
	var pool := Pool.new()
	if not pool.start(_integrate,3,8):
		quit(1)
		return
	var failure: String = ""
	var jobs_done: int = 0
	for tick: int in range(1,TICKS+1):
		var due: Dictionary = clock.run(tick-1,250)
		if due["records"].size() != 250 or due["due_remaining"]:
			failure = "cadence failure"
			break
		var revision: int = table.revision
		if not pool.set_revision(revision):
			failure = "revision failure"
			break
		var submitted: Dictionary = {}
		var inputs: Array[PackedFloat64Array] = []
		for base: int in range(0,COUNT,GROUP):
			var input := PackedFloat64Array()
			input.resize(GROUP*2)
			for j: int in range(GROUP):
				var id: int = all_ids[base+j]
				input[j*2] = table.value(id,"x")
				input[j*2+1] = table.value(id,"vx")
			inputs.append(input)
		var ids: PackedInt64Array = pool.submit_batch(inputs,revision)
		if ids.size() != inputs.size():
			failure = "atomic submission failure"
			break
		for i: int in range(ids.size()):
			submitted[ids[i]] = i*GROUP
		var next := PackedFloat64Array()
		next.resize(COUNT)
		var deadline: int = Time.get_ticks_msec()+10000
		var received: Dictionary = {}
		while received.size() < submitted.size() and Time.get_ticks_msec() < deadline and failure.is_empty():
			for result: Dictionary in pool.drain(2):
				var job: int = result["id"]
				if not submitted.has(job) or received.has(job) or result["status"] != "complete" or result["revision"] != revision or result["output"].size() != GROUP:
					failure = "bad result"
					break
				var values: PackedFloat64Array = result["output"]
				var base: int = submitted[job]
				for j: int in range(GROUP):
					next[base+j] = values[j]
				received[job] = true
				jobs_done += 1
			if received.size() < submitted.size():
				await create_timer(0.001).timeout
		if received.size() != submitted.size() or not failure.is_empty():
			failure = "incomplete worker barrier: "+failure
			break
		# Publish in stable entity order, independent of actual thread completion order.
		var patches: Array[Dictionary] = []
		var positions := PackedVector3Array()
		for i: int in range(COUNT):
			var expected: float = float(i)*0.5+float(i%7-3)*DT*float(tick)
			if next[i] != expected:
				failure = "serial oracle mismatch"
				break
			patches.append({"x":next[i]})
			positions.append(Vector3(next[i],0,0))
		if not failure.is_empty():
			break
		if not table.write_batch(all_ids,patches,revision) or not snapshots.publish(tick,all_ids,positions):
			failure = "atomic publication failed"
			break
		var middle: Variant = snapshots.sample(1,0.5)
		var expected_mid: float = -3.0*DT*(float(tick)-0.5)
		if middle == null or absf(middle.x-expected_mid) > 0.000001:
			failure = "presentation interpolation mismatch"
			break
	pool.shutdown()
	if not failure.is_empty() or jobs_done != TICKS*4 or _activations != TICKS*250:
		push_error("Pipeline failure: "+failure)
		quit(1)
		return
	print("DEVTOOLS_RUNTIME_PIPELINE_OK agents=",COUNT," ticks=",TICKS," jobs=",jobs_done," activations=",_activations)
	quit(0)
