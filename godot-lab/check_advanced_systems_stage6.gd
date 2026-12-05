extends SceneTree
const Grid = preload("res://runtime/advanced_inventory_grid_view.gd")
const Contacts = preload("res://runtime/advanced_terrain_contacts.gd")

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var grid := Grid.new()
	root.add_child(grid)
	grid.size = Vector2(400,300)
	var items: Array = [{"id":"tool","rect":Rect2i(0,0,2,1),"color":Color.CORNFLOWER_BLUE}]
	if not grid.set_grid(Vector2i(4,3),items,[Vector2i(3,2)],1) or grid.cell_at(Vector2(399,299)) != Vector2i(3,2) or grid.cell_at(Vector2(400,300)) != Vector2i(-1,-1):
		_fail("grid mapping"); return
	if grid.set_grid(Vector2i(4,3),items,[Vector2i(0,0)],2) or grid.set_grid(Vector2i(4,3),items,[],0):
		_fail("grid atomic validation"); return
	var world := Node3D.new()
	root.add_child(world)
	var floor_body := StaticBody3D.new()
	world.add_child(floor_body)
	floor_body.position = Vector3(0,-0.5,0)
	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(4,1,4)
	collision.shape = shape
	floor_body.add_child(collision)
	await physics_frame
	await physics_frame
	var space := world.get_world_3d().direct_space_state
	var rays: Array = [{"id":"floor","from":Vector3(0,2,0),"to":Vector3(0,-2,0)},{"id":"miss","from":Vector3(5,2,0),"to":Vector3(5,-2,0)}]
	var result: Dictionary = Contacts.sample(space,rays)
	if result.get("status") != "complete" or result["contacts"].size() != 1:
		_fail("contact count"); return
	var hit: Dictionary = result["contacts"][0]
	if hit["id"] != "floor" or not Vector3(hit["position"]).is_equal_approx(Vector3.ZERO) or not Vector3(hit["normal"]).is_equal_approx(Vector3.UP):
		_fail("contact geometry"); return
	var excluded: Array[RID] = [floor_body.get_rid()]
	if not Contacts.sample(space,rays,1,excluded)["contacts"].is_empty() or Contacts.sample(space,rays,1,[],1)["status"] != "budget":
		_fail("contact bounds"); return
	grid.free()
	world.free()
	print("DEVTOOLS_ADVANCED_STAGE6_OK grid=verified contacts=verified")
	quit(0)

func _fail(message: String) -> void:
	push_error(message)
	quit(1)
