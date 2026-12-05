extends Control
## Standalone fixed workload. Frame intervals include presentation/vsync;
## CPU work measurements are separate and not GPU timer measurements.
const Mixer = preload("res://runtime/advanced_sample_music.gd")
const WARMUP: int = 60
const SAMPLES: int = 240
const OBJECTS: int = 256
var _viewport: SubViewport
var _camera: Camera3D
var _label: Label
var _mixer = Mixer.new()
var _frame: int = 0
var _last_usec: int = 0
var _intervals: Array[float] = []
var _cpu: Array[float] = []
var _draws: Array[float] = []
var _finished: bool = false
var _checksum: float = 0.0

func _ready() -> void:
	_viewport = SubViewport.new()
	_viewport.size = Vector2i(640,360)
	_viewport.own_world_3d = true
	_viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(_viewport)
	var image := TextureRect.new()
	add_child(image)
	image.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	image.texture = _viewport.get_texture()
	image.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	image.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var world := Node3D.new()
	_viewport.add_child(world)
	var env := WorldEnvironment.new()
	env.environment = Environment.new()
	env.environment.background_mode = Environment.BG_COLOR
	env.environment.background_color = Color("#182536")
	env.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.environment.ambient_light_color = Color.WHITE
	env.environment.ambient_light_energy = 0.6
	world.add_child(env)
	var light := DirectionalLight3D.new()
	world.add_child(light)
	light.rotation_degrees = Vector3(-45,-30,0)
	var boxes := MultiMeshInstance3D.new()
	var data := MultiMesh.new()
	data.transform_format = MultiMesh.TRANSFORM_3D
	var mesh := BoxMesh.new()
	mesh.size = Vector3(0.65,0.65,0.65)
	data.mesh = mesh
	data.instance_count = OBJECTS
	for i: int in range(OBJECTS):
		var x: float = float(i%16)-7.5
		var z: float = floorf(float(i)/16.0)-7.5
		data.set_instance_transform(i,Transform3D(Basis.IDENTITY,Vector3(x,0.3+0.2*sin(float(i)),z)))
	boxes.multimesh = data
	world.add_child(boxes)
	_camera = Camera3D.new()
	world.add_child(_camera)
	_camera.current = true
	_label = Label.new()
	add_child(_label)
	_label.position = Vector2(16,16)
	_label.add_theme_font_size_override("font_size",20)
	_label.text = "Devtools fixed workload: warming up"
	var pcm := PackedFloat32Array()
	pcm.resize(8000)
	for i: int in range(pcm.size()):
		pcm[i] = 0.2*sin(TAU*220.0*float(i)/8000.0)
	if not _mixer.configure({"a":pcm,"b":pcm},"a",8000):
		push_error("benchmark mixer setup")
		get_tree().quit(1)
		return
	_mixer.schedule("b",12000,4000)
	_last_usec = Time.get_ticks_usec()

func _process(_delta: float) -> void:
	if _finished:
		return
	var now: int = Time.get_ticks_usec()
	var interval: float = float(now-_last_usec)/1000.0
	_last_usec = now
	var angle: float = float(_frame)*TAU/float(WARMUP+SAMPLES)
	_camera.position = Vector3(14.0*cos(angle),11.0,14.0*sin(angle))
	_camera.look_at(Vector3.ZERO)
	var start: int = Time.get_ticks_usec()
	var pcm: PackedVector2Array = _mixer.render(256)
	_checksum += pcm[0].x
	var work: float = float(Time.get_ticks_usec()-start)/1000.0
	if _frame>=WARMUP:
		_intervals.append(interval)
		_cpu.append(work)
		_draws.append(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME))
	_frame += 1
	if _frame>=WARMUP+SAMPLES:
		_finish()

func _stats(values: Array[float]) -> Dictionary:
	var sorted: Array[float] = values.duplicate()
	sorted.sort()
	var total: float = 0.0
	for x: float in values:
		total += x
	return {"mean":total/values.size(),"p50":sorted[ceili(values.size()*0.50)-1],"p95":sorted[ceili(values.size()*0.95)-1],"max":sorted[-1]}

func _finish() -> void:
	_finished = true
	var result: Dictionary = {"schema":1,"workload":"devtools-device-v1","os":OS.get_name(),"model":OS.get_model_name(),"cpu_count":OS.get_processor_count(),"engine":Engine.get_version_info()["string"],"renderer":RenderingServer.get_current_rendering_method(),"gpu":RenderingServer.get_video_adapter_name(),"display":DisplayServer.get_name(),"headless":DisplayServer.get_name()=="headless","vsync":DisplayServer.window_get_vsync_mode(),"viewport":[640,360],"window":[get_window().size.x,get_window().size.y],"warmup":WARMUP,"samples":SAMPLES,"objects":OBJECTS,"pcm_per_frame":256,"frame_ms":_stats(_intervals),"mixer_cpu_ms":_stats(_cpu),"draw_calls":_stats(_draws),"raw_frame_ms":_intervals,"raw_mixer_cpu_ms":_cpu,"checksum":_checksum,"cursor":_mixer.view()["cursor"]}
	var args := OS.get_cmdline_user_args()
	var output: String = args[1] if args.size()==2 and args[0]=="--exit" else "user://devtools-device-benchmark.json"
	var file := FileAccess.open(output,FileAccess.WRITE)
	if file==null:
		push_error("cannot write benchmark report")
		get_tree().quit(1)
		return
	file.store_string(JSON.stringify(result))
	file.close()
	print("DEVTOOLS_DEVICE_BENCHMARK ",JSON.stringify(result))
	_label.text = "Benchmark complete\n%s / %s\nFrame p95: %.2f ms\nMixer p95: %.3f ms\nSaved: %s" % [result["os"],result["gpu"],result["frame_ms"]["p95"],result["mixer_cpu_ms"]["p95"],output]
	if args.size()>0 and args[0]=="--exit":
		get_tree().quit(0)
