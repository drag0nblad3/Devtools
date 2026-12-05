extends SceneTree
const Feedback = preload("res://runtime/material_feedback.gd")
const Outline = preload("res://runtime/outline_material.gd")
const Floating = preload("res://runtime/floating_feedback.gd")
const Status = preload("res://runtime/status_indicator.gd")
const Trail = preload("res://runtime/visual_trail.gd")
const Overlay = preload("res://runtime/anchored_overlay.gd")
const Notices = preload("res://runtime/notification_view.gd")

func _initialize() -> void:
	call_deferred("_run")

func _sphere(world: Node3D, shape: Mesh, material: Material, position: Vector3) -> MeshInstance3D:
	var node := MeshInstance3D.new()
	node.mesh = shape
	node.material_override = material
	world.add_child(node)
	node.position = position
	return node

func _capture(viewport: Viewport) -> Image:
	for i: int in 4:
		await process_frame
		await RenderingServer.frame_post_draw
	return viewport.get_texture().get_image()

func _changed(a: Image, b: Image, region: Rect2i) -> int:
	var changed: int = 0
	for y: int in range(region.position.y,region.end.y,2):
		for x: int in range(region.position.x,region.end.x,2):
			var c := a.get_pixel(x,y)
			var d := b.get_pixel(x,y)
			if maxf(absf(c.r-d.r),maxf(absf(c.g-d.g),absf(c.b-d.b))) > 0.08:
				changed += 1
	return changed

func _run() -> void:
	root.size = Vector2i(800,600)
	var output := ProjectSettings.globalize_path("res://shots")
	DirAccess.make_dir_recursive_absolute(output)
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
	world.add_child(env)
	var camera := Camera3D.new()
	world.add_child(camera)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 5.0
	camera.position = Vector3(0,0,8)
	camera.current = true
	var sphere := SphereMesh.new()
	sphere.radius = 0.8
	sphere.height = 1.6
	var factory := Feedback.new()
	var outline := Outline.new()
	var left := factory.create_material(Color("#3976b8"),Color("#ff4b20"),Color("#ffdf45"))
	var right := factory.create_material(Color("#39a795"),Color("#ff4b20"),Color("#ffdf45"))
	_sphere(world,sphere,left,Vector3(-1.5,0.65,0))
	_sphere(world,sphere,right,Vector3(1.5,0.65,0))
	var hull := _sphere(world,sphere,outline.create_material(Color("#f8df88"),0.075),Vector3(-1.5,0.65,0))
	hull.hide()
	var baseline: Image = await _capture(viewport)
	if baseline == null or baseline.is_empty():
		quit(1)
		return
	factory.update(left,1.0,0.0,0.0)
	var flash: Image = await _capture(viewport)
	var left_region := Rect2i(75,65,215,215)
	var right_region := Rect2i(350,65,215,215)
	var flash_pixels := _changed(baseline,flash,left_region)
	var untouched := _changed(baseline,flash,right_region)
	factory.update(left,0.0,0.0,0.0)
	hull.show()
	var outlined: Image = await _capture(viewport)
	var outline_pixels := _changed(baseline,outlined,left_region)
	factory.update(right,0.0,0.55,0.0)
	var dissolve: Image = await _capture(viewport)
	var dissolve_pixels := _changed(outlined,dissolve,right_region)
	var trail := Trail.new()
	world.add_child(trail)
	trail.configure(32,1.0,0.01)
	for i: int in 20:
		var t := float(i)/19.0
		trail.append_sample(Vector3(-2.4+4.8*t,-1.5+sin(t*TAU)*0.35,0.2),t*0.4)
	trail.refresh(0.5,Vector3.FORWARD,0.2,Color("#6ae6ff"))
	var floating := Floating.new()
	world.add_child(floating)
	floating.setup(8,48,0.009)
	floating.emit_text("-12",Vector3(-1.5,0.1,1.1),0.0,Color("#ff9866"),1.0)
	floating.advance(0.35)
	var final_image: Image = await _capture(viewport)
	var trail_pixels := _changed(dissolve,final_image,Rect2i(50,320,540,150))
	if flash_pixels < 200 or untouched > 8 or outline_pixels < 20 or dissolve_pixels < 100 or trail_pixels < 30:
		push_error("Presentation effect pixel evidence insufficient: "+str([flash_pixels,untouched,outline_pixels,dissolve_pixels,trail_pixels]))
		quit(1)
		return
	for pair: Array in [[baseline,"presentation_base"],[flash,"presentation_flash"],[outlined,"presentation_outline"],[dissolve,"presentation_dissolve"],[final_image,"presentation_effects"]]:
		var image: Image = pair[0]
		if image.save_png(output.path_join(str(pair[1])+".png")) != OK:
			quit(1)
			return
	viewport.free()
	var captures: int = 0
	for dimensions: Vector2i in [Vector2i(360,780),Vector2i(780,360)]:
		var ui_view := SubViewport.new()
		ui_view.size = dimensions
		ui_view.render_target_update_mode = SubViewport.UPDATE_ALWAYS
		root.add_child(ui_view)
		var parent := Control.new()
		parent.size = Vector2(dimensions)
		ui_view.add_child(parent)
		var bg := ColorRect.new()
		bg.size = parent.size
		bg.color = Color("#18202c")
		parent.add_child(bg)
		var safe := Rect2(Vector2(12,20),parent.size-Vector2(24,40))
		var bar := Status.new()
		parent.add_child(bar)
		bar.position = safe.position+Vector2(8,8)
		bar.size = Vector2(minf(220,safe.size.x-16),24)
		bar.configure(5)
		bar.set_values(0.4,0.7)
		var notices := Notices.new()
		parent.add_child(notices)
		notices.position = safe.position+Vector2(8,48)
		notices.configure(8,3)
		notices.publish(0.0,"loot","Loot collected",1)
		notices.publish(0.3,"loot","Loot collected",1)
		notices.publish(0.4,"damage","Damage received",2)
		var anchor := ColorRect.new()
		parent.add_child(anchor)
		anchor.position = safe.end-Vector2(78,48)
		anchor.size = Vector2(70,40)
		anchor.color = Color("#3976b8")
		var tip := ColorRect.new()
		parent.add_child(tip)
		tip.color = Color("#475569")
		var placement := Overlay.place(safe,Rect2(anchor.position,anchor.size),Vector2(140,70))
		if not Overlay.apply(tip,placement) or not safe.encloses(Rect2(tip.position,tip.size)):
			quit(1)
			return
		var text := Label.new()
		tip.add_child(text)
		text.position = Vector2(10,10)
		text.text = "Equipment\nDamage +4"
		var ui_image: Image = await _capture(ui_view)
		if ui_image == null or ui_image.is_empty() or ui_image.get_size() != dimensions or ui_image.save_png(output.path_join("presentation_ui_"+str(dimensions.x)+".png")) != OK:
			quit(1)
			return
		ui_view.free()
		captures += 1
	print("DEVTOOLS_PRESENTATION_EFFECTS_GALLERY_OK ",JSON.stringify({"flash":flash_pixels,"unaffected":untouched,"outline":outline_pixels,"dissolve":dissolve_pixels,"trail":trail_pixels,"ui":captures}))
	quit(0)
