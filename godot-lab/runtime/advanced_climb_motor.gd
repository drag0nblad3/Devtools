extends RefCounted
## Collision-aware kinematic translation. Call only in a physics-safe context.
## Wall attachment is a consumer-authorized locomotion mode, not an implicit
## consequence of touching a wall. No automatic hand grips or rigid-body forces.
const Contacts = preload("res://runtime/advanced_terrain_contacts.gd")

static func step(body: CharacterBody3D, wish: Vector3, dt: float, climb_authorized: bool, probe: Vector3, reach: float = 0.8, speed: float = 3.0, gravity: float = 9.8, adhesion: float = 0.5, mask: int = 1) -> Dictionary:
	if not is_instance_valid(body) or not body.is_inside_tree() or not wish.is_finite() or not body.velocity.is_finite() or not probe.is_finite() or not is_finite(dt) or dt <= 0.0 or dt > 0.1 or not is_finite(reach) or reach <= 0.0 or reach > 10.0 or not is_finite(speed) or speed < 0.0 or speed > 100.0 or not is_finite(gravity) or gravity < 0.0 or gravity > 100.0 or not is_finite(adhesion) or adhesion < 0.0 or adhesion > 10.0 or mask < 0 or mask > 0xffffffff:
		return {"status":"invalid"}
	var normal := Vector3.ZERO
	var climbing: bool = false
	if climb_authorized and probe.length_squared() > 0.000001:
		var excluded: Array[RID] = [body.get_rid()]
		var result: Dictionary = Contacts.sample(body.get_world_3d().direct_space_state,[{"id":"wall","from":body.global_position,"to":body.global_position+probe.normalized()*reach}],mask,excluded,1)
		if result.get("status") != "complete":
			return {"status":"invalid"}
		if not result["contacts"].is_empty():
			normal = result["contacts"][0]["normal"]
			climbing = absf(normal.dot(Vector3.UP)) < 0.5 and normal.dot(probe.normalized()) < -0.1
	var motion: Vector3
	if climbing:
		motion = wish.slide(normal).limit_length(speed)-normal*adhesion
	else:
		motion = Vector3(wish.x,0,wish.z).limit_length(speed)
		motion.y = maxf(-100.0,body.velocity.y-gravity*dt)
	var start := body.global_position
	var remaining := motion*dt
	var grounded: bool = false
	var collisions: int = 0
	for i: int in range(4):
		if remaining.length_squared() < 0.0000000001:
			break
		var hit := body.move_and_collide(remaining)
		if hit == null:
			break
		collisions += 1
		var axis := hit.get_normal()
		if axis.dot(Vector3.UP) > 0.7:
			grounded = true
		motion = motion.slide(axis)
		remaining = hit.get_remainder().slide(axis)
	body.velocity = motion
	return {"status":"complete","mode":"climb" if climbing else ("ground" if grounded else "air"),"normal":normal if climbing else Vector3.ZERO,"grounded":grounded,"displacement":body.global_position-start,"collisions":collisions}
