extends SceneTree
## Synthetic numeric workload. Measure actual submission/drain/barrier overhead.
const Pool = preload("res://runtime/numeric_worker_pool.gd")
const REPEATS: int = 3
const JOBS: int = 8

static func _kernel(input: PackedFloat64Array) -> PackedFloat64Array:
	var output := PackedFloat64Array()
	output.resize(input.size())
	for i: int in range(input.size()):
		var value: float = input[i]
		for _j: int in range(32):
			value = value*0.9375+0.125
		output[i] = value
	return output

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var rows: Array[Dictionary] = []
	for size: int in [256,4096,16384]:
		var chunks: Array[PackedFloat64Array] = []
		var expected: Array[PackedFloat64Array] = []
		for job: int in range(JOBS):
			var input := PackedFloat64Array()
			input.resize(size)
			for i: int in range(size):
				input[i] = float((i+job)%17)*0.25
			chunks.append(input)
			expected.append(_kernel(input))
		var serial: Array[int] = []
		for repeat: int in range(REPEATS+1):
			var started: int = Time.get_ticks_usec()
			var outputs: Array[PackedFloat64Array] = []
			for input: PackedFloat64Array in chunks:
				outputs.append(_kernel(input))
			var elapsed: int = Time.get_ticks_usec()-started
			if outputs != expected:
				quit(1)
				return
			if repeat > 0:
				serial.append(elapsed)
		for workers: int in [1,2,4]:
			var pool := Pool.new()
			if not pool.start(_kernel,workers,JOBS):
				quit(1)
				return
			var samples: Array[int] = []
			var failure: bool = false
			for repeat: int in range(REPEATS+1):
				var submitted: Dictionary = {}
				var received: Dictionary = {}
				var began: int = Time.get_ticks_usec()
				for i: int in range(JOBS):
					var id: int = pool.submit(chunks[i],0)
					if id < 0:
						failure = true
						break
					submitted[id] = i
				var deadline: int = Time.get_ticks_usec()+10000000
				while received.size() < JOBS and not failure and Time.get_ticks_usec() < deadline:
					for result: Dictionary in pool.drain():
						var id: int = result["id"]
						if not submitted.has(id) or received.has(id) or result["status"] != "complete" or result["revision"] != 0:
							failure = true
							break
						received[id] = result["output"]
					if received.size() < JOBS and not failure:
						OS.delay_usec(100)
				var elapsed: int = Time.get_ticks_usec()-began
				if received.size() != JOBS or failure:
					failure = true
					break
				for id: int in received:
					if received[id] != expected[submitted[id]]:
						failure = true
						break
				if failure:
					break
				if repeat > 0:
					samples.append(elapsed)
			pool.shutdown()
			if failure:
				push_error("worker benchmark mismatch or timeout")
				quit(1)
				return
			var sorted: Array[int] = samples.duplicate()
			var serial_sorted: Array[int] = serial.duplicate()
			sorted.sort()
			serial_sorted.sort()
			var row: Dictionary = {"values":size*JOBS,"jobs":JOBS,"workers":workers,"serial_usec":serial,"worker_usec":samples,"serial_median_usec":serial_sorted[1],"worker_median_usec":sorted[1]}
			rows.append(row)
			print("DEVTOOLS_WORKER_BENCH_ROW ",JSON.stringify(row))
	print("DEVTOOLS_WORKER_BENCH_OK cases=",rows.size())
	quit(0)
