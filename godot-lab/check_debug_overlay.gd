extends SceneTree
const Overlay = preload("res://runtime/debug_overlay.gd")
func _initialize() -> void:
	var overlay := Overlay.new()
	var segments: Array[Dictionary] = Overlay.path(PackedVector3Array([Vector3.ZERO,Vector3.RIGHT,Vector3.RIGHT,Vector3.ONE]),Color.RED)
	var points: Array[Dictionary] = [{"at":Vector3.ZERO,"radius":0.2,"color":Color.GREEN}]
	var ok: bool = segments.size() == 2 and overlay.configure(2,1) and overlay.publish(0,segments,points)["status"] == "disabled"
	if OS.is_debug_build():
		ok = ok and overlay.enable(true)
		var receipt: Dictionary = overlay.publish(1,segments,points)
		ok = ok and receipt["status"] == "published" and receipt["vertices"] == 10 and overlay.inspect()["vertices"] == 10 and overlay.inspect()["surfaces"] == 1
		var invalid: Array[Dictionary] = [{"a":Vector3.ZERO,"b":Vector3.ZERO}]
		ok = ok and overlay.publish(2,invalid,points)["status"] == "invalid" and overlay.inspect()["revision"] == 1 and overlay.inspect()["vertices"] == 10
		var too_many: Array[Dictionary] = [points[0],points[0]]
		ok = ok and overlay.publish(2,segments,too_many)["status"] == "budget" and overlay.publish(1,segments,points)["status"] == "stale"
		overlay.enable(false)
		ok = ok and overlay.inspect()["surfaces"] == 0 and overlay.enable(true) and overlay.publish(1,segments,points)["status"] == "stale" and overlay.publish(2,[],[])["status"] == "published"
	else:
		ok = ok and not overlay.enable(true)
	overlay.free()
	if not ok:
		push_error("debug overlay contract failed")
		quit(1)
		return
	print("DEVTOOLS_DEBUG_OVERLAY_OK")
	quit(0)
