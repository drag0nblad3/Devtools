extends RefCounted
## Straight inclined rectangular deck. Explicit dimensions and endpoints.
## No automatic floor cuts, supports, handrails or path links.
static func plan(start: Vector3,finish: Vector3,width: float,thickness: float,max_slope_degrees: float = 45.0) -> Dictionary:
	if not start.is_finite() or not finish.is_finite() or start.abs().length() > 1000000.0 or finish.abs().length() > 1000000.0 or not is_finite(width) or width <= 0.0 or width > 10000.0 or not is_finite(thickness) or thickness <= 0.0 or thickness > 10000.0 or not is_finite(max_slope_degrees) or max_slope_degrees <= 0.0 or max_slope_degrees >= 90.0:
		return {"status":"invalid"}
	var delta: Vector3 = finish-start
	var run: float = Vector2(delta.x,delta.z).length()
	if run <= 0.0001:
		return {"status":"invalid"}
	var slope: float = rad_to_deg(atan2(absf(delta.y),run))
	if slope > max_slope_degrees:
		return {"status":"too_steep","slope_degrees":slope}
	# local z follows the deck, local y faces up. Deck top centerline
	# begins and ends precisely at the supplied endpoints.
	var longitudinal: Vector3 = delta.normalized()
	var lateral: Vector3 = Vector3.UP.cross(longitudinal).normalized()
	var normal: Vector3 = longitudinal.cross(lateral).normalized()
	var basis := Basis(lateral,normal,longitudinal)
	var midpoint: Vector3 = (start+finish)*0.5-normal*thickness*0.5
	return {"status":"ready","transform":Transform3D(basis,midpoint),"size":Vector3(width,thickness,delta.length()),"run":run,"rise":delta.y,"slope_degrees":slope,"start":start,"finish":finish}

static func build(start: Vector3,finish: Vector3,width: float,thickness: float,max_slope_degrees: float = 45.0,material: Material = null,collision: bool = true) -> Node3D:
	var p: Dictionary = plan(start,finish,width,thickness,max_slope_degrees)
	if p["status"] != "ready":
		return null
	var root := Node3D.new()
	root.transform = p["transform"]
	var box := BoxMesh.new()
	box.size = p["size"]
	box.material = material
	var mesh := MeshInstance3D.new()
	mesh.mesh = box
	root.add_child(mesh)
	if collision:
		var body := StaticBody3D.new()
		var shape := BoxShape3D.new()
		shape.size = p["size"]
		var collider := CollisionShape3D.new()
		collider.shape = shape
		body.add_child(collider)
		root.add_child(body)
	return root
