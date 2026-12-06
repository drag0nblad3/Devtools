extends RefCounted
## Owns only start/stop/gain of explicitly bound, ready players. External caller
## supplies monotonic seconds and cue boundary; audio driver timing is not exact.
const Mix = preload("res://runtime/audio_mix.gd")
const Gains = preload("res://runtime/advanced_music_players.gd")
var _mix = Mix.new()
var _players: Dictionary = {}
var _pending: Dictionary = {}
var _now: float = 0.0
var _gain: float = 1.0

func configure(players: Dictionary, master_gain: float = 1.0) -> bool:
	if not _players.is_empty() or players.is_empty() or players.size() > 32 or not is_finite(master_gain) or master_gain < 0.0 or master_gain > 1.0:
		return false
	var seen: Dictionary = {}
	for id: Variant in players:
		var player: Variant = players[id]
		if not id is String or String(id).is_empty() or String(id).length() > 160 or not player is AudioStreamPlayer or not is_instance_valid(player) or not player.is_inside_tree() or player.stream == null or player.playing or seen.has(player):
			return false
		seen[player] = true
	_players = players.duplicate()
	_gain = master_gain
	return true

func schedule(cue: String, at: float, fade: float, offset: float = 0.0) -> Dictionary:
	if not _players.has(cue) or not is_finite(at) or at < _now or at > 1000000000000.0 or not is_finite(fade) or fade < 0.0 or fade > 3600.0 or not is_finite(offset) or offset < 0.0:
		return {"status":"invalid"}
	if not _pending.is_empty() or not String(_mix.view()["incoming"]).is_empty():
		return {"status":"busy"}
	if cue == _mix.view()["current"]:
		return {"status":"unchanged"}
	var player: AudioStreamPlayer = _players[cue]
	if not is_instance_valid(player) or player.stream == null or offset >= player.stream.get_length():
		return {"status":"not_ready"}
	_pending = {"cue":cue,"at":at,"fade":fade,"offset":offset}
	return {"status":"scheduled","cue":cue,"at":at}

func advance(now: float) -> Dictionary:
	if _players.is_empty() or not is_finite(now) or now < _now or now > 1000000000000.0:
		return {"status":"invalid"}
	for p: Variant in _players.values():
		if not is_instance_valid(p) or p.stream == null:
			return {"status":"not_ready"}
	var result: Dictionary = _mix.advance(now)
	if result["status"] != "complete":
		return result
	_now = now
	var finished: Dictionary = result["event"]
	if not finished.is_empty() and not String(finished["stop"]).is_empty():
		var old: AudioStreamPlayer = _players[finished["stop"]]
		old.stop()
	var started: Dictionary = {}
	if not _pending.is_empty() and now >= float(_pending["at"]):
		var cue: String = _pending["cue"]
		var player: AudioStreamPlayer = _players[cue]
		var offset: float = _pending["offset"]
		if offset >= player.stream.get_length():
			return {"status":"not_ready"}
		var next: Dictionary = _mix.transition(cue,_pending["fade"])
		if next["status"] != "started":
			return next
		player.volume_db = -80.0
		player.play(offset)
		started = {"cue":cue,"at":_pending["at"],"actual":now,"lateness":now-float(_pending["at"])}
		_pending.clear()
		result = _mix.advance(now)
		var instant: Dictionary = result["event"]
		if not instant.is_empty() and not String(instant["stop"]).is_empty():
			var old: AudioStreamPlayer = _players[instant["stop"]]
			old.stop()
	if not Gains.apply_mix(result["mix"],_players,_gain):
		return {"status":"invalid_binding"}
	return {"status":"complete","started":started,"finished":finished,"mix":result["mix"]}

func stop_all() -> void:
	for p: Variant in _players.values():
		if is_instance_valid(p):
			p.stop()
	_pending.clear()
	_mix = Mix.new()
	_now = 0.0
