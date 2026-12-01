extends GraphEdit
## Presentation-only graph surface. The consumer owns node/edge authority.
signal connection_proposed(from_id: String, from_port: int, to_id: String, to_port: int, revision: int, remove: bool)

var _revision: int = 0
var _generation: int = 0
var _logical_by_node: Dictionary = {}
var _nodes_by_logical: Dictionary = {}

func _ready() -> void:
	connection_request.connect(_propose_add)
	disconnection_request.connect(_propose_remove)

func configure(nodes: Array[Dictionary], edges: Array[Dictionary], revision: int) -> bool:
	if revision < _revision or nodes.size() > 1000 or edges.size() > 10000:
		return false
	var specs: Dictionary = {}
	for spec: Dictionary in nodes:
		if not spec.get("id") is String:
			return false
		var id: String = spec["id"]
		if id.is_empty() or specs.has(id) or not spec.get("position") is Vector2:
			return false
		var position_value: Vector2 = spec["position"]
		if not position_value.is_finite() or not spec.get("input") is bool or not spec.get("output") is bool:
			return false
		specs[id] = spec
	var seen: Dictionary = {}
	for edge: Dictionary in edges:
		if not edge.get("from") is String or not edge.get("to") is String:
			return false
		var source: String = edge["from"]
		var target: String = edge["to"]
		var key: String = JSON.stringify([source, target])
		if source == target or not specs.has(source) or not specs.has(target) or seen.has(key):
			return false
		if not specs[source]["output"] or not specs[target]["input"]:
			return false
		seen[key] = true
	clear_connections()
	for old: GraphNode in _nodes_by_logical.values():
		remove_child(old)
		old.queue_free()
	_logical_by_node.clear()
	_nodes_by_logical.clear()
	_revision = revision
	_generation += 1
	var serial: int = 0
	for id: String in specs:
		var spec: Dictionary = specs[id]
		var node := GraphNode.new()
		node.name = "GraphItem_%d_%d" % [_generation, serial]
		serial += 1
		node.title = str(spec.get("label", id))
		var label := Label.new()
		label.text = str(spec.get("label", id))
		node.add_child(label)
		node.set_slot(0, spec["input"], 0, Color.WHITE, spec["output"], 0, Color.WHITE)
		add_child(node)
		node.position_offset = spec["position"]
		_nodes_by_logical[id] = node
		_logical_by_node[node.name] = id
	for edge: Dictionary in edges:
		var source: GraphNode = _nodes_by_logical[str(edge["from"])]
		var target: GraphNode = _nodes_by_logical[str(edge["to"])]
		connect_node(source.name, 0, target.name, 0)
	return true

func _propose_add(from_node: StringName, from_port: int, to_node: StringName, to_port: int) -> void:
	_propose(from_node, from_port, to_node, to_port, false)

func _propose_remove(from_node: StringName, from_port: int, to_node: StringName, to_port: int) -> void:
	_propose(from_node, from_port, to_node, to_port, true)

func _propose(from_node: StringName, from_port: int, to_node: StringName, to_port: int, remove: bool) -> void:
	if not _logical_by_node.has(from_node) or not _logical_by_node.has(to_node) or from_node == to_node or from_port != 0 or to_port != 0:
		return
	var source: GraphNode = _nodes_by_logical[_logical_by_node[from_node]]
	var target: GraphNode = _nodes_by_logical[_logical_by_node[to_node]]
	if source.get_output_port_count() != 1 or target.get_input_port_count() != 1:
		return
	if is_node_connected(from_node, from_port, to_node, to_port) != remove:
		return
	connection_proposed.emit(_logical_by_node[from_node], from_port, _logical_by_node[to_node], to_port, _revision, remove)
