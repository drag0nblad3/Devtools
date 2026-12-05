extends SceneTree
const Textured = preload("res://runtime/textured_feedback.gd")
const Ring = preload("res://runtime/selection_indicator.gd")
const Labels = preload("res://runtime/screen_feedback_layout.gd")
const Clips = preload("res://runtime/character_animation_controller.gd")
const Secondary = preload("res://runtime/secondary_motion.gd")
const Quality = preload("res://runtime/visual_quality_controller.gd")
const Motion = preload("res://runtime/combat_motion.gd")
var failed: bool = false
var particle_limit: int = 0
var trail_interval: int = 0

func _initialize() -> void:
	call_deferred("_run")

func expect(ok: bool, reason: String) -> void:
	if not ok:
		push_error(reason)
		failed = true

func apply_quality(settings: Dictionary) -> bool:
	if int(settings.get("particles",0)) < 1 or int(settings.get("interval",0)) < 1:
		return false
	particle_limit = int(settings["particles"])
	trail_interval = int(settings["interval"])
	return true

func _run() -> void:
	var factory := Textured.new()
	var image := Image.create(8,8,false,Image.FORMAT_RGBA8)
	image.fill(Color.BLUE)
	var texture := ImageTexture.create_from_image(image)
	var a := factory.create(texture)
	var b := factory.create(texture)
	expect(a != null and b != null and a.shader == b.shader and a != b,"Texture material isolation")
	expect(factory.update(a,0.4,0.2,0.0),"Texture effect parameters")
	expect(b.get_shader_parameter("artwork") == texture and is_zero_approx(float(b.get_shader_parameter("flash_amount"))),"Artwork and independent parameters")
	var ring := Ring.new()
	root.add_child(ring)
	expect(ring.configure(1.0,0.2,PI,12),"Ring geometry")
	var arrays: Array = ring.mesh.surface_get_arrays(0)
	expect(arrays[Mesh.ARRAY_VERTEX].size() == 26 and arrays[Mesh.ARRAY_INDEX].size() == 72,"Ring topology")
	var parent := Control.new()
	root.add_child(parent)
	parent.size = Vector2(200,200)
	var controls: Dictionary = {}
	var labels: Array[Dictionary] = []
	for id: String in ["a","b","c"]:
		var label := Control.new()
		parent.add_child(label)
		controls[id] = label
		labels.append({"id":id,"anchor":Vector2(100,140),"size":Vector2(50,24),"priority":3 if id == "c" else 1})
	var plan := Labels.place(Rect2(0,0,200,200),labels,[],3,2)
	expect(plan["status"] == "complete" and plan["hidden"] == ["b"] and Labels.apply(controls,plan),"Label placement")
	expect(not controls["b"].visible and not Rect2(controls["a"].position,controls["a"].size).intersects(Rect2(controls["c"].position,controls["c"].size)),"Actual controls do not overlap")
	var body := Node3D.new()
	root.add_child(body)
	var visual := Node3D.new()
	body.add_child(visual)
	var player := AnimationPlayer.new()
	body.add_child(player)
	player.root_node = NodePath("..")
	var library := AnimationLibrary.new()
	var idle := Animation.new()
	idle.length = 1.0
	idle.loop_mode = Animation.LOOP_LINEAR
	var attack := Animation.new()
	attack.length = 0.2
	library.add_animation("idle",idle)
	library.add_animation("attack",attack)
	player.add_animation_library("",library)
	var controller := Clips.new()
	expect(controller.configure(player,{"idle":{"clip":"idle","blend":0.0},"attack":{"clip":"attack","blend":0.0}},"idle"),"Clip configure")
	expect(controller.request("attack",true) and controller.state() == "attack","Temporary attack")
	player.advance(0.3)
	expect(controller.update() == "idle","Return to idle")
	var secondary := Secondary.new()
	expect(secondary.configure(visual,10.0,0.3) and secondary.impulse(Vector3(3,0,0)) and secondary.advance(0.1),"Secondary impulse")
	expect(visual.position.x > 0 and visual.position.length() <= 0.30001 and body.position == Vector3.ZERO,"Visual-only displacement")
	secondary.reset()
	expect(visual.position == Vector3.ZERO,"Secondary reset")
	var quality := Quality.new()
	var profiles: Array[Dictionary] = [{"id":"low","settings":{"particles":8,"interval":4}},{"id":"high","settings":{"particles":32,"interval":1}}]
	expect(quality.configure(profiles,apply_quality,1,16.0,2,3,1),"Quality setup")
	quality.observe(20.0)
	expect(quality.observe(20.0)["level"] == "low" and particle_limit == 8 and trail_interval == 4,"Actual low settings")
	quality.observe(5.0)
	quality.observe(5.0)
	quality.observe(5.0)
	expect(quality.observe(5.0)["level"] == "high" and particle_limit == 32,"Actual high settings")
	var swing := Motion.weapon(Vector3.ZERO,Vector3.RIGHT,Vector3.UP,0.2)
	expect(swing["phase"] == "strike" and is_equal_approx((swing["position"] as Vector3).length(),1.0),"Weapon arc")
	var projectile := Motion.projectile(Vector3.ZERO,Vector3(4,0,0),Vector3.UP,0.5,1.0)
	expect(projectile["position"].is_equal_approx(Vector3(2,1,0)),"Projectile midpoint")
	body.free()
	parent.free()
	ring.free()
	if not failed:
		print("DEVTOOLS_COMBAT_PRESENTATION_NATIVE_OK")
	quit(1 if failed else 0)
