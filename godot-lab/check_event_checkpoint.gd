extends SceneTree
const AgendaModel = preload("res://runtime/event_agenda.gd")
const LeaseModel = preload("res://runtime/resource_leases.gd")

func _initialize() -> void:
	var a := AgendaModel.new(5)
	var b := AgendaModel.new()
	var first: int = a.add("a",2,{"x":1})
	var second: int = a.add("b",2,{},1)
	var third: int = a.add("c",3)
	a.add("cancel",8)
	a.cancel(4)
	if a.drain(4,1)["events"][0]["id"] != second:
		quit(1)
		return
	var saved: Dictionary = a.checkpoint()
	if not b.restore_checkpoint(bytes_to_var(var_to_bytes(saved))) or b.checkpoint() != saved or a.drain(4,2) != b.drain(4,2) or a.add("new",5) != 5 or b.add("new",5) != 5 or a.checkpoint() != b.checkpoint():
		push_error("event restoration parity")
		quit(1)
		return
	if first != 1 or third != 3:
		quit(1)
		return
	var bad: Dictionary = b.checkpoint()
	bad["events"][0]["id"] = 999
	if b.restore_checkpoint(bad) or b.checkpoint() != a.checkpoint():
		quit(1)
		return
	var x := LeaseModel.new(4)
	var y := LeaseModel.new()
	var one: Array[String] = ["a","b"]
	var two: Array[String] = ["c"]
	var three: Array[String] = ["d"]
	var q: Dictionary = x.claim("worker",one,2)
	var token: int = q["lease"]["token"]
	x.claim("other",two,2)
	x.claim("third",three,2)
	x.advance(1)
	x.renew("worker",token,4)
	x.advance(2,1)
	var state: Dictionary = x.checkpoint()
	if not y.restore_checkpoint(bytes_to_var(var_to_bytes(state))) or y.checkpoint() != state or y.inspect("a")["status"] != "expiry_pending":
		quit(1)
		return
	if x.advance(2,1) != y.advance(2,1) or y.inspect("a")["lease"]["token"] != token or x.advance(5) != y.advance(5) or x.checkpoint() != y.checkpoint():
		quit(1)
		return
	if x.claim("worker",one,2) != y.claim("worker",one,2):
		quit(1)
		return
	bad = y.checkpoint()
	bad["leases"][0]["expires"] += 1
	if y.restore_checkpoint(bad) or y.checkpoint() != x.checkpoint():
		quit(1)
		return
	print("DEVTOOLS_EVENT_CHECKPOINT_OK")
	quit(0)
