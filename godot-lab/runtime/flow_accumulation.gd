extends RefCounted
## Independent single-receiver DAG accumulation using packed numeric arrays.
## No engine scene, terrain, routing or randomness dependencies.
static func solve(receiver: PackedInt32Array, inputs: PackedFloat64Array = PackedFloat64Array(), retention: PackedFloat64Array = PackedFloat64Array(), max_nodes: int = 1000000) -> Dictionary:
	var n: int = receiver.size()
	if n < 1 or n > 1000000 or max_nodes < 1 or max_nodes > 1000000 or (not inputs.is_empty() and inputs.size() != n) or (not retention.is_empty() and retention.size() != n):
		return {"status":"invalid"}
	for i: int in range(n):
		if receiver[i] < -1 or receiver[i] >= n or receiver[i] == i or (not inputs.is_empty() and (not is_finite(inputs[i]) or inputs[i] < 0.0 or inputs[i] > 1.0e9)) or (not retention.is_empty() and (not is_finite(retention[i]) or retention[i] < 0.0 or retention[i] > 1.0)):
			return {"status":"invalid"}
	if n > max_nodes:
		return {"status":"budget","visited":0}
	var indegree := PackedInt32Array()
	indegree.resize(n)
	var gross := PackedFloat64Array()
	gross.resize(n)
	var held := PackedFloat64Array()
	held.resize(n)
	var queue := PackedInt32Array()
	queue.resize(n)
	var tail: int = 0
	var total_input: float = 0.0
	for j: int in receiver:
		if j >= 0: indegree[j] += 1
	for i: int in range(n):
		gross[i] = 1.0 if inputs.is_empty() else inputs[i]
		total_input += gross[i]
		if indegree[i] == 0:
			queue[tail] = i
			tail += 1
	var cursor: int = 0
	while cursor < tail:
		var i: int = queue[cursor]
		cursor += 1
		var j: int = receiver[i]
		held[i] = gross[i] if j < 0 else gross[i]*(0.0 if retention.is_empty() else retention[i])
		if j >= 0:
			gross[j] += gross[i]-held[i]
			indegree[j] -= 1
			if indegree[j] == 0:
				queue[tail] = j
				tail += 1
	if tail != n:
		return {"status":"cycle","visited":tail,"unresolved":n-tail}
	var outlets: Array[Dictionary] = []
	var total_held: float = 0.0
	for i: int in range(n):
		total_held += held[i]
		if receiver[i] < 0: outlets.append({"node":i,"flow":gross[i]})
	return {"status":"complete","visited":n,"gross":gross,"held":held,"outlets":outlets,"total_input":total_input,"total_held":total_held,"residual":total_input-total_held}
