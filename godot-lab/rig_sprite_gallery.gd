extends SceneTree
## Import a generated skinned rig and capture an actual renderer sprite sheet.

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	root.size = Vector2i(256, 256)
	var packed := load("res://workshop-rig/limb.gltf") as PackedScene
	if packed == null:
		push_error("Workshop rig failed to import")
		quit(1)
		return
	var model := packed.instantiate() as Node3D
	if model == null:
		quit(1)
		return
	var world := Node3D.new()
	root.add_child(world)
	world.add_child(model)
	var environment := WorldEnvironment.new()
	environment.environment = Environment.new()
	environment.environment.background_mode = Environment.BG_COLOR
	environment.environment.background_color = Color("#263039")
	environment.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.environment.ambient_light_color = Color.WHITE
	environment.environment.ambient_light_energy = 0.65
	world.add_child(environment)
	var light := DirectionalLight3D.new()
	light.rotation_degrees = Vector3(-45, -35, 0)
	light.light_energy = 1.5
	world.add_child(light)
	var camera := Camera3D.new()
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 2.8
	world.add_child(camera)
	camera.current = true
	var players := model.find_children("*", "AnimationPlayer", true, false)
	var skeletons := model.find_children("*", "Skeleton3D", true, false)
	if players.is_empty() or skeletons.is_empty():
		push_error("Generated rig did not import skeleton/animation")
		quit(1)
		return
	var player := players[0] as AnimationPlayer
	var skeleton := skeletons[0] as Skeleton3D
	if skeleton.get_bone_count() != 2 or not player.has_animation("bend"):
		push_error("Unexpected imported rig")
		quit(1)
		return
	player.play("bend")
	player.pause()
	var sheet := Image.create_empty(512, 512, false, Image.FORMAT_RGBA8)
	var rest := Quaternion.IDENTITY
	var lower := skeleton.find_bone("lower")
	if lower < 0:
		push_error("Missing lower joint")
		quit(1)
		return
	for pose: int in range(2):
		player.seek(float(pose) * 0.5, true)
		await process_frame
		if pose == 0:
			rest = skeleton.get_bone_pose_rotation(lower)
		elif absf(rest.dot(skeleton.get_bone_pose_rotation(lower))) > 0.999:
			push_error("Imported joint rotation did not change")
			quit(1)
			return
		for view: int in range(2):
			var theta := float(view) * PI / 2.0
			camera.position = Vector3(sin(theta) * 4.0, 1.7, cos(theta) * 4.0)
			camera.look_at(Vector3(0.0, 1.0, 0.0))
			await process_frame
			await RenderingServer.frame_post_draw
			var frame := root.get_texture().get_image()
			if frame == null or frame.is_empty() or frame.get_size() != Vector2i(256, 256):
				push_error("Sprite frame capture failed")
				quit(1)
				return
			frame.convert(Image.FORMAT_RGBA8)
			sheet.blit_rect(frame, Rect2i(0, 0, 256, 256), Vector2i(view * 256, pose * 256))
	var output := ProjectSettings.globalize_path("res://workshop-rig/sprite-sheet.png")
	if sheet.save_png(output) != OK:
		push_error("Sprite sheet write failed")
		quit(1)
		return
	print("DEVTOOLS_RIG_SPRITES_OK 4")
	quit(0)
