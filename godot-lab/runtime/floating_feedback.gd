extends Node3D
## Fixed pool of visual-only Label3D nodes. Local-space analytic rise and
## alpha fade. No automatic gameplay events, hit testing or world projection.
var _slots: Array[Label3D] = []
var _active: Dictionary = {}
var _now: float = 0.0
var _serial: int = 0

func setup(capacity: int = 32, font_size: int = 40, pixel_size: float = 0.01) -> bool:
	if not _slots.is_empty() or capacity < 1 or capacity > 512 or font_size < 8 or font_size > 256 or not is_finite(pixel_size) or pixel_size <= 0.0:
		return false
	for i: int in capacity:
		var label := Label3D.new()
		label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		label.font_size = font_size
		label.pixel_size = pixel_size
		label.outline_size = 4
		label.visible = false
		add_child(label)
		_slots.append(label)
	return true

func advance(now: float) -> bool:
	if not is_finite(now) or now < _now:
		return false
	_now = now
	for i: int in _active.keys():
		var r: Dictionary = _active[i]
		var age: float = now-float(r["start"])
		var fraction := clampf(age/float(r["life"]),0.0,1.0)
		var label := _slots[i]
		if fraction >= 1.0:
			label.hide()
			label.text = ""
			_active.erase(i)
		else:
			var origin: Vector3 = r["origin"]
			var rise: Vector3 = r["rise"]
			label.position = origin+rise*(1.0-(1.0-fraction)*(1.0-fraction))
			var tint: Color = r["tint"]
			tint.a *= minf(1.0,(1.0-fraction)*3.0)
			label.modulate = tint
			var outline := label.outline_modulate
			outline.a = tint.a
			label.outline_modulate = outline
	return true

func emit_text(message: String, origin: Vector3, now: float, tint: Color = Color.WHITE, life: float = 0.8, rise: Vector3 = Vector3(0,0.8,0), priority: int = 0) -> Dictionary:
	if _slots.is_empty() or message.is_empty() or message.length() > 256 or not origin.is_finite() or not rise.is_finite() or not is_finite(now) or now < _now or not is_finite(life) or life <= 0.0 or not is_finite(now+life) or not is_finite(tint.r) or not is_finite(tint.g) or not is_finite(tint.b) or not is_finite(tint.a):
		return {"status":"invalid"}
	advance(now)
	var slot: int = -1
	for i: int in _slots.size():
		if not _active.has(i):
			slot = i
			break
	var evicted: int = -1
	if slot < 0:
		for i: int in _active:
			if slot < 0 or int(_active[i]["priority"]) < int(_active[slot]["priority"]) or (int(_active[i]["priority"]) == int(_active[slot]["priority"]) and int(_active[i]["id"]) < int(_active[slot]["id"])):
				slot = i
		if priority < int(_active[slot]["priority"]):
			return {"status":"rejected"}
		evicted = int(_active[slot]["id"])
	_serial += 1
	_active[slot] = {"id":_serial,"priority":priority,"origin":origin,"rise":rise,"start":now,"life":life,"tint":tint}
	var label := _slots[slot]
	label.text = message
	label.position = origin
	label.modulate = tint
	label.outline_modulate = Color(0,0,0,tint.a)
	label.show()
	return {"status":"emitted","id":_serial,"evicted":evicted}

func active_count() -> int:
	return _active.size()

func clear() -> void:
	_active.clear()
	for label: Label3D in _slots:
		label.hide()
		label.text = ""
