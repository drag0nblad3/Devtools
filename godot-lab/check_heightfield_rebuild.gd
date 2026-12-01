extends SceneTree
const Controller = preload("runtime/heightfield_rebuild_controller.gd")
var _height: int = 0

func _initialize() -> void:
	call_deferred("_run")

func _window(key: Vector2i, _rev: int) -> PackedFloat64Array:
	# 5x3 world, 2-cell chunks; both have 4x3 clipped halo.
	var input := PackedFloat64Array([5,3,key.x,key.y,2,1,1,1])
	for i: int in range(12):
		input.append(_height)
	return input

func _wait(controller: Controller) -> Dictionary:
	for i: int in range(300):
		var r: Dictionary = controller.drain(1)
		if r["stale"] or r["failed"] or r["capacity"] or not r["published"].is_empty():
			return r
		await create_timer(0.005).timeout
	return {}

func _check(ok: bool, message: String) -> bool:
	if not ok:
		push_error(message)
	return ok

func _run() -> void:
	var parent := Node3D.new()
	root.add_child(parent)
	var c := Controller.new()
	var a := Vector2i(0,0)
	var b := Vector2i(1,0)
	var keys: Array[Vector2i] = [a,b]
	var focus: Array[Vector2] = [Vector2(1,0)]
	var ok: bool = c.start(parent,1,8,1,2,3,2,100000,100000)
	ok = _check(ok and c.invalidate(keys,0),"initial admission") and ok
	ok = _check(c.dispatch(_window,focus,1)==1,"priority dispatch") and ok
	var r: Dictionary = await _wait(c)
	ok = _check(r.get("published",[])==[b] and c.is_current(b),"near chunk first") and ok
	ok = _check(c.dispatch(_window,focus,1)==1,"far dispatch") and ok
	r = await _wait(c)
	ok = _check(r.get("published",[])==[a],"far published") and ok
	var original: Node = parent.get_child(0)
	var visual: MeshInstance3D = original.get_child(0)
	var body: StaticBody3D = original.get_child(1)
	var collider: CollisionShape3D = body.get_child(0)
	var shape: Shape3D = collider.shape
	ok = _check(c.set_visual_step(b,2),"reduced visual") and ok
	var reduced: Mesh = visual.mesh
	ok = _check(c.set_visual_step(b,1) and c.stats()["lod_cache_weight"]>0,"retain alternate visual") and ok
	ok = _check(c.set_visual_step(b,2) and visual.mesh==reduced and collider.shape==shape and c.stats()["lod_cache_hits"]==1,"reuse cached visual without changing collider") and ok
	ok = _check(c.set_visual_step(b,1),"restore full visual") and ok
	_height = 2
	var only_b: Array[Vector2i] = [b]
	ok = _check(c.invalidate(only_b,1) and c.stats()["lod_cache_weight"]==0 and c.dispatch(_window,focus,1)==1,"edit dispatch and variant invalidation") and ok
	_height = 3
	ok = _check(c.invalidate(only_b,2) and not c.is_current(b) and c.is_current(a),"stale collision indicator") and ok
	r = await _wait(c)
	ok = _check(r.get("stale",0)==1 and is_instance_valid(original) and parent.get_child_count()==2,"stale result retained old resources") and ok
	ok = _check(c.dispatch(_window,focus,1)==1,"retry dispatch") and ok
	r = await _wait(c)
	ok = _check(r.get("published",[])==[b] and c.published_revision(b)==2 and parent.get_child_count()==2,"replacement publication") and ok
	await physics_frame
	await physics_frame
	var query := PhysicsRayQueryParameters3D.create(Vector3(3.5,10,1),Vector3(3.5,-10,1))
	var hit: Dictionary = parent.get_world_3d().direct_space_state.intersect_ray(query)
	ok = _check(not hit.is_empty() and absf(hit.get("position",Vector3.ZERO).y-3.0)<0.01,"new collider raycast") and ok
	var malformed := PackedFloat64Array([2,2,0])
	ok = _check(Controller.stage(malformed)==null,"reject malformed resources") and ok
	ok = _check(c.unload(b) and not c.is_current(b) and parent.get_child_count()==1,"unload") and ok
	ok = _check(c.request(only_b,2),"same-revision streaming request") and ok
	var invalid := func(_key: Vector2i,_rev: int) -> PackedFloat64Array: return PackedFloat64Array()
	c.dispatch(invalid,focus,1)
	c.dispatch(invalid,focus,1)
	ok = _check(c.blocked().get(b)=="snapshot" and c.dispatch(_window,focus,1)==0,"bounded snapshot retries") and ok
	ok = _check(c.retry(b) and c.dispatch(_window,focus,1)==1,"explicit retry") and ok
	r = await _wait(c)
	ok = _check(r.get("published",[])==[b],"reload published") and ok
	ok = _check(c.invalidate(only_b,3) and c.dispatch(_window,focus,1)==1 and c.unload(b),"cancel in-flight unload") and ok
	ok = _check(c.request(only_b,3),"re-request cancelled chunk") and ok
	for i: int in range(300):
		if c.dispatch(_window,focus,1)==1:
			break
		await create_timer(0.005).timeout
	r = await _wait(c)
	ok = _check(r.get("published",[])==[b] and c.published_revision(b)==3,"cancelled worker cannot resurrect stale node") and ok
	c.shutdown()
	ok = _check(parent.get_child_count()==0,"shutdown cleanup") and ok
	ok = _check(c.start(parent,1,8,1,1,2,2) and c.invalidate(keys,0),"fairness and capacity fixture") and ok
	ok = _check(c.dispatch(_window,focus,1)==1,"near initial dispatch") and ok
	r = await _wait(c)
	ok = _check(r.get("published",[])==[b],"near initial published") and ok
	ok = _check(c.invalidate(only_b,1) and c.dispatch(_window,focus,1)==1,"oldest dispatch under renewed near work") and ok
	r = await _wait(c)
	ok = _check(r.get("capacity",0)==1 and c.blocked().get(a)=="resident_capacity" and parent.get_child_count()==1,"oldest selected but resident cap protects existing chunk") and ok
	ok = _check(c.unload(b) and c.retry(a) and c.dispatch(_window,focus,1)==1,"free resident slot") and ok
	r = await _wait(c)
	ok = _check(r.get("published",[])==[a],"oldest eventually published") and ok
	ok = _check(c.invalidate_resident(only_b,2) and c.stats()["dirty"]==0,"offscreen edit does not force allocation") and ok
	ok = _check(c.unload(a) and c.request(only_b,2) and c.dispatch(_window,focus,1)==1,"offscreen reload samples current revision") and ok
	r = await _wait(c)
	ok = _check(r.get("published",[])==[b] and c.published_revision(b)==2,"offscreen revision preserved") and ok
	c.shutdown()
	ok = _check(parent.get_child_count()==0,"second shutdown cleanup") and ok
	parent.queue_free()
	if ok:
		print("DEVTOOLS_HEIGHTFIELD_REBUILD_OK")
	quit(0 if ok else 1)
