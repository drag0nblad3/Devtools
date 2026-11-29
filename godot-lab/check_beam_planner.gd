extends SceneTree
const Beam = preload("res://runtime/beam_planner.gd")

func choices(s: Dictionary) -> Array:
	if s["stage"] == 0:
		return ["quick", "prepare"]
	if s["stage"] == 1:
		return ["finish"]
	return []

func transition(s: Dictionary, id: String) -> Dictionary:
	s["stage"] += 1
	if id == "quick":
		s["value"] += 5
	elif id == "prepare":
		s["prepared"] = true
	else:
		s["value"] += 12 if s["prepared"] else 1
	return s

func evaluation(s: Dictionary) -> float:
	return float(s["value"])

func solve(q: RefCounted, work: int) -> Dictionary:
	while q.status == "pending":
		q.step(work)
	return q.result()

func _initialize() -> void:
	var initial := {"stage": 0, "value": 0, "prepared": false}
	var a := solve(Beam.new(initial, choices, transition, evaluation, 2, 2), 1)
	var b := solve(Beam.new(initial, choices, transition, evaluation, 2, 2), 64)
	var limited := solve(Beam.new(initial, choices, transition, evaluation, 2, 2, 3), 1)
	if a != b or a["actions"] != ["prepare","finish"] or a["score"] != 12.0 or a["evaluations"] != 5 or limited["status"] != "budget" or limited["completed_depth"] != 1 or limited["actions"] != ["quick"] or initial["stage"] != 0:
		push_error("Native sliced lookahead parity")
		quit(1)
		return
	print("DEVTOOLS_BEAM_PLANNER_OK")
	quit(0)
