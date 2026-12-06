extends RefCounted
## Bounded compliant static-surface grip. Caller confirms actual terrain
## contact, eligible attachment and force budget. No artificial constraint
## impulses, no hidden anchoring, no dynamic-collider reaction support.
static func drive(body: RigidBody3D, local_point: Vector3, anchor: Vector3, normal: Vector3, friction: float, allow_tension: bool, kp: float, kd: float, cap: float, max_error: float, gravity_assist: Vector3 = Vector3.ZERO) -> Dictionary:
	if not is_instance_valid(body) or not body.is_inside_tree() or body.freeze or not local_point.is_finite() or not anchor.is_finite() or not normal.is_finite() or absf(normal.length()-1.0)>0.0001 or not gravity_assist.is_finite():
		return {"status":"invalid"}
	for v: float in [friction,kp,kd,cap,max_error]:
		if not is_finite(v) or v<0.0 or v>1.0e6:
			return {"status":"invalid"}
	var offset := body.global_basis*local_point
	var point := body.global_position+offset
	var error := anchor-point
	if error.length()>max_error:
		return {"status":"detached","error":error.length()}
	var velocity := body.linear_velocity+body.angular_velocity.cross(offset)
	var requested := kp*error-kd*velocity+gravity_assist
	var normal_force: float = requested.dot(normal)
	var tangent := requested-normal*normal_force
	# A tensile grip is an explicit bilateral mechanical attachment. Its
	# tangential capacity is limited by the total grip budget, not by friction
	# of an imaginary compressive normal force.
	if not allow_tension:
		normal_force = maxf(0.0,normal_force)
		tangent = tangent.limit_length(friction*normal_force)
	var force := (normal*normal_force+tangent).limit_length(cap)
	body.apply_force(force,offset)
	return {"status":"complete","force":force,"error":error.length(),"saturated":requested.length()>cap}

static func drive_extension(a: RigidBody3D, b: RigidBody3D, direction: Vector3, target_distance: float, kp: float, kd: float, cap: float, feedforward: float = 0.0) -> Dictionary:
	if not is_instance_valid(a) or not is_instance_valid(b) or a==b or a.freeze or b.freeze or not a.is_inside_tree() or not b.is_inside_tree() or not direction.is_finite() or absf(direction.length()-1.0)>0.0001:
		return {"status":"invalid"}
	for v: float in [target_distance,kp,kd,cap]:
		if not is_finite(v) or v<0.0 or v>1.0e6:
			return {"status":"invalid"}
	if not is_finite(feedforward) or absf(feedforward)>1.0e6:
		return {"status":"invalid"}
	var distance: float = (b.global_position-a.global_position).dot(direction)
	var speed: float = (b.linear_velocity-a.linear_velocity).dot(direction)
	var force: float = clampf(kp*(target_distance-distance)-kd*speed+feedforward,-cap,cap)
	a.apply_central_force(-direction*force)
	b.apply_central_force(direction*force)
	return {"status":"complete","distance":distance,"speed":speed,"force":force}

## A mechanically anchored patch may transmit a moment as well as a force.
## Use only when the attachment explicitly supports that moment. The patch
## compensates its point-force lever arm and restores an authorized orientation.
static func drive_patch_moment(body: RigidBody3D, local_point: Vector3, force: Vector3, target_basis: Basis, kp: float, kd: float, cap: float) -> Dictionary:
	if not is_instance_valid(body) or not body.is_inside_tree() or body.freeze or not local_point.is_finite() or not force.is_finite() or not target_basis.is_finite() or not target_basis.is_conformal():
		return {"status":"invalid"}
	for v: float in [kp,kd,cap]:
		if not is_finite(v) or v<0.0 or v>1.0e6:
			return {"status":"invalid"}
	var current := body.global_basis.orthonormalized().get_rotation_quaternion()
	var target := target_basis.orthonormalized().get_rotation_quaternion()
	var error := (target*current.inverse()).normalized()
	if error.w<0.0:
		error = Quaternion(-error.x,-error.y,-error.z,-error.w)
	var rotation_error := Vector3.ZERO
	if Vector3(error.x,error.y,error.z).length_squared()>0.00000001:
		rotation_error = error.get_axis()*error.get_angle()
	var moment := (kp*rotation_error-kd*body.angular_velocity-(body.global_basis*local_point).cross(force)).limit_length(cap)
	if not moment.is_finite():
		return {"status":"invalid"}
	body.apply_torque(moment)
	return {"status":"complete","moment":moment}
