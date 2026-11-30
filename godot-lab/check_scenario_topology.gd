extends SceneTree
const Topology = preload("res://runtime/scenario_topology.gd")
func _initialize() -> void:
	for seed_value: int in range(100):
		var g: Dictionary = Topology.generate(12,8,40,4,seed_value)
		var adj: Dictionary = Topology.index(g)
		if g != Topology.generate(12,8,40,4,seed_value) or adj.size() != 40 or g["edges"].size() != 39+g["loops"]:
			quit(1)
			return
		var anchors: Array[int] = [g["start"]]
		var p: Dictionary = Topology.place(g,4,3,anchors,anchors,seed_value)
		var selected: Array[int] = anchors.duplicate()
		selected.append_array(p["selected"])
		for i: int in range(selected.size()):
			var d: Dictionary = Topology.distances(adj,selected[i])
			for j: int in range(i+1,selected.size()):
				if d[selected[j]] < 3:
					quit(1)
					return
	var line: Dictionary = Topology.generate(4,1,4,1,1)
	if line["status"] != "loop_shortfall" or Topology.place(line,4,5,[],[],1)["status"] != "shortfall" or Topology.place(line,2,1,[],[],1,0)["status"] != "budget":
		quit(1)
		return
	print("DEVTOOLS_SCENARIO_TOPOLOGY_OK seeds=100")
	quit(0)
