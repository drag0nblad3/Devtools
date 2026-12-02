extends RefCounted
## Maps presentation states to existing authored AnimationPlayer clips.
## Consumer owns skeleton and animations; use visual-only clips (no method
## tracks or authoritative movement). No duplicate player or skeleton.
var _player: AnimationPlayer
var _states: Dictionary = {}
var _state: String = ""
var _default: String = ""
var _temporary: bool = false

func configure(player: AnimationPlayer, states: Dictionary, default_state: String) -> bool:
	if not is_instance_valid(player) or states.is_empty() or states.size() > 128 or not states.has(default_state):
		return false
	for key: Variant in states:
		if not key is String or str(key).is_empty() or not states[key] is Dictionary:
			return false
		var spec: Dictionary = states[key]
		if not spec.get("clip") is String or not player.has_animation(spec["clip"]):
			return false
		var clip: Animation = player.get_animation(spec["clip"])
		for track: int in clip.get_track_count():
			if clip.track_get_type(track) == Animation.TYPE_METHOD:
				return false
		if (not spec.get("speed",1.0) is float and not spec.get("speed",1.0) is int) or (not spec.get("blend",0.15) is float and not spec.get("blend",0.15) is int):
			return false
		var speed: float = float(spec.get("speed",1.0))
		var blend: float = float(spec.get("blend",0.15))
		if not is_finite(speed) or speed <= 0.0 or not is_finite(blend) or blend < 0.0:
			return false
	_player = player
	_states = states.duplicate(true)
	_default = default_state
	_state = ""
	_temporary = false
	return request(default_state)

func request(state: String, temporary: bool = false, restart: bool = false) -> bool:
	if not is_instance_valid(_player) or not _states.has(state):
		return false
	var spec: Dictionary = _states[state]
	if temporary and _player.get_animation(spec["clip"]).loop_mode != Animation.LOOP_NONE:
		return false
	if state == _state and not restart and _player.is_playing():
		_temporary = temporary
		return true
	if restart:
		_player.stop()
	_player.play(spec["clip"],float(spec.get("blend",0.15)),float(spec.get("speed",1.0)))
	_state = state
	_temporary = temporary
	return true

## Call after AnimationPlayer has processed this frame (manual or automatic).
func update() -> String:
	if not is_instance_valid(_player):
		return ""
	if _temporary and not _player.is_playing():
		request(_default)
	return _state

func state() -> String:
	return _state
