extends SceneTree
const Grid = preload("res://runtime/advanced_inventory_grid_view.gd")
const Sheet = preload("res://runtime/advanced_sheet_view.gd")
const Socket = preload("res://runtime/advanced_socket_view.gd")

func _initialize() -> void:
	call_deferred("_run")

func _mesh(parent: Node3D, mesh: Mesh, color: Color, at: Vector3) -> MeshInstance3D:
	var node := MeshInstance3D.new()
	node.mesh = mesh
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	node.material_override = material
	parent.add_child(node)
	node.position = at
	return node

func _run() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() != 1:
		quit(1)
		return
	root.size = Vector2i(960,600)
	var world := Node3D.new()
	root.add_child(world)
	var environment := WorldEnvironment.new()
	environment.environment = Environment.new()
	environment.environment.background_mode = Environment.BG_COLOR
	environment.environment.background_color = Color("#182536")
	environment.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.environment.ambient_light_color = Color.WHITE
	environment.environment.ambient_light_energy = 0.7
	world.add_child(environment)
	var light := DirectionalLight3D.new()
	world.add_child(light)
	light.rotation_degrees = Vector3(-45,-30,0)
	var camera := Camera3D.new()
	world.add_child(camera)
	camera.position = Vector3(4,2.5,7)
	camera.look_at(Vector3(-0.8,1.1,0))
	camera.current = true
	var model := Node3D.new()
	world.add_child(model)
	model.position = Vector3(-1.6,0,0)
	var torso := CapsuleMesh.new()
	torso.radius = 0.45
	torso.height = 1.5
	_mesh(model,torso,Color("#487b88"),Vector3(0,1.25,0))
	var head := SphereMesh.new()
	head.radius = 0.32
	head.height = 0.64
	_mesh(model,head,Color("#d7b994"),Vector3(0,2.25,0))
	var leg := BoxMesh.new()
	leg.size = Vector3(0.3,0.8,0.32)
	for x: float in [-0.24,0.24]:
		_mesh(model,leg,Color("#36475c"),Vector3(x,0.4,0))
	var pack := BoxMesh.new()
	pack.size = Vector3(0.5,0.65,0.25)
	var attachment := _mesh(model,pack,Color("#b8844b"),Vector3.ZERO)
	if not Socket.apply_placements(model,[{"id":"pack","position":[0.0,1.4,0.43],"rotation":[0,0,0,1],"scale":1.0}],{"pack":attachment}):
		quit(1)
		return
	var plane := BoxMesh.new()
	plane.size = Vector3(4,0.1,4)
	_mesh(world,plane,Color("#4b5965"),Vector3(-1.6,-0.08,0))
	var layer := CanvasLayer.new()
	root.add_child(layer)
	var panel := PanelContainer.new()
	layer.add_child(panel)
	panel.position = Vector2(600,30)
	panel.size = Vector2(330,540)
	var content := VBoxContainer.new()
	panel.add_child(content)
	content.add_theme_constant_override("separation",12)
	var title := Label.new()
	title.text = "FIELD EQUIPMENT"
	title.add_theme_font_size_override("font_size",24)
	content.add_child(title)
	var grid := Grid.new()
	grid.custom_minimum_size = Vector2(300,260)
	content.add_child(grid)
	if not grid.set_grid(Vector2i(5,4),[{"id":"kit","rect":Rect2i(0,0,2,2),"color":Color("#528898")},{"id":"supply","rect":Rect2i(3,0,1,3),"color":Color("#bf9658")}],[Vector2i(4,3)],1):
		quit(1)
		return
	var sheet := Sheet.new()
	content.add_child(sheet)
	if not sheet.set_rows([{"id":"stats","kind":"section","label":"Profile","expanded":true},{"id":"hp","kind":"field","label":"Health","value":8,"missing":false},{"id":"load","kind":"field","label":"Load","value":3,"missing":false}],1):
		quit(1)
		return
	for i: int in range(5):
		await process_frame
		await RenderingServer.frame_post_draw
	var image := root.get_texture().get_image()
	if image == null or image.is_empty() or image.get_size() != root.size:
		quit(1)
		return
	var colors: Dictionary = {}
	for y: int in range(0,image.get_height(),8):
		for x: int in range(0,image.get_width(),8):
			colors[image.get_pixel(x,y).to_rgba32()] = true
	if colors.size() < 20 or image.save_png(args[0]) != OK:
		push_error("advanced gallery capture failed")
		quit(1)
		return
	print("DEVTOOLS_ADVANCED_GALLERY_OK colors=",colors.size())
	quit(0)
