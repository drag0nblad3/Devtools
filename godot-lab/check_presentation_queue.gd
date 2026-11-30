extends SceneTree
const Playback = preload("res://runtime/presentation_queue.gd")
func _initialize() -> void:
	var q := Playback.new(4)
	var entries: Array[Dictionary] = [{"kind":"move","duration":1.0},{"kind":"impact","duration":0.0},{"kind":"settle","duration":0.5}]
	var ids: PackedInt64Array = q.enqueue(entries)
	if ids.size() != 3 or not q.enqueue(entries).is_empty():
		quit(1)
		return
	var a: Dictionary = q.advance(0.25)
	if a["active"]["progress"] != 0.25 or a["events"].size() != 1:
		quit(1)
		return
	q.set_speed(2)
	var b: Dictionary = q.advance(0.5,1)
	if b["completed"] != 1 or b["unused"] != 0.25 or b["events"][0]["kind"] != "finish":
		quit(1)
		return
	var c: Dictionary = q.advance(0.125,3)
	if c["completed"] != 1 or c["active"]["progress"] != 0.5:
		quit(1)
		return
	q.set_speed(0)
	if q.advance(1)["active"]["progress"] != 0.5 or q.advance(0,1,true)["status"] != "complete":
		quit(1)
		return
	q.enqueue(entries)
	if q.cancel().size() != 3 or q.count() != 0:
		quit(1)
		return
	print("DEVTOOLS_PRESENTATION_QUEUE_OK")
	quit(0)
