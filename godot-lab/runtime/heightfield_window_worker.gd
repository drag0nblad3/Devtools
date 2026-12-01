extends RefCounted
## Numeric heightfield window kernel. No scene or resource access.
## Header: world width,height, chunk x,y,size, spacing,height scale,UV scale.
## Remaining entries: clipped one-vertex halo, row major.
static func build(input: PackedFloat64Array) -> PackedFloat64Array:
	var empty := PackedFloat64Array()
	if input.size() < 12:
		return empty
	for i: int in range(8):
		if not is_finite(input[i]):
			return empty
	for i: int in range(5):
		if input[i] != floorf(input[i]) or input[i] < 0 or input[i] > 16000000:
			return empty
	var w: int = int(input[0])
	var h: int = int(input[1])
	var cx: int = int(input[2])
	var cy: int = int(input[3])
	var size: int = int(input[4])
	var spacing: float = input[5]
	var height_scale: float = input[6]
	var uv_scale: float = input[7]
	if w < 2 or h < 2 or w*h > 16000000 or size < 1 or size > 256 or cx*size >= w-1 or cy*size >= h-1 or spacing <= 0.0 or height_scale <= 0.0 or uv_scale <= 0.0:
		return empty
	var x0: int = cx*size
	var y0: int = cy*size
	var x1: int = mini(w-1,x0+size)
	var y1: int = mini(h-1,y0+size)
	var left: int = maxi(0,x0-1)
	var top: int = maxi(0,y0-1)
	var stride: int = mini(w-1,x1+1)-left+1
	var window_rows: int = mini(h-1,y1+1)-top+1
	if input.size() != 8+stride*window_rows:
		return empty
	for i: int in range(8,input.size()):
		if not is_finite(input[i]) or input[i] != floorf(input[i]) or input[i] < -2147483648.0 or input[i] > 2147483647.0:
			return empty
	var columns: int = x1-x0+1
	var rows: int = y1-y0+1
	var out := PackedFloat64Array()
	out.resize(2+8*columns*rows)
	out[0] = columns
	out[1] = rows
	var k: int = 2
	for y: int in range(y0,y1+1):
		for x: int in range(x0,x1+1):
			var l: int = maxi(0,x-1)
			var r: int = mini(w-1,x+1)
			var t: int = maxi(0,y-1)
			var b: int = mini(h-1,y+1)
			var dx: float = (input[8+(y-top)*stride+r-left]-input[8+(y-top)*stride+l-left])*height_scale/((r-l)*spacing)
			var dz: float = (input[8+(b-top)*stride+x-left]-input[8+(t-top)*stride+x-left])*height_scale/((b-t)*spacing)
			var n: float = sqrt(dx*dx+1.0+dz*dz)
			if not is_finite(n):
				return empty
			out[k] = x*spacing
			out[k+1] = input[8+(y-top)*stride+x-left]*height_scale
			out[k+2] = y*spacing
			out[k+3] = -dx/n
			out[k+4] = 1.0/n
			out[k+5] = -dz/n
			out[k+6] = x*spacing/uv_scale
			out[k+7] = y*spacing/uv_scale
			k += 8
	return out
