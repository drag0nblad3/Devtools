extends SceneTree
const Mixer = preload("res://runtime/advanced_sample_music.gd")

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var bank := {"a":PackedFloat32Array([0.25]),"b":PackedFloat32Array([0.5])}
	var a := Mixer.new()
	var b := Mixer.new()
	if not a.configure(bank,"a",8000) or not b.configure(bank,"a",8000):
		_fail("mixer config")
		return
	if a.schedule("b",3,2)!="scheduled" or b.schedule("b",3,2)!="scheduled":
		_fail("cue scheduling")
		return
	var whole := a.render(8)
	var split := b.render(2)
	split.append_array(b.render(1))
	split.append_array(b.render(5))
	if whole!=split or whole[2].x!=0.25 or whole[3].x!=0.25 or whole[5].x!=0.5 or a.schedule("a",7,0)!="late":
		_fail("sample clock")
		return
	var player := AudioStreamPlayer.new()
	root.add_child(player)
	var stream := AudioStreamGenerator.new()
	stream.mix_rate = 8000.0
	stream.buffer_length = 0.2
	player.stream = stream
	player.play()
	var playback := player.get_stream_playback() as AudioStreamGeneratorPlayback
	if playback==null:
		_fail("generator")
		return
	var live := Mixer.new()
	if not live.configure(bank,"a",8000) or live.schedule("b",256,128)!="scheduled":
		_fail("live setup")
		return
	var result: Dictionary = live.pump(playback,1024)
	if result.get("status")!="complete" or result["frames"]<384 or live.view()["current"]!="b":
		_fail("single generator queue")
		return
	player.stop()
	player.free()
	print("DEVTOOLS_CONSOLIDATED_SAMPLE_MUSIC_OK")
	quit(0)

func _fail(message: String) -> void:
	push_error(message)
	quit(1)
