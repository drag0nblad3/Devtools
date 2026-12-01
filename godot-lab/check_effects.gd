extends SceneTree
const Spring = preload("res://runtime/spring_motion.gd")
const Pool = preload("res://runtime/effect_pool.gd")
var failed := false

func _initialize() -> void:
	call_deferred("_run")

func expect(ok: bool, message: String) -> void:
	if not ok:
		push_error(message)
		failed = true

func _run() -> void:
	var one := Spring.scalar(0, 0, 1, 8, 0.5)
	var many := Vector2.ZERO
	for i: int in range(30):
		many = Spring.scalar(many.x, many.y, 1, 8, 0.5 / 30)
	expect(one.distance_to(many) < 0.00001, "Spring timestep parity")
	expect(one.x > 0 and one.x < 1, "Damped monotone response")
	var v := Spring.vector(Vector3.ZERO, Vector3.ZERO, Vector3(1, 0, 0), 8, 0.5)
	expect(absf(v["position"].x - one.x) < 0.00001, "Vector spring parity")
	var a := Pool.new()
	var b := Pool.new()
	root.add_child(a)
	root.add_child(b)
	expect(a.setup(32) and b.setup(32), "Effect pool setup")
	expect(a.burst(Vector3.ZERO, 40, 17, Color.ORANGE) == 32 and a.dropped == 8, "Bounded capacity")
	expect(b.burst(Vector3.ZERO, 32, 17, Color.ORANGE) == 32, "Second pool")
	a.advance(0.2)
	for i: int in range(10):
		b.advance(0.02)
	var x: Array[Vector3] = a.snapshot()
	var y: Array[Vector3] = b.snapshot()
	expect(x.size() == 32 and y.size() == 32, "Live count")
	for i: int in mini(x.size(), y.size()):
		expect(x[i].distance_to(y[i]) < 0.00001, "Analytic particle parity")
	a.advance(1.0)
	expect(a.active_count() == 0, "Expired effects freed")
	b.reset()
	expect(b.active_count() == 0 and b.dropped == 0, "Pool reset")
	var axis := Vector3(1, 2, 3).normalized()
	expect(b.burst(Vector3.ZERO, 32, 91, Color.WHITE, 3.0, 1.0, 0.1, Vector3.ZERO, axis, PI / 6.0) == 32, "Directional burst")
	b.advance(0.1)
	for point: Vector3 in b.snapshot():
		expect(point.normalized().dot(axis) >= cos(PI / 6.0) - 0.00001, "Cone direction bound")
	expect(b.burst(Vector3.ZERO, 1, 2, Color.WHITE, 3.0, 1.0, 0.1, Vector3.ZERO, Vector3.ZERO, 0.5) == 0, "Invalid cone axis")
	a.free()
	b.free()
	if not failed:
		print("DEVTOOLS_EFFECTS_OK")
	quit(1 if failed else 0)
