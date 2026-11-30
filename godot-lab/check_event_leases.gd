extends SceneTree
const Agenda = preload("res://runtime/event_agenda.gd")
const Leases = preload("res://runtime/resource_leases.gd")

func _initialize() -> void:
	var agenda := Agenda.new(3)
	var payload: Dictionary = {"value":1}
	var a: int = agenda.add("a",4,payload)
	var b: int = agenda.add("b",4,{},5)
	var c: int = agenda.add("c",8)
	payload["value"] = 2
	if a < 0 or b < 0 or c < 0 or agenda.add("overflow",9) != -1 or not agenda.reschedule(c,5):
		quit(1)
		return
	var r: Dictionary = agenda.drain(4,1)
	if r["status"] != "pending" or r["events"][0]["id"] != b:
		quit(1)
		return
	r = agenda.drain(4,1)
	if r["events"][0]["payload"]["value"] != 1 or not agenda.cancel(c) or agenda.count() != 0 or agenda.drain(3)["status"] != "invalid":
		quit(1)
		return
	var leases := Leases.new(3)
	var ids: Array[String] = ["door","station"]
	var q: Dictionary = leases.claim("a",ids,2)
	if q["status"] != "granted":
		quit(1)
		return
	var token: int = q["lease"]["token"]
	ids.clear()
	var conflicting: Array[String] = ["door","tool"]
	var tool: Array[String] = ["tool"]
	var extra: Array[String] = ["extra"]
	if leases.claim("b",conflicting,2)["status"] != "conflict" or leases.inspect("tool")["status"] != "free" or leases.release("b",token)["status"] != "not_owned" or leases.claim("b",tool,2)["status"] != "granted" or leases.claim("c",extra,2)["status"] != "granted":
		quit(1)
		return
	if leases.advance(1)["status"] != "complete" or leases.renew("a",token,4)["lease"]["expires"] != 5:
		quit(1)
		return
	if leases.advance(2,1)["status"] != "pending" or leases.inspect("door")["status"] != "expiry_pending" or leases.advance(2,1)["status"] != "complete" or leases.count() != 1:
		quit(1)
		return
	if leases.advance(5)["expired"][0]["token"] != token or leases.inspect("door")["status"] != "free" or leases.release("a",token)["status"] != "not_owned":
		quit(1)
		return
	print("DEVTOOLS_EVENT_LEASES_OK")
	quit(0)
