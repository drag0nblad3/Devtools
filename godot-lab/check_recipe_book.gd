extends SceneTree
const Ledger = preload("res://runtime/resource_ledger.gd")
const Recipes = preload("res://runtime/recipe_book.gd")
func _initialize() -> void:
	var l := Ledger.new()
	l.define("a","raw",4)
	l.define("a","tool",1)
	l.define("a","output",0,1)
	var b := Recipes.new()
	var definitions: Array[Dictionary] = [{"id":"make","inputs":[{"resource":"raw","quantity":1},{"resource":"raw","quantity":1},{"resource":"tool","quantity":1}],"outputs":[{"resource":"tool","quantity":1},{"resource":"output","quantity":1}]}]
	if not b.configure(definitions):
		quit(1)
		return
	var p: Dictionary = b.plan(l,"a","make")
	var before: Dictionary = l.checkpoint()
	if p["status"] != "ready" or b.execute(l,"a","make",2)["status"] != "insufficient" or l.checkpoint() != before or b.execute(l,"a","make",1,p["revision"])["status"] != "committed":
		quit(1)
		return
	var after: Dictionary = l.checkpoint()
	if l.account("a","raw")["balance"] != 2 or l.account("a","tool")["balance"] != 1 or b.execute(l,"a","make",1,p["revision"])["status"] != "stale" or b.execute(l,"a","make")["status"] != "capacity" or l.checkpoint() != after:
		quit(1)
		return
	print("DEVTOOLS_RECIPE_BOOK_OK")
	quit(0)
