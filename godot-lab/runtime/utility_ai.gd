extends RefCounted
## Scores normalized features; illegal actions are always excluded.
## Explicit RNG is required when a stochastic choice can occur.

static func choose(actions: Array[Dictionary], weights: Dictionary, temperature: float = 0.0, top_k: int = 3, max_regret: float = INF, rng: RandomNumberGenerator = null) -> Dictionary:
	if actions.size() > 10000 or weights.is_empty() or not is_finite(temperature) or temperature < 0.0 or top_k < 1 or is_nan(max_regret) or max_regret < 0.0:
		return {"status": "invalid"}
	var keys: Array = weights.keys()
	for k: Variant in keys:
		if not k is String or not (weights[k] is int or weights[k] is float) or not is_finite(float(weights[k])) or absf(float(weights[k])) > 1.0e6:
			return {"status": "invalid"}
	keys.sort()
	var ranked: Array[Dictionary] = []
	var seen: Dictionary = {}
	for a: Dictionary in actions:
		var id: Variant = a.get("id")
		if not id is String or id.is_empty() or seen.has(id) or not a.get("legal") is bool:
			return {"status": "invalid"}
		seen[id] = true
		if not a["legal"]:
			continue
		var features: Variant = a.get("features")
		if not features is Dictionary:
			return {"status": "invalid"}
		var score: float = 0.0
		var contributions: Dictionary = {}
		for k: String in keys:
			var value: Variant = features.get(k)
			if not (value is int or value is float) or not is_finite(float(value)) or float(value) < 0.0 or float(value) > 1.0:
				return {"status": "invalid"}
			contributions[k] = float(value) * float(weights[k])
			score += float(contributions[k])
		ranked.append({"id": id, "score": score, "contributions": contributions})
	ranked.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a["score"] > b["score"] or (a["score"] == b["score"] and a["id"] < b["id"]))
	if ranked.is_empty():
		return {"status": "no_legal_action", "selected": null, "ranked": ranked}
	var best: Dictionary = ranked[0]
	var pool: Array[Dictionary] = []
	for i: int in mini(top_k, ranked.size()):
		if float(best["score"]) - float(ranked[i]["score"]) <= max_regret:
			pool.append(ranked[i])
	var selected: Dictionary = best
	if temperature > 0.0 and pool.size() > 1:
		if rng == null:
			return {"status": "invalid"}
		var probabilities := PackedFloat64Array()
		var total: float = 0.0
		for a: Dictionary in pool:
			var chance: float = exp((float(a["score"]) - float(best["score"])) / temperature)
			probabilities.append(chance)
			total += chance
		var draw: float = rng.randf() * total
		for i: int in pool.size():
			selected = pool[i]
			draw -= probabilities[i]
			if draw < 0.0:
				break
	return {"status": "selected", "selected": selected, "regret": float(best["score"]) - float(selected["score"]), "ranked": ranked}
