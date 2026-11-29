extends RefCounted
## Exact integration of a critically damped spring toward a fixed target over dt.
## velocity is in units/sec; omega in radians/sec. For changing targets, sample each step.
static func scalar(position: float, velocity: float, target: float, omega: float, dt: float) -> Vector2:
	if not is_finite(position) or not is_finite(velocity) or not is_finite(target) or not is_finite(omega) or not is_finite(dt) or omega <= 0.0 or dt < 0.0:
		return Vector2(position, velocity)
	var offset: float = position - target
	var c: float = velocity + omega * offset
	var decay: float = exp(-omega * dt)
	return Vector2(target + (offset + c * dt) * decay, (velocity - omega * c * dt) * decay)


static func vector(position: Vector3, velocity: Vector3, target: Vector3, omega: float, dt: float) -> Dictionary:
	if not position.is_finite() or not velocity.is_finite() or not target.is_finite() or not is_finite(omega) or not is_finite(dt) or omega <= 0.0 or dt < 0.0:
		return {"position": position, "velocity": velocity}
	var offset: Vector3 = position - target
	var c: Vector3 = velocity + offset * omega
	var decay: float = exp(-omega * dt)
	return {"position": target + (offset + c * dt) * decay, "velocity": (velocity - c * omega * dt) * decay}
