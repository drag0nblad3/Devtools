extends RefCounted
## Directed gameplay support model. No real-world engineering use.
## Edges point from a supported component toward its foundation.
static func solve(masses: PackedFloat64Array, anchors: PackedByteArray, sources: PackedInt32Array, destinations: PackedInt32Array, capacities: PackedFloat64Array, shares: PackedFloat64Array, removed: PackedInt32Array = PackedInt32Array(), max_rounds: int = 100) -> Dictionary:
	var n: int = masses.size()
	var m: int = sources.size()
	if n < 1 or n > 20000 or anchors.size() != n or m > 200000 or destinations.size() != m or capacities.size() != m or shares.size() != m or max_rounds < 1 or max_rounds > 1000:
		return {"status": "invalid"}
	var out: Array[Array] = []
	var degree := PackedInt32Array()
	degree.resize(n)
	degree.fill(0)
	for i: int in n:
		if not is_finite(masses[i]) or masses[i] < 0.0 or anchors[i] > 1:
			return {"status": "invalid"}
		out.append([])
	for e: int in m:
		var a: int = sources[e]
		var b: int = destinations[e]
		if a < 0 or a >= n or b < 0 or b >= n or a == b or anchors[a] != 0 or not is_finite(capacities[e]) or capacities[e] <= 0.0 or not is_finite(shares[e]) or shares[e] <= 0.0:
			return {"status": "invalid"}
		out[a].append(e)
		degree[b] += 1
	var order := PackedInt32Array()
	for i: int in n:
		if degree[i] == 0:
			order.append(i)
	var cursor: int = 0
	while cursor < order.size():
		var a: int = order[cursor]
		cursor += 1
		for e: int in out[a]:
			var b: int = destinations[e]
			degree[b] -= 1
			if degree[b] == 0:
				order.append(b)
	if order.size() != n:
		return {"status": "invalid"}
	var destroyed := PackedByteArray()
	destroyed.resize(n)
	destroyed.fill(0)
	var broken := PackedByteArray()
	broken.resize(m)
	broken.fill(0)
	for i: int in removed:
		if i < 0 or i >= n:
			return {"status": "invalid"}
		destroyed[i] = 1
	var rounds: Array[Dictionary] = []
	var live := PackedByteArray()
	live.resize(n)
	var loads := PackedFloat64Array()
	loads.resize(n)
	var forces := PackedFloat64Array()
	forces.resize(m)
	for _round: int in max_rounds:
		live.fill(0)
		loads.fill(0.0)
		forces.fill(0.0)
		for i: int in range(n - 1, -1, -1):
			var a: int = order[i]
			if destroyed[a] != 0:
				continue
			if anchors[a] != 0:
				live[a] = 1
			else:
				for e: int in out[a]:
					if broken[e] == 0 and live[destinations[e]] != 0:
						live[a] = 1
						break
			if live[a] != 0:
				loads[a] = masses[a]
		var falling := PackedInt32Array()
		var failed := PackedInt32Array()
		for a: int in order:
			if destroyed[a] == 0 and live[a] == 0:
				falling.append(a)
			if live[a] == 0 or anchors[a] != 0:
				continue
			var total: float = 0.0
			for e: int in out[a]:
				if broken[e] == 0 and live[destinations[e]] != 0:
					total += shares[e]
			if not is_finite(total) or total <= 0.0:
				return {"status": "invalid"}
			for e: int in out[a]:
				var b: int = destinations[e]
				if broken[e] != 0 or live[b] == 0:
					continue
				var force: float = loads[a] * (shares[e] / total)
				forces[e] = force
				loads[b] += force
				if not is_finite(loads[b]):
					return {"status": "invalid"}
				if force > capacities[e] + 1.0e-9:
					failed.append(e)
		if falling.is_empty() and failed.is_empty():
			return {"status": "stable", "destroyed": destroyed, "broken": broken, "supported": live, "loads": loads, "forces": forces, "rounds": rounds}
		for a: int in falling:
			destroyed[a] = 1
		for e: int in failed:
			broken[e] = 1
		rounds.append({"falling": falling, "failed": failed})
	return {"status": "budget", "destroyed": destroyed, "broken": broken, "rounds": rounds}
