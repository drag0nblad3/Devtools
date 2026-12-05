extends VBoxContainer
## Bounded visual-only messages. Caller owns event identity, text and clock.
## Reuses a fixed number of Labels; does not consume pointer input.
var _labels: Array[Label] = []
var _rows: Array[Dictionary] = []
var _capacity: int = 64
var _window: float = 1.0
var _now: float = 0.0
var _serial: int = 0

func configure(capacity: int = 64, visible_count: int = 6, merge_window: float = 1.0) -> bool:
	if not _labels.is_empty() or capacity < 1 or capacity > 1000 or visible_count < 1 or visible_count > capacity or not is_finite(merge_window) or merge_window < 0:
		return false
	_capacity = capacity
	_window = merge_window
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	for i: int in visible_count:
		var label := Label.new()
		label.mouse_filter = Control.MOUSE_FILTER_IGNORE
		label.hide()
		add_child(label)
		_labels.append(label)
	return true

func _expire(now: float) -> bool:
	if not is_finite(now) or now < _now or _labels.is_empty():
		return false
	_now = now
	for i: int in range(_rows.size()-1,-1,-1):
		if float(_rows[i]["expires"]) <= now:
			_rows.remove_at(i)
	return true

func _higher(a: Dictionary, b: Dictionary) -> bool:
	if a["priority"] != b["priority"]:
		return a["priority"] > b["priority"]
	if a["updated"] != b["updated"]:
		return a["updated"] > b["updated"]
	return a["id"] > b["id"]

func _refresh() -> void:
	_rows.sort_custom(_higher)
	for i: int in _labels.size():
		var label := _labels[i]
		if i >= _rows.size():
			label.hide()
			continue
		var r: Dictionary = _rows[i]
		label.text = str(r["text"]) + (" ×" + str(r["count"]) if int(r["count"]) > 1 else "")
		label.show()

func publish(now: float, key: String, message: String, priority: int = 0, duration: float = 3.0, amount: float = 1.0) -> Dictionary:
	if key.is_empty() or key.length() > 160 or message.is_empty() or message.length() > 2000 or not is_finite(duration) or duration <= 0 or not is_finite(amount) or not is_finite(now+duration) or not _expire(now):
		return {"status":"invalid"}
	for r: Dictionary in _rows:
		if r["key"] == key and now-float(r["updated"]) <= _window:
			if not is_finite(float(r["amount"])+amount):
				_refresh()
				return {"status":"invalid"}
			r["amount"] = float(r["amount"])+amount
			r["count"] = int(r["count"])+1
			r["text"] = message
			r["priority"] = maxi(int(r["priority"]),priority)
			r["updated"] = now
			r["expires"] = maxf(float(r["expires"]),now+duration)
			_refresh()
			return {"status":"merged","id":r["id"]}
	var evicted: int = -1
	if _rows.size() >= _capacity:
		_rows.sort_custom(_higher)
		if priority < int(_rows.back()["priority"]):
			_refresh()
			return {"status":"rejected"}
		evicted = int(_rows.pop_back()["id"])
	_serial += 1
	_rows.append({"id":_serial,"key":key,"text":message,"priority":priority,"count":1,"amount":amount,"updated":now,"expires":now+duration})
	_refresh()
	return {"status":"added","id":_serial,"evicted":evicted}

func advance(now: float) -> bool:
	if not _expire(now):
		return false
	_refresh()
	return true

func snapshot() -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	for i: int in mini(_rows.size(),_labels.size()):
		out.append(_rows[i].duplicate(true))
	return out
