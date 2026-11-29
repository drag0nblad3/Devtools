extends RefCounted
## Screen-space LOD policy. High detail is index 0.
## thresholds[i] is projected diameter in pixels at boundary i -> i+1.

static func choose(pixels: float, current: int, thresholds: Array[float], hysteresis: float = 0.15) -> int:
	if not is_finite(pixels) or pixels < 0.0 or not is_finite(hysteresis) or hysteresis < 0.0 or hysteresis >= 1.0:
		return -1
	for i: int in thresholds.size():
		if not is_finite(thresholds[i]) or thresholds[i] <= 0.0 or (i > 0 and thresholds[i] >= thresholds[i - 1]):
			return -1
	var level: int = clampi(current, 0, thresholds.size())
	while level < thresholds.size() and pixels < thresholds[level] * (1.0 - hysteresis):
		level += 1
	while level > 0 and pixels > thresholds[level - 1] * (1.0 + hysteresis):
		level -= 1
	return level


static func perspective_pixels(radius: float, distance: float, vertical_fov_degrees: float, viewport_height: float) -> float:
	if radius <= 0.0 or viewport_height <= 0.0 or vertical_fov_degrees <= 0.0 or vertical_fov_degrees >= 179.0:
		return -1.0
	if distance <= radius:
		return viewport_height * 10.0
	# Approximate projected diameter using the center depth; conservative near object.
	return radius * viewport_height / (sqrt(distance * distance - radius * radius) * tan(deg_to_rad(vertical_fov_degrees) * 0.5))


static func orthographic_pixels(radius: float, vertical_span: float, viewport_height: float) -> float:
	if radius <= 0.0 or vertical_span <= 0.0 or viewport_height <= 0.0:
		return -1.0
	return 2.0 * radius * viewport_height / vertical_span
