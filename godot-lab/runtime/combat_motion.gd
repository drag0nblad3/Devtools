extends RefCounted
## Native analytic visual paths. Only animate visual descendants, never
## authoritative bodies, targeting, hit tests or damage.
static func weapon(pivot: Vector3, offset: Vector3, axis: Vector3, age: float, windup: float = 0.2, strike: float = 0.15, recovery: float = 0.3, start_angle: float = -0.8, finish_angle: float = 1.2) -> Dictionary:
	if not pivot.is_finite() or not offset.is_finite() or not axis.is_finite() or axis.length_squared() < 0.00000001 or not is_finite(age) or age < 0.0 or not is_finite(windup) or windup < 0.0 or not is_finite(strike) or strike <= 0.0 or not is_finite(recovery) or recovery < 0.0 or not is_finite(start_angle) or not is_finite(finish_angle):
		return {"status":"invalid"}
	var angle: float = 0.0
	var phase: String = "complete"
	if age < windup:
		angle = start_angle*smoothstep(0.0,1.0,age/windup)
		phase = "windup"
	elif age < windup+strike:
		angle = lerpf(start_angle,finish_angle,smoothstep(0.0,1.0,(age-windup)/strike))
		phase = "strike"
	elif age < windup+strike+recovery:
		angle = finish_angle*(1.0-smoothstep(0.0,1.0,(age-windup-strike)/recovery))
		phase = "recovery"
	var rotation := Quaternion(axis.normalized(),angle)
	return {"status":"complete","position":pivot+rotation*offset,"rotation":rotation,"phase":phase}

static func projectile(from: Vector3, to: Vector3, arc: Vector3, age: float, duration: float) -> Dictionary:
	if not from.is_finite() or not to.is_finite() or not arc.is_finite() or not is_finite(age) or age < 0.0 or not is_finite(duration) or duration <= 0.0:
		return {"status":"invalid"}
	var t := clampf(age/duration,0.0,1.0)
	var p := from.lerp(to,t)+arc*4.0*t*(1.0-t)
	var tangent := to-from+arc*4.0*(1.0-2.0*t)
	return {"status":"complete","position":p,"direction":tangent.normalized(),"progress":t,"finished":t == 1.0}
