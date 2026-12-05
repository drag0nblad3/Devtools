extends RefCounted
## Native recovery gate with hysteresis. No teleporting or force creation.
## The caller must confirm grounded support, clearance and a reached pose.
var mode: String = "walking"
var stable_time: float = 0.0
var elapsed: float = 0.0

func advance(body: RigidBody3D, dt: float, support: bool, grounded: bool, rise_clear: bool, pose_reached: bool, request_climb: bool = false, climb_authorized: bool = false) -> Dictionary:
	if not is_instance_valid(body) or not body.is_inside_tree() or not is_finite(dt) or dt<=0.0 or dt>0.1 or not body.linear_velocity.is_finite() or not body.angular_velocity.is_finite() or not body.global_basis.y.is_finite() or body.global_basis.y.length_squared()<0.000001:
		return {"status":"invalid"}
	var tilt: float = acos(clampf(body.global_basis.y.normalized().dot(Vector3.UP),-1.0,1.0))
	var rest: bool = grounded and body.linear_velocity.length()<=0.25 and body.angular_velocity.length()<=0.35
	var upright: bool = tilt<=0.2 and support and rest
	var previous: String = mode
	elapsed += dt
	if mode=="walking" or mode=="climbing":
		if not support or tilt>=0.8:
			mode = "falling"
		elif mode=="climbing" and (not climb_authorized or not request_climb):
			mode = "walking" if grounded else "falling"
		elif mode=="walking" and request_climb and climb_authorized:
			mode = "climbing"
	elif mode=="falling":
		stable_time = stable_time+dt if rest else 0.0
		if rest and stable_time>=0.2:
			mode = "walking" if upright else "down"
	elif mode=="down":
		stable_time = stable_time+dt if rest else 0.0
		if rest and stable_time>=0.2 and support and rise_clear:
			mode = "rising"
	elif mode=="rising":
		if not support or not rise_clear or elapsed>8.0:
			mode = "down" if grounded else "falling"
		elif upright and pose_reached and elapsed>=0.3:
			mode = "walking"
	else:
		return {"status":"invalid"}
	if mode!=previous:
		stable_time = 0.0
		elapsed = 0.0
	return {"status":"complete","mode":mode,"tilt":tilt,"enable_rise":mode=="rising","enable_gait":mode=="walking" or mode=="climbing"}
