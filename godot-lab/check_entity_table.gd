extends SceneTree
const Table = preload("res://runtime/entity_table.gd")

func _initialize() -> void:
	var t := Table.new()
	var names: Array[String] = ["x","energy","active"]
	if not t.configure(names,10000):
		quit(1)
		return
	for i: int in range(10000):
		var v: Dictionary = {"x":float(i),"energy":1.0}
		if i%3 == 0:
			v["active"] = 0.0
		if t.create(v) != i+1:
			quit(1)
			return
	var required: Array[String] = ["active"]
	var excluded: Array[String] = []
	var cursor: int = 0
	var matched: int = 0
	var rev: int = t.revision
	while cursor < t.count():
		var r: Dictionary = t.query(required,excluded,cursor,137,rev)
		if r["scanned"] > 137 or r["cursor"] <= cursor:
			quit(1)
			return
		matched += r["ids"].size()
		cursor = r["cursor"]
	var patch: Array[Dictionary] = [{"energy":0.5},{"energy":0.7}]
	var bad: Array[Dictionary] = [{"energy":0.2},{"unknown":1.0}]
	if matched != 3334 or t.value(1,"active") != 0.0 or t.value(2,"active") != null or t.write_batch(PackedInt64Array([1,2]),bad,rev) or t.value(1,"energy") != 1.0 or not t.write_batch(PackedInt64Array([1,2]),patch,rev):
		push_error("entity component validation failed")
		quit(1)
		return
	if t.query(required,excluded,0,10,rev)["status"] != "stale" or not t.remove(2) or t.value(10000,"x") != 9999.0 or t.create({"x":42.0}) != 10001 or t.value(2,"x") != null or not t.unset(1,"active"):
		push_error("entity identity regression")
		quit(1)
		return
	print("DEVTOOLS_ENTITY_TABLE_OK entities=",t.count()," matched=",matched)
	quit(0)
