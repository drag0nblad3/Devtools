extends SceneTree
## Real-renderer example: same committed receipt, three presentation workloads.
const Textured = preload("res://runtime/textured_feedback.gd")
const Ring = preload("res://runtime/selection_indicator.gd")
const Labels = preload("res://runtime/screen_feedback_layout.gd")
const Motion = preload("res://runtime/combat_motion.gd")
const Secondary = preload("res://runtime/secondary_motion.gd")
const Quality = preload("res://runtime/visual_quality_controller.gd")
const Cue = preload("res://runtime/action_cue_player.gd")
const Pool = preload("res://runtime/effect_pool.gd")
const Trail = preload("res://runtime/visual_trail.gd")
const Probe = preload("res://scene_probe.gd")
var particle_limit: int = 16
var trail_interval: int = 3

func _initialize() -> void:
	call_deferred("_run")

func _apply(settings: Dictionary) -> bool:
	particle_limit = int(settings["particles"])
	trail_interval = int(settings["interval"])
	return particle_limit >= 8 and trail_interval >= 1

func _mesh(parent: Node3D, shape: Mesh, material: Material, position: Vector3) -> MeshInstance3D:
	var node := MeshInstance3D.new()
	node.mesh = shape
	node.material_override = material
	parent.add_child(node)
	node.position = position
	return node

func _texture() -> ImageTexture:
	var image := Image.create(32,32,false,Image.FORMAT_RGBA8)
	for y: int in 32:
		for x: int in 32:
			image.set_pixel(x,y,Color("#c9b28b") if (int(x/8.0)+int(y/8.0))%2 == 0 else Color("#2b547c"))
	image.generate_mipmaps()
	return ImageTexture.create_from_image(image)

