extends SceneTree
const Overlay = preload("res://runtime/anchored_overlay.gd")
const Transition = preload("res://runtime/visual_transition.gd")
const Notices = preload("res://runtime/notification_view.gd")
const Replay = preload("res://runtime/input_replay.gd")
const Router = preload("res://runtime/input_router.gd")
const Trail = preload("res://runtime/visual_trail.gd")
const Decals = preload("res://runtime/projected_decal_pool.gd")
var failed: bool = false
var router := Router.new()
var taps: int = 0
var modal: int = 0

func _initialize() -> void:
	call_deferred("_run")

func expect(ok: bool, message: String) -> void:
	if not ok:
		push_error(message)
		failed = true

func dispatch(step: Dictionary, event: InputEvent) -> bool:
	var now: float = float(step["time"])
	if step["kind"] == "open":
		modal = router.ownership.push("menu")
		return modal > 0
	if step["kind"] == "close":
		return router.ownership.pop(modal)
	if event == null:
		return false
	var receipt := router.route(event,router.ownership.owner(),now)
	for e: Dictionary in receipt["events"]:
		if e["kind"] == "tap":
			taps += 1
	return receipt["handled"]

func observe() -> Dictionary:
	return {"owner":router.ownership.owner(),"taps":taps}

func _run() -> void:
	var parent := Control.new()
	root.add_child(parent)
	parent.size = Vector2(360,780)
	var tooltip := Control.new()
	parent.add_child(tooltip)
	var viewport := Rect2(8,20,344,740)
	var placement := Overlay.place(viewport,Rect2(280,730,40,20),Vector2(140,80))
	expect(placement.get("side") == "top" and float(placement.get("covered",1)) == 0.0,"Safe overlay side")
	expect(Overlay.apply(tooltip,placement),"Native tooltip apply")
	expect(viewport.encloses(Rect2(tooltip.position,tooltip.size)),"Overlay inside viewport")
	var transition := Transition.new()
	expect(transition.configure({"opacity":0.0,"scale":1.0}),"Transition configure")
	transition.retarget(0.0,{"opacity":1.0,"scale":2.0},2.0,false)
	var mid: Dictionary = transition.sample(1.0)["values"]
	expect(is_equal_approx(float(mid["opacity"]),0.5),"Midpoint")
	expect(transition.retarget(1.0,{"opacity":0.0},1.0)["values"] == mid,"No discontinuity")
	expect(is_zero_approx(float(transition.sample(2.0)["values"]["opacity"])),"Finish transition")
	var notices := Notices.new()
	parent.add_child(notices)
	expect(notices.configure(2,2,1.0),"Notification configure")
	notices.publish(0.0,"damage","Damage",2,3.0,2.0)
	expect(notices.publish(0.5,"damage","Damage",1,3.0,3.0)["status"] == "merged","Coalesced notification")
	notices.publish(0.6,"loot","Loot",1)
	expect(notices.publish(0.7,"minor","Minor",0)["status"] == "rejected","Priority preserved")
	var visible: Array[Dictionary] = notices.snapshot()
	expect(visible.size() == 2 and visible[0]["count"] == 2 and is_equal_approx(float(visible[0]["amount"]),5.0),"Merged amount")
	expect(notices.get_child_count() == 2,"Bounded label nodes")
	notices.advance(5.0)
	expect(notices.snapshot().is_empty(),"Notifications expire")
	var steps: Array[Dictionary] = [
		{"kind":"touch_down","time":0,"index":0,"position":Vector2(12,12)},
		{"kind":"open","time":10,"expect":{"owner":"menu"}},
		{"kind":"touch_up","time":20,"index":0,"position":Vector2(12,12),"expect":{"taps":0}},
		{"kind":"close","time":30,"expect":{"owner":""}},
		{"kind":"touch_down","time":40,"index":0,"position":Vector2(12,12)},
		{"kind":"touch_up","time":50,"index":0,"position":Vector2(12,12),"expect":{"taps":1}}
	]
	var replay := Replay.run(steps,dispatch,observe,2)
	expect(replay.get("status") == "complete" and replay.get("trace",[]).size() == 2,"Native input replay")
	var trail := Trail.new()
	root.add_child(trail)
	expect(trail.configure(3,1.0,0.01),"Trail configure")
	trail.append_sample(Vector3.ZERO,0.0)
	trail.append_sample(Vector3.RIGHT,0.1)
	trail.append_sample(Vector3(2,1,0),0.2)
	trail.append_sample(Vector3(3,1,0),0.3)
	expect(trail.sample_count() == 3 and trail.refresh(0.4,Vector3.FORWARD,0.2),"Bounded trail")
	var arrays: Array = trail.mesh.surface_get_arrays(0)
	expect(arrays[Mesh.ARRAY_VERTEX].size() == 6 and arrays[Mesh.ARRAY_INDEX].size() == 12,"Actual trail mesh arrays")
	trail.refresh(2.0,Vector3.FORWARD,0.2)
	expect(trail.mesh == null and trail.sample_count() == 0,"Expired trail")
	var pool := Decals.new()
	root.add_child(pool)
	expect(pool.setup(2),"Decal pool setup")
	var image := Image.create(4,4,false,Image.FORMAT_RGBA8)
	image.fill(Color.WHITE)
	var texture := ImageTexture.create_from_image(image)
	var a := pool.stamp(Vector3.ZERO,Vector3.UP,Vector3.ONE,texture,0.0,2.0,0.5,2)
	pool.stamp(Vector3.RIGHT,Vector3.UP,Vector3.ONE,texture,0.0,2.0,0.5,1)
	expect(pool.stamp(Vector3.ZERO,Vector3.UP,Vector3.ONE,texture,0.1,2.0,0.5,0).get("status") == "rejected","Decal priority")
	var b := pool.stamp(Vector3.ONE,Vector3.RIGHT,Vector3.ONE,texture,0.2,2.0,0.5,3)
	expect(a.get("status") == "stamped" and b.get("evicted") == 2 and pool.get_child_count() == 2,"Decal reuse")
	expect((pool.get_child(1) as Decal).transform.basis.y.is_equal_approx(Vector3.RIGHT),"Decal normal")
	pool.advance(3.0)
	expect(pool.active_count() == 0,"Decal expiry")
	pool.free()
	trail.free()
	parent.free()
	if not failed:
		print("DEVTOOLS_NATIVE_PRESENTATION_TOOLS_OK")
	quit(1 if failed else 0)
