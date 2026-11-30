extends RefCounted
const Ledger = preload("res://runtime/resource_ledger.gd")
var _recipes: Dictionary = {}

static func _label(v: Variant) -> bool:
	return v is String and not v.is_empty() and v.length() <= 160

static func _terms(rows: Variant) -> Dictionary:
	if not rows is Array or rows.is_empty() or rows.size() > 1024:
		return {}
	var sums: Dictionary = {}
	for x: Variant in rows:
		if not x is Dictionary or not _label(x.get("resource")) or not x.get("quantity") is int or x["quantity"] < 1 or x["quantity"] > Ledger.LIMIT:
			return {}
		var resource: String = x["resource"]
		var n: int = int(sums.get(resource,0))+int(x["quantity"])
		if n > Ledger.LIMIT:
			return {}
		sums[resource] = n
	return sums

func configure(recipes: Array[Dictionary]) -> bool:
	if recipes.size() > 10000:
		return false
	var next: Dictionary = {}
	for r: Dictionary in recipes:
		if not _label(r.get("id")) or next.has(r["id"]):
			return false
		var inputs: Dictionary = _terms(r.get("inputs"))
		var outputs: Dictionary = _terms(r.get("outputs"))
		if inputs.is_empty() or outputs.is_empty():
			return false
		next[r["id"]] = {"inputs":inputs,"outputs":outputs}
	_recipes = next
	return true

func plan(ledger: RefCounted, owner: String, id: String, count: int = 1) -> Dictionary:
	var revision: int = ledger.revision
	if not _recipes.has(id) or not _label(owner) or count < 1 or count > Ledger.LIMIT:
		return {"status":"invalid","revision":revision}
	var r: Dictionary = _recipes[id]
	var changes: Dictionary = {}
	for side: String in ["inputs","outputs"]:
		for resource: String in r[side]:
			var quantity: int = r[side][resource]
			if count > Ledger.LIMIT/quantity:
				return {"status":"overflow","revision":revision,"resource":resource}
			var n: int = quantity*count
			var a: Dictionary = ledger.account(owner,resource)
			if a.is_empty():
				return {"status":"unknown_account","revision":revision,"resource":resource}
			if side == "inputs" and a["balance"] < n:
				return {"status":"insufficient","revision":revision,"resource":resource}
			changes[resource] = int(changes.get(resource,0))+(-n if side == "inputs" else n)
	var legs: Array[Dictionary] = []
	for resource: String in changes:
		var a: Dictionary = ledger.account(owner,resource)
		var delta: int = changes[resource]
		var next: int = a["balance"]+delta
		if next < 0 or next > a["limit"]:
			return {"status":"insufficient" if next < 0 else "capacity","revision":revision,"resource":resource}
		if delta != 0:
			legs.append({"owner":owner,"resource":resource,"delta":delta})
	return {"status":"ready","revision":revision,"owner":owner,"id":id,"count":count,"legs":legs}

func execute(ledger: RefCounted, owner: String, id: String, count: int = 1, expected_revision: int = -1) -> Dictionary:
	if expected_revision != -1 and expected_revision != ledger.revision:
		return {"status":"stale","revision":ledger.revision}
	var p: Dictionary = plan(ledger,owner,id,count)
	if p["status"] != "ready":
		return p
	if p["legs"].is_empty():
		return {"status":"committed","revision":ledger.revision,"changed":0}
	return ledger.transact(p["legs"],p["revision"],true)
