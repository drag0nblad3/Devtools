extends RefCounted
## Geometry-only animation helpers; no physics, navigation or gameplay state.

static func two_bone(origin: Vector3, target: Vector3, pole: Vector3, upper: float, lower: float) -> Dictionary:
	if not origin.is_finite() or not target.is_finite() or not pole.is_finite() or not is_finite(upper) or not is_finite(lower) or upper <= 0.0 or lower <= 0.0:
		return {}
	var offset := target - origin
	var requested := offset.length()
	var direction := offset.normalized() if requested > 0.000001 else Vector3.FORWARD
	var epsilon: float = minf(upper, lower) * 0.00001
	var reach: float = clampf(requested, absf(upper - lower) + epsilon, upper + lower - epsilon)
	var bend := pole - origin
	bend -= direction * bend.dot(direction)
	if bend.length_squared() < 0.000000000001:
		var axis := Vector3.UP if absf(direction.dot(Vector3.UP)) < 0.9 else Vector3.RIGHT
		bend = axis - direction * axis.dot(direction)
	bend = bend.normalized()
	var along: float = (upper * upper + reach * reach - lower * lower) / (2.0 * reach)
	var height: float = sqrt(maxf(0.0, upper * upper - along * along))
	var joint := origin + direction * along + bend * height
	var end := origin + direction * reach
	return {"joint": joint, "end": end, "clamped": absf(reach - requested) > epsilon * 0.5}


static func foot_cycle(phase: float, stride: float, lift: float, stance_fraction: float = 0.65) -> Vector2:
	if not is_finite(phase) or not is_finite(stride) or not is_finite(lift) or not is_finite(stance_fraction) or stride < 0.0 or lift < 0.0 or stance_fraction <= 0.0 or stance_fraction >= 1.0:
		return Vector2.ZERO
	var p: float = fposmod(phase, 1.0)
	if p < stance_fraction:
		var t: float = p / stance_fraction
		return Vector2(lerpf(stride * 0.5, -stride * 0.5, t), 0.0)
	var t: float = (p - stance_fraction) / (1.0 - stance_fraction)
	var smooth: float = t * t * (3.0 - 2.0 * t)
	return Vector2(lerpf(-stride * 0.5, stride * 0.5, smooth), lift * sin(PI * t))
