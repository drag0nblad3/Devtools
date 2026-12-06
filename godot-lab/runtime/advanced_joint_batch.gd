extends RefCounted
## Retained bindings and normalized immutable configuration. Per-frame targets
## are staged as an atomic input batch. Every active joint is still driven.
## Sleep/LOD representation changes must be consumer-authorized elsewhere.
const Drive = preload("res://runtime/advanced_hinge_drive.gd")
var _rows: Array[Dictionary] = []
var _targets := PackedFloat64Array()
var _revision: int = -1

func bind(rows: Array) -> bool:
	if not _rows.is_empty() or rows.is_empty() or rows.size()>4096:
		return false
	var staged: Array[Dictionary] = []
	var seen: Dictionary = {}
	for r: Variant in rows:
		if not r is Dictionary or not r.get("id") is String or String(r["id"]).is_empty() or seen.has(r["id"]) or not r.get("parent") is RigidBody3D or not r.get("child") is RigidBody3D:
			return false
		var parent: RigidBody3D = r["parent"]
		var child: RigidBody3D = r["child"]
		if not is_instance_valid(parent) or not is_instance_valid(child) or parent==child or child.freeze:
			return false
		for k: String in ["axis","parent_ref","child_ref"]:
			if not r.get(k) is Vector3 or not Vector3(r[k]).is_finite() or Vector3(r[k]).length_squared()<0.000001:
				return false
		for k: String in ["lower","upper","cap","kp","kd"]:
			var x: Variant = r.get(k)
			if not (x is float or x is int) or not is_finite(float(x)) or absf(float(x))>1.0e6:
				return false
		if float(r["lower"])>=float(r["upper"]) or float(r["lower"])< -PI or float(r["upper"])>PI or float(r["cap"])<0.0 or float(r["kp"])<0.0 or float(r["kd"])<0.0:
			return false
		seen[r["id"]] = true
		var row: Dictionary = r.duplicate()
		row["axis"] = Vector3(r["axis"]).normalized()
		staged.append(row)
	_rows = staged
	_targets.resize(_rows.size())
	return true

func set_targets(targets: PackedFloat64Array, revision: int) -> bool:
	if _rows.is_empty() or targets.size()!=_rows.size() or revision<0 or revision<=_revision:
		return false
	for v: float in targets:
		if not is_finite(v) or absf(v)>1.0e6:
			return false
	_targets = targets.duplicate()
	_revision = revision
	return true

func drive_all() -> Dictionary:
	if _revision<0:
		return {"status":"unbound"}
	# Measure all bindings before issuing any torque. No partial application
	# if a body has disappeared or a reference frame is degenerate.
	var readings: Array[Dictionary] = []
	for r: Dictionary in _rows:
		var parent: Variant = r["parent"]
		var child: Variant = r["child"]
		if not is_instance_valid(parent) or not is_instance_valid(child) or child.freeze:
			return {"status":"invalid_binding"}
		var reading: Dictionary = Drive.measure(parent,child,r["axis"],r["parent_ref"],r["child_ref"])
		if reading["status"]!="complete":
			return {"status":"invalid_binding"}
		readings.append(reading)
	var peak: float = 0.0
	var checksum: float = 0.0
	for i: int in range(_rows.size()):
		var r: Dictionary = _rows[i]
		var m: Dictionary = readings[i]
		var angle: float = m["angle"]
		var speed: float = m["speed"]
		var lower: float = r["lower"]
		var upper: float = r["upper"]
		var kp: float = r["kp"]
		var kd: float = r["kd"]
		var goal: float = clampf(_targets[i],lower,upper)
		var torque: float = kp*(goal-angle)-kd*speed
		if angle<=lower:
			torque = maxf(0.0,maxf(torque,kp*(lower-angle)-kd*minf(speed,0.0)))
		if angle>=upper:
			torque = minf(0.0,minf(torque,kp*(upper-angle)-kd*maxf(speed,0.0)))
		torque = clampf(torque,-float(r["cap"]),float(r["cap"]))
		var applied: Vector3 = m["axis"]*torque
		var child: RigidBody3D = r["child"]
		var parent: RigidBody3D = r["parent"]
		child.apply_torque(applied)
		if not parent.freeze:
			parent.apply_torque(-applied)
		peak = maxf(peak,absf(torque))
		checksum += torque
	return {"status":"complete","joints":_rows.size(),"peak_torque":peak,"checksum":checksum,"revision":_revision}
