extends RefCounted
## Main-thread conversion of explicit labelled integer cells to box geometry.
## No gameplay rules or navigation authority. Coordinate convention: x/z floor.
static func regions(width: int,height: int,cells: PackedInt32Array) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	if width < 1 or height < 1 or width > 2000000 or height > 2000000 or width*height > 2000000 or cells.size() != width*height:
		return out
	for value: int in cells:
		if value < 0 or value > 65535:
			return out
	var used := PackedByteArray()
	used.resize(cells.size())
	for y: int in range(height):
		for x: int in range(width):
			var index: int = y*width+x
			var kind: int = cells[index]
			if kind == 0 or used[index] != 0:
				continue
			var w: int = 1
			var h: int = 1
			while x+w < width and used[index+w] == 0 and cells[index+w] == kind:
				w += 1
			while y+h < height:
				var good: bool = true
				for k: int in range(w):
					var j: int = (y+h)*width+x+k
					if used[j] != 0 or cells[j] != kind:
						good = false
						break
				if not good:
					break
				h += 1
			for j: int in range(y,y+h):
				for k: int in range(x,x+w):
					used[j*width+k] = 1
			out.append({"kind":kind,"rect":Rect2i(x,y,w,h)})
	return out

static func boundary_walls(width: int,height: int,floor: PackedInt32Array,corners: bool = true) -> PackedInt32Array:
	var result := PackedInt32Array()
	if width < 1 or height < 1 or width > 2000000 or height > 2000000 or width*height > 2000000 or floor.size() != width*height:
		return result
	for value: int in floor:
		if value not in [0,1]:
			return result
	result.resize(floor.size())
	for y: int in range(height):
		for x: int in range(width):
			if floor[y*width+x] != 0:
				continue
			var found: bool = false
			for j: int in range(-1,2):
				if found: break
				for i: int in range(-1,2):
					if (i == 0 and j == 0) or (not corners and i != 0 and j != 0) or x+i < 0 or x+i >= width or y+j < 0 or y+j >= height:
						continue
					if floor[(y+j)*width+x+i] == 1:
						found = true
						break
			result[y*width+x] = 1 if found else 0
	return result

## Detached Node3D with box meshes and optional static collision body.
## Caller assigns layer/mask, transforms, materials, navigation and ownership.
static func build_boxes(rows: Array[Dictionary],cell_size: float,base_y: float,height: float,materials: Dictionary = {},collision: bool = true,max_boxes: int = 4096) -> Node3D:
	if not is_finite(cell_size) or cell_size <= 0.0 or cell_size > 10000.0 or not is_finite(base_y) or absf(base_y) > 10000000.0 or not is_finite(height) or height <= 0.0 or height > 10000000.0 or max_boxes < 1 or max_boxes > 10000 or rows.size() > max_boxes:
		return null
	for row: Dictionary in rows:
		if not row.get("kind") is int or row["kind"] < 1 or row["kind"] > 65535 or not row.get("rect") is Rect2i:
			return null
		var rect: Rect2i = row["rect"]
		if rect.position.x < -2000000 or rect.position.y < -2000000 or rect.position.x > 2000000 or rect.position.y > 2000000 or rect.size.x < 1 or rect.size.y < 1 or rect.size.x > 2000000 or rect.size.y > 2000000:
			return null
		if materials.has(row["kind"]) and not materials[row["kind"]] is Material:
			return null
	var root := Node3D.new()
	var body: StaticBody3D
	if collision:
		body = StaticBody3D.new()
		root.add_child(body)
	for row: Dictionary in rows:
		var rect: Rect2i = row["rect"]
		var size := Vector3(rect.size.x*cell_size,height,rect.size.y*cell_size)
		var pos := Vector3((rect.position.x+rect.size.x*0.5)*cell_size,base_y+height*0.5,(rect.position.y+rect.size.y*0.5)*cell_size)
		var mesh := BoxMesh.new()
		mesh.size = size
		if materials.has(row["kind"]):
			mesh.material = materials[row["kind"]]
		var instance := MeshInstance3D.new()
		instance.mesh = mesh
		root.add_child(instance)
		instance.position = pos
		if collision:
			var shape := BoxShape3D.new()
			shape.size = size
			var collider := CollisionShape3D.new()
			collider.shape = shape
			body.add_child(collider)
			collider.position = pos
	return root
