extends RefCounted
## Conservative continuous sweep of an enclosing sphere for a moving limb.
## Rotation is covered by the caller-supplied maximum distance from the
## moving center to any point of the limb over the entire interval.
static func query(space: PhysicsDirectSpaceState3D, start: Vector3, finish: Vector3, radius: float, mask: int = 1, excluded: Array[RID] = []) -> Dictionary:
	if space==null or not start.is_finite() or not finish.is_finite() or not is_finite(radius) or radius<=0.0 or radius>100.0 or mask<0 or mask>0xffffffff or excluded.size()>256:
		return {"status":"invalid"}
	var sphere := SphereShape3D.new()
	sphere.radius = radius
	var q := PhysicsShapeQueryParameters3D.new()
	q.shape = sphere
	q.transform = Transform3D(Basis.IDENTITY,start)
	q.collision_mask = mask
	q.exclude = excluded
	if not space.intersect_shape(q,1).is_empty():
		return {"status":"blocked","safe_fraction":0.0}
	q.motion = finish-start
	var fractions := space.cast_motion(q)
	if fractions.size()!=2:
		return {"status":"invalid"}
	if fractions[0]<1.0:
		return {"status":"blocked","safe_fraction":fractions[0]}
	q.motion = Vector3.ZERO
	q.transform.origin = finish
	if not space.intersect_shape(q,1).is_empty():
		return {"status":"blocked","safe_fraction":0.0}
	return {"status":"clear","safe_fraction":1.0}
