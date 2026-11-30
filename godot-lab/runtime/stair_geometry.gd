extends RefCounted
## Ascending straight solid treads. Start is lower landing edge; finish is
## upper landing edge. Caller owns slab openings, landings and supports.
static func plan(start: Vector3, finish: Vector3, width: float, max_rise: float, min_tread: float, max_steps: int = 128) -> Dictionary:
	if not start.is_finite() or not finish.is_finite() or start.length() > 1000000.0 or finish.length() > 1000000.0 or not is_finite(width) or width <= 0.0 or width > 10000.0 or not is_finite(max_rise) or max_rise <= 0.0 or not is_finite(min_tread) or min_tread <= 0.0 or max_steps < 1 or max_steps > 256:
		return {"status":"invalid"}
	var delta: Vector3 = finish-start
	var run: float = Vector2(delta.x,delta.z).length()
	if delta.y <= 0.0001 or run <= 0.0001:
		return {"status":"invalid"}
	var needed: float = delta.y/max_rise
	if not is_finite(needed) or needed > max_steps:
		return {"status":"budget"}
	var steps: int = maxi(1,ceili(needed))
	var rise: float = delta.y/steps
	var tread: float = run/steps
	if tread < min_tread:
		return {"status":"too_short","steps":steps,"tread":tread}
	var forward := Vector3(delta.x,0,delta.z).normalized()
	var basis := Basis(Vector3.UP.cross(forward),Vector3.UP,forward)
	var rows: Array[Dictionary] = []
	for i: int in range(steps):
		var top: float = rise*(i+1)
		var at: Vector3 = start+forward*(tread*(i+0.5))
		rows.append({"size":Vector3(width,top,tread),"position":Vector3(0,top*0.5,tread*(i+0.5)),"surface":at+Vector3.UP*top})
	return {"status":"ready","transform":Transform3D(basis,start),"steps":rows,"rise":rise,"tread":tread,"width":width}

static func build(start: Vector3, finish: Vector3, width: float, max_rise: float, min_tread: float, material: Material = null, collision: bool = true, max_steps: int = 128) -> Node3D:
	var p: Dictionary = plan(start,finish,width,max_rise,min_tread,max_steps)
	if p["status"] != "ready":
		return null
	var root := Node3D.new()
	root.transform = p["transform"]
	var body: StaticBody3D
	if collision:
		body = StaticBody3D.new()
		root.add_child(body)
	for row: Dictionary in p["steps"]:
		var box := BoxMesh.new()
		box.size = row["size"]
		box.material = material
		var mesh := MeshInstance3D.new()
		mesh.mesh = box
		root.add_child(mesh)
		mesh.position = row["position"]
		if collision:
			var shape := BoxShape3D.new()
			shape.size = row["size"]
			var collider := CollisionShape3D.new()
			collider.shape = shape
			body.add_child(collider)
			collider.position = row["position"]
	return root
