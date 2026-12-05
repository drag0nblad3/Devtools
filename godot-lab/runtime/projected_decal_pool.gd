extends Node3D
## Fixed number of Godot Decal nodes. Requires a renderer supporting decals
## (Forward+ or Mobile); compatibility renderer is not a visual fallback.
var _slots: Array[Decal] = []
var _active: Dictionary = {}
var _now: float = 0.0
var _serial: int = 0

func setup(capacity: int = 32) -> bool:
	if not _slots.is_empty() or capacity < 1 or capacity > 512:
		return false
	for i: int in capacity:
		var decal := Decal.new()
		decal.visible = false
		add_child(decal)
		_slots.append(decal)
	return true

func advance(now: float) -> bool:
	if not is_finite(now) or now < _now:
		return false
	_now = now
	for i: int in _active.keys():
		var entry: Dictionary = _active[i]
		if now >= float(entry["expires"]):
			_slots[i].visible = false
			_slots[i].texture_albedo = null
			_active.erase(i)
		else:
			var fade: float = entry["fade"]
			_slots[i].modulate.a = float(entry["alpha"]) * (clampf((float(entry["expires"])-now)/fade,0.0,1.0) if fade > 0.0 else 1.0)
	return true

## All input positions and normals are local to this pool; +Y is outward.
## Caller supplies surface hit, cull mask, textures and lifetime.
func stamp(point: Vector3, normal: Vector3, extent: Vector3, texture: Texture2D, now: float, life: float = 4.0, fade: float = 1.0, priority: int = 0, tint: Color = Color.WHITE, angle: float = 0.0, mask: int = 1048575) -> Dictionary:
	if _slots.is_empty() or not point.is_finite() or not normal.is_finite() or normal.length_squared() < 0.00000001 or not extent.is_finite() or minf(extent.x,minf(extent.y,extent.z)) <= 0.0 or texture == null or not is_finite(now) or now < _now or not is_finite(life) or life <= 0.0 or not is_finite(now+life) or not is_finite(fade) or fade < 0.0 or not is_finite(angle) or not is_finite(tint.r) or not is_finite(tint.g) or not is_finite(tint.b) or not is_finite(tint.a) or mask < 0 or mask > 1048575:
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
	var up := normal.normalized()
	var helper := Vector3.RIGHT if absf(up.y) > 0.9 else Vector3.UP
	var x := (helper-up*helper.dot(up)).normalized().rotated(up,angle)
	var z := x.cross(up).normalized()
	var decal := _slots[slot]
	decal.transform = Transform3D(Basis(x,up,z),point)
	decal.size = extent
	decal.texture_albedo = texture
	decal.cull_mask = mask
	decal.modulate = tint
	decal.visible = true
	_serial += 1
	_active[slot] = {"id":_serial,"priority":priority,"expires":now+life,"fade":minf(fade,life),"alpha":tint.a}
	return {"status":"stamped","id":_serial,"evicted":evicted}

func active_count() -> int:
	return _active.size()

func clear() -> void:
	for decal: Decal in _slots:
		decal.visible = false
		decal.texture_albedo = null
	_active.clear()
