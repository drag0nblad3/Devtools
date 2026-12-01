extends RefCounted
## Detached numeric block-window kernel. Header origin xyz, core size xyz,
## max quads, then one-cell halo materials (x fastest). Output is a flat
## array: status (1 complete, 0 budget, -1 invalid), then material + 12
## coordinates per quad. Worker never constructs Resources.
static func build(input: PackedFloat64Array) -> PackedFloat64Array:
	if input.size()<7:
		return PackedFloat64Array([-1])
	for i: int in range(7):
		if not is_finite(input[i]) or input[i]!=floorf(input[i]) or absf(input[i])>1000000:
			return PackedFloat64Array([-1])
	var origin := Vector3i(int(input[0]),int(input[1]),int(input[2]))
	var size := Vector3i(int(input[3]),int(input[4]),int(input[5]))
	var max_quads: int = int(input[6])
	if size.x<1 or size.y<1 or size.z<1 or size.x>64 or size.y>64 or size.z>64 or max_quads<0 or max_quads>150000:
		return PackedFloat64Array([-1])
	var w: int = size.x+2
	var h: int = size.y+2
	if input.size()!=7+w*h*(size.z+2):
		return PackedFloat64Array([-1])
	for i: int in range(7,input.size()):
		if not is_finite(input[i]) or input[i]!=floorf(input[i]) or input[i]<0 or input[i]>2147483647:
			return PackedFloat64Array([-1])
	var directions: Array[Vector3i] = [Vector3i(1,0,0),Vector3i(-1,0,0),Vector3i(0,1,0),Vector3i(0,-1,0),Vector3i(0,0,1),Vector3i(0,0,-1)]
	var corners: Array = [
		[Vector3i(1,0,0),Vector3i(1,1,0),Vector3i(1,1,1),Vector3i(1,0,1)],
		[Vector3i(0,0,0),Vector3i(0,0,1),Vector3i(0,1,1),Vector3i(0,1,0)],
		[Vector3i(0,1,0),Vector3i(0,1,1),Vector3i(1,1,1),Vector3i(1,1,0)],
		[Vector3i(0,0,0),Vector3i(1,0,0),Vector3i(1,0,1),Vector3i(0,0,1)],
		[Vector3i(0,0,1),Vector3i(1,0,1),Vector3i(1,1,1),Vector3i(0,1,1)],
		[Vector3i(0,0,0),Vector3i(0,1,0),Vector3i(1,1,0),Vector3i(1,0,0)]
	]
	var out := PackedFloat64Array([1])
	var quads: int = 0
	for z: int in range(size.z):
		for y: int in range(size.y):
			for x: int in range(size.x):
				var center: int = 7+((z+1)*h+y+1)*w+x+1
				var material: float = input[center]
				if material==0:
					continue
				for side: int in range(6):
					var d: Vector3i = directions[side]
					if input[center+d.x+d.y*w+d.z*w*h]!=0:
						continue
					if quads>=max_quads:
						return PackedFloat64Array([0])
					quads+=1
					out.append(material)
					for corner: Vector3i in corners[side]:
						var p: Vector3i = origin+Vector3i(x,y,z)+corner
						out.append_array(PackedFloat64Array([p.x,p.y,p.z]))
	return out
