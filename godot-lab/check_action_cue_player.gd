extends SceneTree
const Player = preload("res://runtime/action_cue_player.gd")
const Floating = preload("res://runtime/floating_feedback.gd")
const Pool = preload("res://runtime/effect_pool.gd")

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var player := Player.new()
	var cues: Array[Dictionary] = [
		{"id":"swing","channel":"motion","start":0.0,"end":1.0},
		{"id":"hit","channel":"particles","start":0.5,"end":1.0},
		{"id":"damage","channel":"text","start":0.5,"end":1.3,"payload":{"message":"-4"}},
		{"id":"sound","channel":"audio","start":0.5,"end":0.5}
	]
	if not player.configure(cues):
		quit(1)
		return
	var first := player.advance(0.0)
	if first["events"].size() != 1 or first["events"][0]["cue"] != "swing":
		quit(1)
		return
	if player.advance(0.5,1)["status"] != "budget":
		quit(1)
		return
	var impact := player.advance(0.5)
	if impact["events"].size() != 4 or impact["events"][3]["kind"] != "finish":
		quit(1)
		return
	var text := Floating.new()
	var pool := Pool.new()
	root.add_child(text)
	root.add_child(pool)
	if not text.setup(4) or not pool.setup(16):
		quit(1)
		return
	var authoritative := {"damage":4,"revision":1}
	var saved := authoritative.duplicate()
	for event: Dictionary in impact["events"]:
		if event["kind"] != "start":
			continue
		match event["channel"]:
			"text":
				text.emit_text(event["payload"]["message"],Vector3.ZERO,0.5)
			"particles":
				pool.burst(Vector3.ZERO,8,17,Color.ORANGE)
	var repeated := player.advance(0.5)
	if not repeated["events"].is_empty() or text.active_count() != 1 or pool.active_count() != 8:
		quit(1)
		return
	var last := player.advance(2.0)
	text.advance(2.0)
	pool.advance(2.0)
	var ok: bool = last["status"] == "complete" and last["events"].size() == 3 and text.active_count() == 0 and pool.active_count() == 0 and authoritative == saved
	text.free()
	pool.free()
	if ok:
		print("DEVTOOLS_ACTION_CUE_PLAYER_OK")
	quit(0 if ok else 1)
