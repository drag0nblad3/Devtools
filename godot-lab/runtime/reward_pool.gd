extends RefCounted
## Uses caller RNG (ActionSession receipt or trusted function), never global RNG.
var _entries: Array[Dictionary] = []

func configure(entries: Array[Dictionary]) -> bool:
	if entries.is_empty() or entries.size() > 10000:
		return false
	var seen: Dictionary = {}
	var next: Array[Dictionary] = []
	var total: int = 0
	for e: Dictionary in entries:
		var key: Variant = e.get("id")
		var weight: Variant = e.get("weight")
		var cost: Variant = e.get("cost",0)
		var limit: Variant = e.get("max_count",1)
		if not key is String or key.is_empty() or key.length() > 160 or seen.has(key) or not weight is int or weight < 1 or weight > 2147483647 or not cost is int or cost < 0 or not limit is int or limit < 1 or limit > 10000:
			return false
		total += weight
		if total > 2147483647:
			return false
		seen[key] = true
		next.append({"id":key,"weight":weight,"cost":cost,"limit":limit})
	_entries = next
	return true

func draw(random_int: Callable, count: int = 1, budget: int = 9223372036854775807, eligible: Variant = null) -> Dictionary:
	if not random_int.is_valid() or _entries.is_empty() or count < 0 or count > 10000 or budget < 0 or (eligible != null and (not eligible is Array or eligible.size() > 10000)):
		return {"status":"invalid"}
	var allowed: Dictionary = {}
	if eligible != null:
		for key: Variant in eligible:
			if not key is String:
				return {"status":"invalid"}
			allowed[key] = true
	var counts: Dictionary = {}
	var selected: Array[String] = []
	var remaining: int = budget
	for _i: int in range(count):
		var candidates: Array[Dictionary] = []
		var total: int = 0
		for e: Dictionary in _entries:
			if (eligible == null or allowed.has(e["id"])) and e["cost"] <= remaining and int(counts.get(e["id"],0)) < e["limit"]:
				candidates.append(e)
				total += e["weight"]
		if total == 0:
			break
		var roll: Variant = random_int.call(total)
		if not roll is int or roll < 0 or roll >= total:
			return {"status":"invalid_rng"}
		for e: Dictionary in candidates:
			if roll < e["weight"]:
				selected.append(e["id"])
				counts[e["id"]] = int(counts.get(e["id"],0))+1
				remaining -= e["cost"]
				break
			roll -= e["weight"]
	return {"status":"complete" if selected.size() == count else "exhausted","selected":selected,"spent":budget-remaining,"remaining":remaining}