func _workload(mode: String, output: String) -> Dictionary:
	var profiles: Array[Dictionary] = [{"id":"low","settings":{"particles":16,"interval":3}},{"id":"high","settings":{"particles":128,"interval":1}}]
	var quality := Quality.new()
	if not quality.configure(profiles,_apply,0 if mode == "low" else 1,16.67,4,12,4):
		return {"ok":false}
	var viewport := SubViewport.new()
	viewport.size = Vector2i(640,480)
	viewport.own_world_3d = true
	viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	root.add_child(viewport)
	var world := Node3D.new()
	viewport.add_child(world)
	var env := WorldEnvironment.new()
	env.environment = Environment.new()
	env.environment.background_mode = Environment.BG_COLOR
	env.environment.background_color = Color("#18202c")
	env.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.environment.ambient_light_color = Color.WHITE
	env.environment.ambient_light_energy = 0.65
	world.add_child(env)
	var light := DirectionalLight3D.new()
	world.add_child(light)
	light.rotation_degrees = Vector3(-35,-25,0)
	var camera := Camera3D.new()
	world.add_child(camera)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 5.0
	camera.position = Vector3(0,2.0,8.0)
	camera.look_at(Vector3(0,0.6,0))
	camera.current = true
	var factory := Textured.new()
	var texture := _texture()
	var target_material := factory.create(texture)
	var attack_material := factory.create(texture,Color("#93c5fd"))
	var box := BoxMesh.new()
	box.size = Vector3(0.9,1.4,0.7)
	var attacker := _mesh(world,box,attack_material,Vector3(-1.4,0.7,0))
	var target := _mesh(world,box,target_material,Vector3(1.4,0.7,0))
	var recoil := Secondary.new()
	recoil.configure(target,14.0,0.2)
	var ring := Ring.new()
	world.add_child(ring)
	ring.position = Vector3(1.4,0.02,0)
	ring.configure(0.85,0.12,TAU,48,Color("#ffe066"))
	var plain := StandardMaterial3D.new()
	plain.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	plain.albedo_color = Color("#b7eaff")
	var blade := BoxMesh.new()
	blade.size = Vector3(0.7,0.12,0.12)
	var weapon := _mesh(world,blade,plain,Vector3(-1.0,0.7,0))
	var orb := SphereMesh.new()
	orb.radius = 0.12
	orb.height = 0.24
	var projectile := _mesh(world,orb,plain,Vector3.ZERO)
	var pool := Pool.new()
	world.add_child(pool)
	pool.setup(256)
	var trail := Trail.new()
	world.add_child(trail)
	trail.configure(64,0.6,0.005)
	var ui := Control.new()
	viewport.add_child(ui)
	ui.size = Vector2(viewport.size)
	ui.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var controls: Dictionary = {}
	for id: String in ["damage","status"]:
		var label := Label.new()
		ui.add_child(label)
		label.text = "-7" if id == "damage" else "Staggered"
		label.add_theme_font_size_override("font_size",24 if id == "damage" else 16)
		label.modulate = Color("#ff946f") if id == "damage" else Color("#ffda79")
		label.hide()
		controls[id] = label
	var committed := {"id":"example","damage":7,"outcome":"hit"}
	var saved := committed.duplicate()
	var player := Cue.new()
	var cues: Array[Dictionary] = [{"id":"weapon","channel":"motion","start":0.0,"end":1.0},{"id":"impact","channel":"particles","start":0.5,"end":1.1},{"id":"result","channel":"text","start":0.5,"end":1.1}]
	player.configure(cues)
	for i: int in 6:
		await process_frame
		await RenderingServer.frame_post_draw
	var frame_times: Array[float] = []
	var draws: float = 0.0
	var peak: int = 0
	var changes: int = 0
	var shown: bool = false
	var capture: Image = null
	for i: int in 36:
		var start := Time.get_ticks_usec()
		var now := float(i)/30.0
		var events := player.advance(now)
		for event: Dictionary in events["events"]:
			if event["kind"] == "start" and event["channel"] == "particles":
				# Eight important impact sparks always survive the preset.
				pool.burst(Vector3(1.4,0.7,0.3),8,71,Color("#ffdf88"),2.0,0.6)
				pool.burst(Vector3(1.4,0.7,0.3),particle_limit-8,72,Color("#ef8252"),3.0,0.6)
				recoil.impulse(Vector3(1.5,0,0))
				shown = true
		var swing := Motion.weapon(attacker.position,Vector3(0.7,0,0.25),Vector3.FORWARD,now,0.2,0.3,0.5,-1.2,1.2)
		weapon.position = swing["position"]
		weapon.quaternion = swing["rotation"]
		var path := Motion.projectile(Vector3(-1.0,0.7,0.4),Vector3(1.4,0.7,0.4),Vector3(0,0.7,0),now,0.5)
		projectile.position = path["position"]
		projectile.visible = not path["finished"]
		if i%trail_interval == 0:
			trail.append_sample(weapon.position,now)
			trail.refresh(now,Vector3.FORWARD,0.16,Color("#84dcff"))
		recoil.advance(1.0/30.0)
		pool.advance(1.0/30.0)
		peak = maxi(peak,pool.active_count())
		factory.update(target_material,clampf(1.0-(now-0.5)*4.0,0.0,1.0) if shown else 0.0,0.25,0.0)
		if shown:
			var anchor := camera.unproject_position(target.position+Vector3.UP*0.8)
			var rows: Array[Dictionary] = []
			for id: String in ["damage","status"]:
				var label: Label = controls[id]
				rows.append({"id":id,"anchor":anchor,"size":label.get_combined_minimum_size()+Vector2(4,2),"priority":2 if id == "damage" else 1})
			Labels.apply(controls,Labels.place(Rect2(12,12,616,456),rows))
		await process_frame
		await RenderingServer.frame_post_draw
		var elapsed := float(Time.get_ticks_usec()-start)/1000.0
		frame_times.append(elapsed)
		draws += Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)
		if mode == "adaptive" and quality.observe(elapsed)["status"] == "changed":
			changes += 1
		if i == 18:
			capture = viewport.get_texture().get_image()
	var ok: bool = capture != null and not capture.is_empty() and shown and peak >= 8 and committed == saved
	if ok:
		ok = capture.save_png(output.path_join("combat_"+mode+".png")) == OK
	var report := {"ok":ok,"mode":mode,"frames":frame_times.size(),"frame_ms_p50":Probe.percentile(frame_times,0.5),"frame_ms_p95":Probe.percentile(frame_times,0.95),"mean_draw_calls":draws/frame_times.size(),"peak_particles":peak,"quality_changes":changes,"final_quality":quality.level()}
	viewport.free()
	return report

func _run() -> void:
	root.size = Vector2i(800,600)
	var output := ProjectSettings.globalize_path("res://shots")
	DirAccess.make_dir_recursive_absolute(output)
	var reports: Array[Dictionary] = []
	for mode: String in ["low","high","adaptive"]:
		var report: Dictionary = await _workload(mode,output)
		if not report.get("ok",false):
			push_error("Combat workload failed "+mode)
			quit(1)
			return
		reports.append(report)
	if int(reports[0]["peak_particles"]) >= int(reports[1]["peak_particles"]):
		push_error("Preset workload not differentiated")
		quit(1)
		return
	var file := FileAccess.open(output.path_join("combat_workloads.json"),FileAccess.WRITE)
	if file == null:
		quit(1)
		return
	file.store_string(JSON.stringify({"renderer":"gl_compatibility","viewport":[640,480],"simulation_step":1.0/30.0,"reports":reports},"  "))
	file.close()
	print("DEVTOOLS_COMBAT_PRESENTATION_GALLERY_OK ",JSON.stringify(reports))
	quit(0)
