extends RefCounted
const Realization = preload("res://runtime/voxel_realization.gd")
## Main-thread only: reuse existing validated mesh/collision realization.
## A successful empty chunk stages an empty root. Failed/budget results
## must leave previously published resources in place.
static func stage(data: PackedFloat64Array,palette: Dictionary = {},collision: bool = true,scale_factor: float = 1.0) -> Node3D:
	if data.is_empty() or data[0]!=1 or (data.size()-1)%13!=0 or data.size()>1950001:
		return null
	var vertices: Array = []
	var faces: Array = []
	var materials: Array = []
	for i: int in range(1,data.size(),13):
		var start: int = vertices.size()
		for j: int in range(4):
			var k: int = i+1+j*3
			vertices.append([data[k],data[k+1],data[k+2]])
		faces.append_array([[start,start+1,start+2],[start,start+2,start+3]])
		materials.append_array([data[i],data[i]])
	return Realization.build({"vertices":vertices,"faces":faces,"materials":materials},palette,collision,scale_factor)
