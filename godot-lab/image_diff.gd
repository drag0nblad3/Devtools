extends RefCounted
## Same-renderer visual parity metrics (not a perceptual similarity model).

static func compare(a: Image, b: Image) -> Dictionary:
	if a == null or b == null or a.is_empty() or b.is_empty() or a.get_size() != b.get_size():
		return {}
	var x := a.duplicate() as Image
	var y := b.duplicate() as Image
	x.convert(Image.FORMAT_RGBA8)
	y.convert(Image.FORMAT_RGBA8)
	var p := x.get_data()
	var q := y.get_data()
	var pixels: int = x.get_width() * x.get_height()
	var changed: int = 0
	var total: float = 0.0
	for i: int in range(0, pixels * 4, 4):
		var r: int = absi(int(p[i]) - int(q[i]))
		var g: int = absi(int(p[i + 1]) - int(q[i + 1]))
		var bl: int = absi(int(p[i + 2]) - int(q[i + 2]))
		total += r + g + bl
		if maxi(r, maxi(g, bl)) > 12:
			changed += 1
	return {"changed_fraction": float(changed) / pixels, "mean_absolute_rgb": total / (pixels * 3.0 * 255.0)}
