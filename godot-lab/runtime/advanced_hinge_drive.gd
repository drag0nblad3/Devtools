extends RefCounted
## World-space hinge torque on two connected rigid bodies. Rest references and
## axes are local to each body. Caller owns joint constraints and collision.
static func measure(parent: RigidBody3D, child: RigidBody3D, axis_local: Vector3, parent_ref: Vector3, child_ref: Vector3) -> Dictionary:
	if not is_instance_valid(parent) or not is_instance_valid(child) or parent==child or not parent.is_inside_tree() or not child.is_inside_tree() or not axis_local.is_finite() or not parent_ref.is_finite() or not child_ref.is_finite() or axis_local.length_squared()<0.000001:
		return {"status":"invalid"}
	var axis := (parent.global_basis*axis_local).normalized()
	var a := (parent.global_basis*parent_ref).slide(axis)
	var b := (child.global_basis*child_ref).slide(axis)
	if a.length_squared()<0.000001 or b.length_squared()<0.000001:
		return {"status":"invalid"}
	var angle: float = a.normalized().signed_angle_to(b.normalized(),axis)
	var speed: float = (child.angular_velocity-parent.angular_velocity).dot(axis)
	if not is_finite(angle) or not is_finite(speed):
		return {"status":"invalid"}
	return {"status":"complete","axis":axis,"angle":angle,"speed":speed}

static func drive(parent: RigidBody3D, child: RigidBody3D, axis_local: Vector3, parent_ref: Vector3, child_ref: Vector3, target: float, lower: float, upper: float, max_torque: float, kp: float, kd: float) -> Dictionary:
	for v: float in [target,lower,upper,max_torque,kp,kd]:
		if not is_finite(v) or absf(v)>1.0e6:
			return {"status":"invalid"}
	if lower>=upper or lower< -PI or upper>PI or max_torque<0.0 or kp<0.0 or kd<0.0:
		return {"status":"invalid"}
	var reading: Dictionary = measure(parent,child,axis_local,parent_ref,child_ref)
	if reading["status"]!="complete" or child.freeze:
		return {"status":"invalid"}
	var angle: float = reading["angle"]
	var speed: float = reading["speed"]
	var goal: float = clampf(target,lower,upper)
	var torque: float = kp*(goal-angle)-kd*speed
	if angle<=lower:
		torque = maxf(0.0,maxf(torque,kp*(lower-angle)-kd*minf(speed,0.0)))
	if angle>=upper:
		torque = minf(0.0,minf(torque,kp*(upper-angle)-kd*maxf(speed,0.0)))
	torque = clampf(torque,-max_torque,max_torque)
	var applied: Vector3 = reading["axis"]*torque
	child.apply_torque(applied)
	if not parent.freeze:
		parent.apply_torque(-applied)
	return {"status":"complete","angle":angle,"speed":speed,"target":goal,"torque":torque}
