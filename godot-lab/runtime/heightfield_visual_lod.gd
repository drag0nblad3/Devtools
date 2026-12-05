extends RefCounted
## Render-only LOD, identical perimeter lattice to source. Full collision
## remains owned by the caller. Trusted source is a regular heightfield.
static func build(source: ArrayMesh, columns: int, rows: int, step: int) -> ArrayMesh:
	if source == null or source.get_surface_count() != 1 or columns < 2 or rows < 2 or columns > 257 or rows > 257 or step < 1 or step > 512:
		return null
	if step == 1:
		return source
	var arrays: Array = source.surface_get_arrays(0)
	var vertices: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
	var normals: PackedVector3Array = arrays[Mesh.ARRAY_NORMAL]
	var uv: PackedVector2Array = arrays[Mesh.ARRAY_TEX_UV]
	if vertices.size() != columns*rows or normals.size() != vertices.size() or uv.size() != vertices.size():
		return null
	var indices := PackedInt32Array()
	for y0: int in range(0,rows-1,step):
		for x0: int in range(0,columns-1,step):
			var x1: int = mini(columns-1,x0+step)
			var y1: int = mini(rows-1,y0+step)
			var a: int = y0*columns+x0
			var b: int = y0*columns+x1
			var d: int = y1*columns+x0
			var e: int = y1*columns+x1
			if x1-x0 == 1 and y1-y0 == 1:
				indices.append_array(PackedInt32Array([a,b,d,b,e,d]))
				continue
			var ring := PackedInt32Array([a])
			if x0 == 0:
				for y: int in range(y0+1,y1):
					ring.append(y*columns+x0)
			ring.append(d)
			if y1 == rows-1:
				for x: int in range(x0+1,x1):
					ring.append(y1*columns+x)
			ring.append(e)
			if x1 == columns-1:
				for y: int in range(y1-1,y0,-1):
					ring.append(y*columns+x1)
			ring.append(b)
			if y0 == 0:
				for x: int in range(x1-1,x0,-1):
					ring.append(y0*columns+x)
			var cx: float = (x0+x1)*0.5
			var cy: float = (y0+y1)*0.5
			var l: int = floori(cx)
			var r: int = ceili(cx)
			var t: int = floori(cy)
			var v: int = ceili(cy)
			var fx: float = cx-l
			var fy: float = cy-t
			var tl: int = t*columns+l
			var tr: int = t*columns+r
			var bl: int = v*columns+l
			var br: int = v*columns+r
			var center: int = vertices.size()
			vertices.append(vertices[tl].lerp(vertices[tr],fx).lerp(vertices[bl].lerp(vertices[br],fx),fy))
			normals.append(normals[tl].lerp(normals[tr],fx).lerp(normals[bl].lerp(normals[br],fx),fy).normalized())
			uv.append(uv[tl].lerp(uv[tr],fx).lerp(uv[bl].lerp(uv[br],fx),fy))
			for i: int in range(ring.size()):
				indices.append_array(PackedInt32Array([center,ring[(i+1)%ring.size()],ring[i]]))
	# Compact unused source vertices; preserve exact attributes on retained ones.
	var remap: Dictionary = {}
	var pos := PackedVector3Array()
	var norm := PackedVector3Array()
	var tex := PackedVector2Array()
	for i: int in range(indices.size()):
		var old: int = indices[i]
		if not remap.has(old):
			remap[old] = pos.size()
			pos.append(vertices[old])
			norm.append(normals[old])
			tex.append(uv[old])
		indices[i] = remap[old]
	var result := ArrayMesh.new()
	var output: Array = []
	output.resize(Mesh.ARRAY_MAX)
	output[Mesh.ARRAY_VERTEX] = pos
	output[Mesh.ARRAY_NORMAL] = norm
	output[Mesh.ARRAY_TEX_UV] = tex
	output[Mesh.ARRAY_INDEX] = indices
	result.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,output)
	result.surface_set_material(0,source.surface_get_material(0))
	return result

## Conservative per-tile vertical error envelope, cached by callers if needed.
static func errors(source: ArrayMesh,columns: int,rows: int) -> Dictionary:
	if source == null or source.get_surface_count()!=1 or columns<2 or rows<2 or columns>257 or rows>257:
		return {}
	var vertices: PackedVector3Array = source.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]
	if vertices.size()!=columns*rows:
		return {}
	var result: Dictionary = {1:0.0}
	for step: int in [2,4,8,16,32]:
		var maximum: float = 0.0
		for y: int in range(0,rows-1,step):
			for x: int in range(0,columns-1,step):
				var lo: float = INF
				var hi: float = -INF
				for j: int in range(y,mini(rows-1,y+step)+1):
					for i: int in range(x,mini(columns-1,x+step)+1):
						var value: float = vertices[j*columns+i].y
						lo = minf(lo,value)
						hi = maxf(hi,value)
				maximum = maxf(maximum,hi-lo)
		result[step] = maximum
	return result

static func choose(error: Dictionary,distance: float,focal_pixels: float,max_pixels: float,previous: int = 1) -> int:
	if not error.has(1) or not is_finite(distance) or distance < 0.0 or not is_finite(focal_pixels) or focal_pixels <= 0.0 or not is_finite(max_pixels) or max_pixels <= 0.0:
		return -1
	if distance == 0.0:
		return 1
	var best: int = 1
	for step: int in error:
		var projected: float = float(error[step])*focal_pixels/distance
		if projected <= max_pixels*(0.8 if step>previous else 1.0):
			best = maxi(best,step)
	return best
