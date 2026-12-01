extends SceneTree
const GraphView = preload("res://runtime/graph_editor_view.gd")
const BrushView = preload("res://runtime/heightfield_brush_view.gd")
var proposals: Array = []

func _initialize() -> void:
	call_deferred("_run")

func _graph(from_id: String, from_port: int, to_id: String, to_port: int, revision: int, remove: bool) -> void:
	proposals.append([from_id, from_port, to_id, to_port, revision, remove])

func _brush(cell: Vector2i, radius: int, delta: int, revision: int) -> void:
	proposals.append([cell, radius, delta, revision])

func _run() -> void:
	var graph := GraphView.new()
	root.add_child(graph)
	graph.connection_proposed.connect(_graph)
	var nodes: Array[Dictionary] = [{"id":"a","position":Vector2.ZERO,"input":false,"output":true},{"id":"b","position":Vector2(200,0),"input":true,"output":false}]
	var edges: Array[Dictionary] = []
	if not graph.configure(nodes, edges, 4):
		quit(1)
		return
	await process_frame
	graph._propose_add(&"GraphItem_1_0", 0, &"GraphItem_1_1", 0)
	graph._propose_add(&"GraphItem_1_1", 0, &"GraphItem_1_0", 0)
	if proposals != [["a",0,"b",0,4,false]] or not graph.get_connection_list().is_empty():
		push_error("Graph proposal failed")
		quit(1)
		return
	if not graph.configure(nodes, edges, 5) or graph.configure(nodes, edges, 4):
		push_error("Graph revision refresh failed")
		quit(1)
		return
	await process_frame
	graph._propose_add(&"GraphItem_1_0", 0, &"GraphItem_1_1", 0)
	graph._propose_add(&"GraphItem_2_0", 0, &"GraphItem_2_1", 0)
	if proposals.size() != 2 or proposals[1] != ["a",0,"b",0,5,false]:
		push_error("Stale graph identity escaped refresh")
		quit(1)
		return
	var brush := BrushView.new()
	root.add_child(brush)
	brush.size = Vector2(200, 200)
	brush.brush_proposed.connect(_brush)
	if not brush.configure(4, 4, PackedInt32Array([0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]), 7):
		quit(1)
		return
	if not brush.propose_at(Vector2(110, 60)) or brush.propose_at(Vector2(200, 20)):
		quit(1)
		return
	if proposals.size() != 3 or proposals[2] != [Vector2i(2,1),1,1,7]:
		push_error("Brush proposal failed")
		quit(1)
		return
	print("DEVTOOLS_WORKSHOP_EDITORS_OK")
	quit(0)
