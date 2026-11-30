extends SceneTree
## Generated radial creature import and pose capture.
func _initialize() -> void:
	call_deferred("_run")
func _run() -> void:
	root.size = Vector2i(400, 400)
	var scene := load("res://workshop-creature/creature.gltf") as PackedScene
	if scene == null:
		push_error("Creature import failed")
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
		push_error("Creature missing skeleton/animation")
		quit(1)
		return
	var skeleton := skeletons[0] as Skeleton3D
	var player := players[0] as AnimationPlayer
	if skeleton.get_bone_count() != 13 or not player.has_animation("cycle"):
		push_error("Creature import mismatch")
		quit(1)
		return
	var environment := WorldEnvironment.new()
	environment.environment = Environment.new()
	environment.environment.background_mode = Environment.BG_COLOR
	environment.environment.background_color = Color("#263039")
	environment.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.environment.ambient_light_color = Color.WHITE
	environment.environment.ambient_light_energy = 0.65
	world.add_child(environment)
	var light := DirectionalLight3D.new()
	light.rotation_degrees = Vector3(-50, -35, 0)
	light.light_energy = 1.6
	world.add_child(light)
	var camera := Camera3D.new()
	world.add_child(camera)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 3.8
	camera.position = Vector3(3.0, 2.6, 4.0)
	camera.look_at(Vector3(0.0, 0.65, 0.0))
	camera.current = true
	player.play("cycle")
	player.pause()
	var rest: Array[Quaternion] = []
	for pose: int in range(4):
		player.seek(float(pose) * 0.25, true)
		await process_frame
		if pose == 0:
			for bone: int in range(skeleton.get_bone_count()):
				rest.append(skeleton.get_bone_pose_rotation(bone))
		elif pose == 1:
			var changed: bool = false
			for bone: int in range(skeleton.get_bone_count()):
				if absf(rest[bone].dot(skeleton.get_bone_pose_rotation(bone))) < 0.999:
					changed = true
			if not changed:
				push_error("Creature pose did not change")
				quit(1)
				return
		await RenderingServer.frame_post_draw
		var image := root.get_texture().get_image()
		if image == null or image.is_empty() or image.save_png(ProjectSettings.globalize_path("res://workshop-creature/pose_%d.png" % pose)) != OK:
			push_error("Creature frame capture failed")
			quit(1)
			return
	print("DEVTOOLS_CREATURE_GALLERY_OK")
	quit(0)
