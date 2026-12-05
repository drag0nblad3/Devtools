extends RefCounted
## Bind existing audio_mix.gd gain receipts to two already configured players.
## Caller owns stream loading, clock, start/stop scheduling and buses.
static func apply_mix(mix: Dictionary, players: Dictionary, master_gain: float = 1.0) -> bool:
	if not is_finite(master_gain) or master_gain < 0.0 or master_gain > 1.0:
		return false
	var staged: Array[Dictionary] = []
	var seen: Dictionary = {}
	for role: String in ["current","incoming"]:
		var track: Variant = mix.get(role)
		var gain: Variant = mix.get(role+"_gain")
		if not track is String or not (gain is int or gain is float) or not is_finite(float(gain)) or float(gain) < 0.0 or float(gain) > 1.0:
			return false
		if String(track).is_empty():
			continue
		var player: Variant = players.get(track)
		if not player is AudioStreamPlayer or not is_instance_valid(player) or seen.has(player):
			return false
		seen[player] = true
		staged.append({"player":player,"db":linear_to_db(maxf(0.0001,float(gain)*master_gain))})
	for entry: Dictionary in staged:
		var player: AudioStreamPlayer = entry["player"]
		player.volume_db = entry["db"]
	return true
