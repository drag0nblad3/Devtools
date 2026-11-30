extends SceneTree
const Ownership = preload("res://runtime/input_ownership.gd")
const Gesture = preload("res://runtime/gesture_tracker.gd")
func _initialize() -> void:
	var m := Ownership.new()
	var g := Gesture.new(5,100)
	g.down(0,Vector2.ZERO,0)
	var a: int = m.push("menu")
	var b: int = m.push("dialog","consume")
	if m.pop(a) or m.back()["status"] != "consumed" or g.sync(m.generation,1)[0]["kind"] != "cancel" or not g.up(0,Vector2.ZERO,2).is_empty() or m.allows("",0) or not m.pop(b) or m.back()["status"] != "closed":
		quit(1)
		return
	g.down(0,Vector2.ZERO,10)
	if g.up(0,Vector2.ONE,20).back()["kind"] != "tap":
		quit(1)
		return
	g.down(0,Vector2.ZERO,30)
	if g.move(0,Vector2(10,0),40).size() != 2 or g.up(0,Vector2(10,0),50).back()["kind"] != "drag_end":
		quit(1)
		return
	g.down(0,Vector2.ZERO,60)
	if g.up(0,Vector2.ZERO,160)[0]["kind"] != "hold":
		quit(1)
		return
	g.down(0,Vector2.ZERO,170)
	g.down(1,Vector2(10,0),171)
	if g.move(1,Vector2(20,0),172)[0]["scale"] != 2.0 or g.up(1,Vector2(20,0),173).back()["kind"] != "pinch_end" or not g.up(0,Vector2.ZERO,174).is_empty():
		quit(1)
		return
	print("DEVTOOLS_INPUT_OWNERSHIP_OK")
	quit(0)
