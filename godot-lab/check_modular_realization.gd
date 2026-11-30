extends SceneTree
const Modules = preload("res://runtime/modular_realization.gd")

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var args: PackedStringArray = OS.get_cmdline_user_args()
	var identity: Array = [[1,0,0],[0,1,0],[0,0,1]]
	var manifest: Dictionary = {"status":"complete","parts":[{"id":"root","part":"block","parent":null,"basis":identity,"position":[0,0,0]},{"id":"a","part":"block","parent":"root","basis":identity,"position":[0,0,1]},{"id":"b","part":"block","parent":"a","basis":identity,"position":[0,0,2]}]}
	if args.size() == 1:
		var value: Variant = JSON.parse_string(FileAccess.get_file_as_string(args[0]))
		if not value is Dictionary:
			quit(1)
			return
		manifest = value
	elif args.size() != 0:
		quit(1)
		return
	var bad: Dictionary = manifest.duplicate(true)
	bad["parts"][0]["basis"][0] = [2,0,0]
	if Modules.build(bad)["status"] != "invalid" or Modules.build(manifest,1)["status"] != "invalid":
		quit(1)
		return
	var built: Dictionary = Modules.build(manifest)
	if built["status"] != "complete":
		push_error("modular pivot manifest rejected")
		quit(1)
		return
	var node: Node3D = built["root"]
	var pivots: Dictionary = built["pivots"]
	root.add_child(node)
	var ok: bool = true
	for row: Dictionary in manifest["parts"]:
		var pivot: Node3D = pivots[row["id"]]
		var expected := Vector3(row["position"][0],row["position"][1],row["position"][2])
		var axes: Array = row["basis"]
		var basis := Basis(Vector3(axes[0][0],axes[0][1],axes[0][2]),Vector3(axes[1][0],axes[1][1],axes[1][2]),Vector3(axes[2][0],axes[2][1],axes[2][2]))
		if pivot.global_position.distance_to(expected) > 0.0001 or not pivot.global_basis.is_equal_approx(basis) or pivot.get_meta("module_part") != row["part"]:
			ok = false
			break
		if row["parent"] != null and pivot.get_parent() != pivots[row["parent"]]:
			ok = false
			break
	var b: Node3D = pivots["b"]
	var before: Vector3 = b.global_position
	var a: Node3D = pivots["a"]
	a.position += Vector3.UP
	ok = ok and b.global_position.distance_to(before+Vector3.UP) < 0.0001
	node.free()
	if not ok:
		push_error("modular pivot world/local alignment mismatch")
		quit(1)
		return
	print("DEVTOOLS_MODULAR_REALIZATION_OK parts=",manifest["parts"].size())
	quit(0)
