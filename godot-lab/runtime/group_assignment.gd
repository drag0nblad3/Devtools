extends RefCounted
## Hungarian assignment over a row-major matrix; one task per agent.
## A separate legal mask prevents forbidden choices. Every agent has an idle option.
static func solve(agent_count: int, task_count: int, scores: PackedFloat64Array, legal: PackedByteArray, idle_score: float = 0.0) -> Dictionary:
	var n: int = agent_count
	var m: int = task_count + n
	if n < 0 or n > 256 or task_count < 0 or task_count > 512 or scores.size() != n * task_count or legal.size() != scores.size() or not is_finite(idle_score) or absf(idle_score) > 1.0e9:
		return {"status": "invalid"}
	for i: int in scores.size():
		if not is_finite(scores[i]) or absf(scores[i]) > 1.0e9 or legal[i] > 1:
			return {"status": "invalid"}
	var u := PackedFloat64Array()
	u.resize(n + 1)
	u.fill(0)
	var v := PackedFloat64Array()
	v.resize(m + 1)
	v.fill(0)
	var p := PackedInt32Array()
	p.resize(m + 1)
	p.fill(0)
	var way := PackedInt32Array()
	way.resize(m + 1)
	var examined: int = 0
	for i: int in range(1, n + 1):
		p[0] = i
		var j0: int = 0
		var minimum := PackedFloat64Array()
		minimum.resize(m + 1)
		minimum.fill(INF)
		var used := PackedByteArray()
		used.resize(m + 1)
		used.fill(0)
		while true:
			used[j0] = 1
			var i0: int = p[j0]
			var delta: float = INF
			var j1: int = 0
			for j: int in range(1, m + 1):
				if used[j] != 0:
					continue
				examined += 1
				var cost: float = -idle_score
				if j <= task_count:
					var index: int = (i0 - 1) * task_count + j - 1
					cost = -scores[index] if legal[index] != 0 else 1.0e15
				var current: float = cost - u[i0] - v[j]
				if current < minimum[j]:
					minimum[j] = current
					way[j] = j0
				if minimum[j] < delta:
					delta = minimum[j]
					j1 = j
			for j: int in range(m + 1):
				if used[j] != 0:
					u[p[j]] += delta
					v[j] -= delta
				else:
					minimum[j] -= delta
			j0 = j1
			if p[j0] == 0:
				break
		while j0 != 0:
			var j1: int = way[j0]
			p[j0] = p[j1]
			j0 = j1
	var assignments := PackedInt32Array()
	assignments.resize(n)
	assignments.fill(-1)
	for j: int in range(1, task_count + 1):
		if p[j] != 0:
			assignments[p[j] - 1] = j - 1
	var total: float = 0.0
	for i: int in n:
		var task: int = assignments[i]
		if task == -1:
			total += idle_score
		else:
			var index: int = i * task_count + task
			if legal[index] == 0:
				return {"status": "invalid"}
			total += scores[index]
	return {"status": "complete", "assignments": assignments, "total": total, "examined": examined}
