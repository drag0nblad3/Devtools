extends RefCounted
## Authoritative bounded integer accounts. Main-thread, validate before publish.
const LIMIT: int = 9007199254740991
var _accounts: Dictionary = {}
var _capacity: int
var revision: int = 0

func _init(capacity: int = 100000) -> void:
	_capacity = clampi(capacity,1,1000000)

func _label(v: Variant) -> bool:
	return v is String and not v.is_empty() and v.length() <= 160

func _key(owner: String, resource: String) -> String:
	return JSON.stringify([owner,resource])

func _amount(v: Variant) -> bool:
	return v is int and v >= 0 and v <= LIMIT

func define(owner: String, resource: String, balance: int = 0, limit: int = LIMIT) -> bool:
	if not _label(owner) or not _label(resource) or not _amount(balance) or not _amount(limit) or balance > limit or _accounts.size() >= _capacity or revision >= LIMIT:
		return false
	var key: String = _key(owner,resource)
	if _accounts.has(key):
		return false
	_accounts[key] = {"owner":owner,"resource":resource,"balance":balance,"limit":limit}
	revision += 1
	return true

func account(owner: String, resource: String) -> Dictionary:
	return _accounts.get(_key(owner,resource),{}).duplicate()

func transact(legs: Array[Dictionary], expected_revision: int = -1, allow_external: bool = false) -> Dictionary:
	if expected_revision != -1 and expected_revision != revision:
		return {"status":"stale","revision":revision}
	if legs.is_empty() or legs.size() > 10000:
		return {"status":"invalid","revision":revision}
	var changes: Dictionary = {}
	var totals: Dictionary = {}
	for leg: Dictionary in legs:
		var owner: Variant = leg.get("owner")
		var resource: Variant = leg.get("resource")
		var delta: Variant = leg.get("delta")
		if not _label(owner) or not _label(resource) or not delta is int or delta == 0 or delta < -LIMIT or delta > LIMIT:
			return {"status":"invalid","revision":revision}
		var k: String = _key(owner,resource)
		if not _accounts.has(k):
			return {"status":"unknown_account","revision":revision}
		# Each accumulator is bounded by LIMIT, so the addition cannot overflow int64.
		var amount: int = int(changes.get(k,0))+int(delta)
		var total: int = int(totals.get(resource,0))+int(delta)
		if amount < -LIMIT or amount > LIMIT or total < -LIMIT or total > LIMIT:
			return {"status":"overflow","revision":revision}
		changes[k] = amount
		totals[resource] = total
	if not allow_external:
		for amount: int in totals.values():
			if amount != 0:
				return {"status":"unbalanced","revision":revision}
	var updated: Dictionary = {}
	for k: String in changes:
		var a: Dictionary = _accounts[k]
		var balance: int = int(a["balance"])+int(changes[k])
		if balance < 0:
			return {"status":"insufficient","revision":revision}
		if balance > a["limit"]:
			return {"status":"capacity","revision":revision}
		if balance != a["balance"]:
			updated[k] = balance
	if not updated.is_empty():
		if revision >= LIMIT:
			return {"status":"overflow","revision":revision}
		for k: String in updated:
			_accounts[k]["balance"] = updated[k]
		revision += 1
	return {"status":"committed","revision":revision,"changed":updated.size()}

func transfer(from: String, to: String, resource: String, quantity: int, expected_revision: int = -1) -> Dictionary:
	if quantity < 1 or quantity > LIMIT or from == to:
		return {"status":"invalid","revision":revision}
	var legs: Array[Dictionary] = [{"owner":from,"resource":resource,"delta":-quantity},{"owner":to,"resource":resource,"delta":quantity}]
	return transact(legs,expected_revision)

func snapshot() -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	for a: Dictionary in _accounts.values():
		result.append(a.duplicate())
	return result

func checkpoint() -> Dictionary:
	return {"version":1,"capacity":_capacity,"revision":revision,"accounts":snapshot()}

func restore_checkpoint(data: Dictionary) -> bool:
	var cap: Variant = data.get("capacity")
	var rev: Variant = data.get("revision")
	var rows: Variant = data.get("accounts")
	if data.get("version") != 1 or not cap is int or cap < 1 or cap > 1000000 or not _amount(rev) or not rows is Array or rows.size() > cap or rev < rows.size():
		return false
	var next: Dictionary = {}
	for a: Variant in rows:
		if not a is Dictionary or not _label(a.get("owner")) or not _label(a.get("resource")) or not _amount(a.get("balance")) or not _amount(a.get("limit")) or a["balance"] > a["limit"]:
			return false
		var k: String = _key(a["owner"],a["resource"])
		if next.has(k):
			return false
		next[k] = {"owner":a["owner"],"resource":a["resource"],"balance":a["balance"],"limit":a["limit"]}
	_accounts = next
	_capacity = cap
	revision = rev
	return true
