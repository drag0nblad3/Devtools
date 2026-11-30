extends RefCounted
## Persistent workers for trusted pure numeric kernels. Main-thread public API.
## No scene objects, Nodes, Resources, or mutable shared world data in job payloads.
var _threads: Array[Thread] = []
var _mutex := Mutex.new()
var _wake := Semaphore.new()
var _pending: Array[Dictionary] = []
var _completed: Array[Dictionary] = []
var _active: Dictionary = {}
var _cancelled: Dictionary = {}
var _revision: int = 0
var _serial: int = 0
var _capacity: int = 0
var _worker_count: int = 0
var _wake_pending: int = 0
var _wake_peak: int = 0
var _empty_wakes: int = 0
var _stopping: bool = false
var _kernel: Callable

func start(kernel: Callable, workers: int = 2, capacity: int = 16) -> bool:
	if not _threads.is_empty() or not kernel.is_valid() or workers < 1 or workers > 8 or capacity < workers or capacity > 256:
		return false
	_kernel = kernel
	_capacity = capacity
	_worker_count = workers
	_wake_pending = 0
	_wake_peak = 0
	_empty_wakes = 0
	_stopping = false
	for i: int in range(workers):
		var thread := Thread.new()
		if thread.start(_run) != OK:
			shutdown()
			return false
		_threads.append(thread)
	return true

func set_revision(value: int) -> bool:
	_mutex.lock()
	if value < _revision:
		_mutex.unlock()
		return false
	if value != _revision:
		_revision = value
		_pending.clear()
		_completed.clear()
	_mutex.unlock()
	return true

func submit(input: PackedFloat64Array, revision: int, priority: int = 0) -> int:
	if _threads.is_empty() or input.size() > 2000000 or priority < -1000000 or priority > 1000000:
		return -1
	_mutex.lock()
	if _stopping or revision != _revision or _pending.size()+_completed.size()+_active.size() >= _capacity or _serial >= 9223372036854775806:
		_mutex.unlock()
		return -1
	_serial += 1
	var id: int = _serial
	_pending.append({"id":id,"revision":revision,"priority":priority,"input":input.duplicate()})
	_signal_locked()
	_mutex.unlock()
	return id

## Submit an entire independent phase or none of it. Input snapshots are
## detached before acquiring the queue lock. Aggregate batch cap limits staging.
func submit_batch(inputs: Array[PackedFloat64Array], revision: int, priorities: PackedInt32Array = PackedInt32Array()) -> PackedInt64Array:
	var ids := PackedInt64Array()
	if _threads.is_empty() or inputs.is_empty() or inputs.size() > _capacity or (not priorities.is_empty() and priorities.size() != inputs.size()):
		return ids
	var total: int = 0
	for i: int in range(inputs.size()):
		total += inputs[i].size()
		if total > 2000000 or (not priorities.is_empty() and (priorities[i] < -1000000 or priorities[i] > 1000000)):
			return ids
	# Main-thread API; callers must not mutate inputs concurrently.
	var copies: Array[PackedFloat64Array] = []
	for input: PackedFloat64Array in inputs:
		copies.append(input.duplicate())
	_mutex.lock()
	var count: int = copies.size()
	if _stopping or revision != _revision or count > _capacity-_pending.size()-_completed.size()-_active.size() or _serial > 9223372036854775806-count:
		_mutex.unlock()
		return ids
	ids.resize(count)
	for i: int in range(count):
		_serial += 1
		ids[i] = _serial
		var priority: int = 0 if priorities.is_empty() else priorities[i]
		_pending.append({"id":_serial,"revision":revision,"priority":priority,"input":copies[i]})
	_signal_locked()
	_mutex.unlock()
	return ids

## At most one outstanding wake per available worker, even if pending jobs
## are repeatedly cancelled or discarded. Caller holds the mutex.
func _signal_locked() -> void:
	if _stopping:
		return
	var target: int = mini(_pending.size(),_worker_count-_active.size())
	while _wake_pending < target:
		_wake_pending += 1
		_wake_peak = maxi(_wake_peak,_wake_pending)
		_wake.post()

func cancel(id: int) -> bool:
	_mutex.lock()
	for i: int in range(_pending.size()):
		if _pending[i]["id"] == id:
			_pending.remove_at(i)
			_mutex.unlock()
			return true
	for i: int in range(_completed.size()):
		if _completed[i]["id"] == id:
			_completed.remove_at(i)
			_mutex.unlock()
			return true
	if _active.has(id):
		_cancelled[id] = true
		_mutex.unlock()
		return true
	_mutex.unlock()
	return false

func drain(max_results: int = 256) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	if max_results < 1:
		return out
	_mutex.lock()
	var n: int = mini(max_results,_completed.size())
	for i: int in range(n):
		out.append(_completed[i])
	if n == _completed.size():
		_completed.clear()
	elif n > 0:
		_completed = _completed.slice(n)
	_mutex.unlock()
	return out

func stats() -> Dictionary:
	_mutex.lock()
	var result: Dictionary = {"pending":_pending.size(),"active":_active.size(),"completed":_completed.size(),"revision":_revision,"wake_pending":_wake_pending,"wake_peak":_wake_peak,"empty_wakes":_empty_wakes}
	_mutex.unlock()
	return result

func _run() -> void:
	while true:
		_wake.wait()
		_mutex.lock()
		if _stopping:
			_mutex.unlock()
			return
		_wake_pending -= 1
		if _pending.is_empty():
			_empty_wakes += 1
			_mutex.unlock()
			continue
		var best: int = 0
		for i: int in range(1,_pending.size()):
			if _pending[i]["priority"] > _pending[best]["priority"]:
				best = i
		var job: Dictionary = _pending[best]
		_pending.remove_at(best)
		var id: int = job["id"]
		_active[id] = true
		_mutex.unlock()
		# The kernel must be a pure, thread-safe function with bounded runtime.
		var result: Variant = _kernel.call(job["input"])
		var valid: bool = result is PackedFloat64Array and result.size() <= 2000000
		if valid:
			for x: float in result:
				if not is_finite(x):
					valid = false
					break
		_mutex.lock()
		_active.erase(id)
		if not _stopping and not _cancelled.has(id) and job["revision"] == _revision:
			_completed.append({"id":id,"revision":job["revision"],"status":"complete" if valid else "failed","output":result if valid else PackedFloat64Array()})
		_cancelled.erase(id)
		_signal_locked()
		_mutex.unlock()

func shutdown() -> void:
	_mutex.lock()
	_stopping = true
	_pending.clear()
	_completed.clear()
	_mutex.unlock()
	for thread: Thread in _threads:
		_wake.post()
	for thread: Thread in _threads:
		thread.wait_to_finish()
	_threads.clear()
	_worker_count = 0
	_wake_pending = 0
	_wake = Semaphore.new()
	_kernel = Callable()
