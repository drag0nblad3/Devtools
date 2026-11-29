extends RefCounted
## Opt-in bounded aggregate timing; never prints per-call logs.
## Keep one instance per thread. Percentiles are over a bounded recent sample ring.
var capacity: int = 256
var enabled: bool = true
var _rows: Dictionary = {}

func begin() -> int:
	return Time.get_ticks_usec() if enabled else -1

func end(label: String, started: int) -> void:
	if not enabled or started < 0:
		return
	var elapsed: float = float(maxi(0, Time.get_ticks_usec() - started)) / 1000.0
	record(label, elapsed)

func record(label: String, ms: float) -> void:
	if not enabled or label.is_empty() or not is_finite(ms) or ms < 0.0 or capacity < 1 or capacity > 65536:
		return
	if not _rows.has(label):
		if _rows.size() >= 128: return
		_rows[label] = {"count": 0, "total": 0.0, "max": 0.0, "recent": [], "cursor": 0}
	var row: Dictionary = _rows[label]
	var samples: Array = row["recent"]
	# If capacity changed, reset the ring but keep lifetime totals.
	if samples.size() > capacity:
		samples.clear()
		row["cursor"] = 0
	row["count"] += 1
	row["total"] += ms
	row["max"] = maxf(row["max"], ms)
	if samples.size() < capacity:
		samples.append(ms)
	else:
		samples[int(row["cursor"])] = ms
	row["cursor"] = (int(row["cursor"]) + 1) % capacity

func report() -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	for label: String in _rows:
		var row: Dictionary = _rows[label]
		var recent: Array = row["recent"].duplicate()
		recent.sort()
		out.append({"label": label, "count": row["count"], "total_ms": row["total"], "mean_ms": float(row["total"]) / int(row["count"]), "max_ms": row["max"], "recent_count": recent.size(), "recent_p50_ms": recent[ceili(recent.size() * 0.5) - 1], "recent_p95_ms": recent[ceili(recent.size() * 0.95) - 1]})
	out.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return float(a["total_ms"]) > float(b["total_ms"]))
	return out

func clear() -> void:
	_rows.clear()
