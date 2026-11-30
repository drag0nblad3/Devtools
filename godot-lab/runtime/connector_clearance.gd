extends RefCounted
## Sample explicit expected foot positions. Real support ray and upright
## capsule overlap checks. Main-thread physics tick, never infers floor links.
const Probe = preload("res://runtime/traversal_probe.gd")

static func audit(space: PhysicsDirectSpaceState3D, points: PackedVector3Array, radius: float, height: float, ground_mask: int = 1, obstacle_mask: int = 2, tolerance: float = 0.03, max_samples: int = 1024, exclude: Array[RID] = []) -> Dictionary:
	if space == null or points.is_empty() or max_samples < 1 or max_samples > 4096 or not is_finite(radius) or not is_finite(height) or not is_finite(tolerance) or radius <= 0.0 or height < 2.0*radius or tolerance <= 0.0 or tolerance > 1.0:
		return {"status":"invalid","checked":0}
	if points.size() > max_samples:
		return {"status":"budget","checked":0}
	for p: Vector3 in points:
		if not p.is_finite():
			return {"status":"invalid","checked":0}
	for i: int in range(points.size()):
		var p: Vector3 = points[i]
		var query := PhysicsRayQueryParameters3D.create(p+Vector3.UP*tolerance,p-Vector3.UP*tolerance,ground_mask,exclude)
		var hit: Dictionary = space.intersect_ray(query)
		if hit.is_empty() or absf(float(hit["position"].y)-p.y) > tolerance:
			return {"status":"unsupported","checked":i+1,"index":i}
		var center: Vector3 = p+Vector3.UP*(height*0.5+tolerance)
		var clear: Dictionary = Probe.capsule_cast(space,center,Vector3.ZERO,radius,height,obstacle_mask,exclude)
		if clear["status"] != "clear":
			return {"status":"blocked","checked":i+1,"index":i}
	return {"status":"clear","checked":points.size()}
