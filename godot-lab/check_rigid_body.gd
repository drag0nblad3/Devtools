extends SceneTree
## Use real Godot rigid-body collision, not the analytic reference solver.

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var world := Node3D.new()
	root.add_child(world)
	var floor_body := StaticBody3D.new()
	var floor_shape := BoxShape3D.new()
	floor_shape.size = Vector3(10,1,10)
	var floor_collision := CollisionShape3D.new()
	floor_collision.shape = floor_shape
	floor_body.add_child(floor_collision)
	world.add_child(floor_body)
	floor_body.position = Vector3(0,-0.5,0)
	var ball := RigidBody3D.new()
	var sphere := SphereShape3D.new()
	sphere.radius = 0.5
	var collision := CollisionShape3D.new()
	collision.shape = sphere
	ball.add_child(collision)
	var material := PhysicsMaterial.new()
	material.bounce = 0.0
	ball.physics_material_override = material
	ball.continuous_cd = true
	world.add_child(ball)
	ball.position = Vector3(0,3,0)
	var lowest: float = 3.0
	for i: int in range(180):
		await physics_frame
		lowest = minf(lowest, ball.position.y)
		if not ball.position.is_finite() or not ball.linear_velocity.is_finite() or ball.position.y < 0.3:
			push_error("Rigid body fell through floor or became invalid")
			quit(1)
			return
	var y: float = ball.position.y
	var speed: float = ball.linear_velocity.length()
	world.free()
	if absf(y-0.5) > 0.06 or speed > 0.2 or lowest > 0.56:
		push_error("Rigid body rest mismatch: %s %s" % [y,speed])
		quit(1)
		return
	print("DEVTOOLS_RIGID_BODY_OK ", y, " ", speed)
	quit(0)
