extends SceneTree
## Real renderer smoke for the generated textured character.
func _initialize() -> void:
	call_deferred("_run")
func _run() -> void:
	root.size = Vector2i(400, 400)
	var scene := load("res://workshop-character/character.gltf") as PackedScene
	if scene == null:
		push_error("Character import failed")
		quit(1)
		return
	var model := scene.instantiate() as Node3D
	if model == null:
		quit(1)
		return
	var world := Node3D.new()
	root.add_child(world)
	world.add_child(model)
	var skeletons := model.find_children("*", "Skeleton3D", true, false)
	var players := model.find_children("*", "AnimationPlayer", true, false)
	if skeletons.is_empty() or players.is_empty():
		push_error("Character skeleton or animation missing")
		quit(1)
		return
	var skeleton := skeletons[0] as Skeleton3D
	var player := players[0] as AnimationPlayer
	if skeleton.get_bone_count() != 4 or not player.has_animation("gesture"):
		push_error("Character rig mismatch")
		quit(1)
		return
	var environment := WorldEnvironment.new()
	environment.environment = Environment.new()
	environment.environment.background_mode = Environment.BG_COLOR
	environment.environment.background_color = Color("#263039")
	environment.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.environment.ambient_light_color = Color.WHITE
	environment.environment.ambient_light_energy = 0.7
	world.add_child(environment)
	var light := DirectionalLight3D.new()
	light.rotation_degrees = Vector3(-35, -35, 0)
	light.light_energy = 1.5
	world.add_child(light)
	var camera := Camera3D.new()
	world.add_child(camera)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 2.6
	camera.position = Vector3(2.0, 1.7, 4.0)
	camera.look_at(Vector3(0, 0.7, 0))
	camera.current = true
	player.play("gesture")
	player.pause()
	for pose: int in range(2):
		player.seek(float(pose) * 0.5, true)
		await process_frame
		await RenderingServer.frame_post_draw
		var image := root.get_texture().get_image()
		var path := ProjectSettings.globalize_path("res://workshop-character/pose_%d.png" % pose)
		if image == null or image.is_empty() or image.save_png(path) != OK:
			push_error("Character render failed")
			quit(1)
			return
	print("DEVTOOLS_CHARACTER_GALLERY_OK")
	quit(0)
