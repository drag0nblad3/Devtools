extends RefCounted
## Consumer chooses ownership/hit test; this adapter handles native event normalization.
const Ownership = preload("res://runtime/input_ownership.gd")
const Gestures = preload("res://runtime/gesture_tracker.gd")
var ownership := Ownership.new()
var gestures := Gestures.new()
var _captured: String = ""
var _generation: int = -1
var _touches: Dictionary = {}
var _mouse: bool = false

func _sync(now: float) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	if _generation != ownership.generation:
		for receipt: Dictionary in gestures.sync(ownership.generation,now):
			receipt["owner"] = _captured
			out.append(receipt)
		for id: int in _touches:
			_touches[id] = false
		_mouse = false
		_generation = ownership.generation
		# Existing physical fingers remain tracked but are not forwarded after
		# ownership changes. Do not promote a held touch into a new gesture.
		_captured = ownership.owner()
	return out

func _tag(out: Array[Dictionary], receipts: Array[Dictionary]) -> void:
	for receipt: Dictionary in receipts:
		receipt["owner"] = _captured
		out.append(receipt)

func cancel(now: float) -> Array[Dictionary]:
	var out: Array[Dictionary] = _sync(now)
	_tag(out,gestures.cancel(now))
	for id: int in _touches:
		_touches[id] = false
	_mouse = false
	return out

func advance(now: float) -> Array[Dictionary]:
	var out: Array[Dictionary] = _sync(now)
	_tag(out,gestures.advance(now))
	return out

func route(event: InputEvent, owner: String, now: float, logical_scale: Vector2 = Vector2.ONE) -> Dictionary:
	var out: Array[Dictionary] = _sync(now)
	if not logical_scale.is_finite() or logical_scale.x <= 0 or logical_scale.y <= 0:
		return {"handled":false,"events":out}
	var allowed: bool = ownership.allows(owner,_generation)
	# Ignore emulated mouse events from touch (avoid duplicate taps).
	if event is InputEventMouse and event.device == InputEvent.DEVICE_ID_EMULATION:
		return {"handled":true,"events":out}
	if event is InputEventScreenTouch:
		var touch := event as InputEventScreenTouch
		if touch.canceled:
			out.append_array(cancel(now))
			_touches.erase(touch.index)
			return {"handled":true,"events":out}
		if touch.pressed:
			if _touches.has(touch.index):
				return {"handled":true,"events":out}
			if _touches.size() >= 32:
				return {"handled":true,"events":out}
			# A held pointer from another generation blocks a fresh gesture
			# until the old sequence is fully released.
			var accept: bool = allowed and not _mouse
			for active: bool in _touches.values():
				if not active:
					accept = false
			_touches[touch.index] = accept
			if accept:
				_tag(out,gestures.down(touch.index,touch.position*logical_scale,now))
		else:
			if _touches.get(touch.index,false):
				if allowed:
					_tag(out,gestures.up(touch.index,touch.position*logical_scale,now))
				else:
					out.append_array(cancel(now))
			_touches.erase(touch.index)
		return {"handled":true,"events":out}
	if event is InputEventScreenDrag:
		var drag := event as InputEventScreenDrag
		if _touches.get(drag.index,false):
			if allowed:
				_tag(out,gestures.move(drag.index,drag.position*logical_scale,now))
			else:
				out.append_array(cancel(now))
		return {"handled":true,"events":out}
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			if allowed and _touches.is_empty() and not _mouse:
				_mouse = true
				_tag(out,gestures.down(-1,event.position*logical_scale,now))
		else:
			if _mouse:
				if allowed:
					_tag(out,gestures.up(-1,event.position*logical_scale,now))
				else:
					out.append_array(cancel(now))
			_mouse = false
		return {"handled":true,"events":out}
	if event is InputEventMouseMotion and _mouse:
		if allowed:
			_tag(out,gestures.move(-1,event.position*logical_scale,now))
		else:
			out.append_array(cancel(now))
		return {"handled":true,"events":out}
	return {"handled":false,"events":out}
