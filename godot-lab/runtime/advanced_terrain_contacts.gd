extends RefCounted
## Bounded explicit ray queries, in world space. No IK or movement commit.
static func sample(space: PhysicsDirectSpaceState3D, rays: Array, mask: int = 1, excluded: Array[RID] = [], max_rays: int = 128) -> Dictionary:
	if space == null or max_rays < 0 or max_rays > 4096 or rays.size() > 4096 or excluded.size() > 4096 or mask < 0 or mask > 0xffffffff:
		return {"status":"invalid"}
	var seen: Dictionary = {}
	for ray: Variant in rays:
		if not ray is Dictionary or not ray.get("id") is String or String(ray["id"]).is_empty() or seen.has(ray["id"]) or not ray.get("from") is Vector3 or not ray.get("to") is Vector3:
			return {"status":"invalid"}
		var start: Vector3 = ray["from"]
		var finish: Vector3 = ray["to"]
		if not start.is_finite() or not finish.is_finite() or start.is_equal_approx(finish):
			return {"status":"invalid"}
		seen[ray["id"]] = true
	if rays.size() > max_rays:
		return {"status":"budget","contacts":[]}
	var contacts: Array[Dictionary] = []
	for ray: Dictionary in rays:
		var query := PhysicsRayQueryParameters3D.create(ray["from"],ray["to"],mask,excluded)
		var hit: Dictionary = space.intersect_ray(query)
		if not hit.is_empty():
			var normal: Vector3 = hit["normal"]
			if normal.length_squared() > 0.0:
				contacts.append({"id":ray["id"],"position":hit["position"],"normal":normal.normalized()})
	return {"status":"complete","contacts":contacts,"checks":rays.size()}
