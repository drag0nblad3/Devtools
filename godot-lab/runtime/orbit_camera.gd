extends RefCounted
## World-space Y-up camera target. Scene collision remains caller authority.
const Spring = preload("res://runtime/spring_motion.gd")
const Queries = preload("res://runtime/physics_queries.gd")
var _bounds: AABB
var _minimum: float = 1.0
var _maximum: float = 100.0
var _pitch_min: float = 0.1
var _pitch_max: float = 1.5
var _omega: float = 12.0
var _target: Vector3 = Vector3.ZERO
var _focus: Vector3 = Vector3.ZERO
var _velocity: Vector3 = Vector3.ZERO
var _goal: Vector3 = Vector3(0,0.8,10)
var _angles: Vector3 = Vector3(0,0.8,10)
var _angular_velocity: Vector3 = Vector3.ZERO
var _configured: bool = false

func configure(bounds: AABB, focus: Vector3, yaw: float, pitch: float, distance: float, min_distance: float = 1.0, max_distance: float = 100.0, min_pitch: float = 0.1, max_pitch: float = 1.5, omega: float = 12.0) -> bool:
	if not bounds.position.is_finite() or not bounds.size.is_finite() or not bounds.end.is_finite() or minf(bounds.size.x,minf(bounds.size.y,bounds.size.z)) < 0.0 or not focus.is_finite() or not is_finite(yaw) or not is_finite(pitch) or not is_finite(distance) or not is_finite(min_distance) or not is_finite(max_distance) or not is_finite(min_pitch) or not is_finite(max_pitch) or not is_finite(omega) or min_distance <= 0.0 or max_distance < min_distance or min_pitch <= -PI*0.5 or max_pitch >= PI*0.5 or min_pitch > max_pitch or omega <= 0.0 or omega > 1000.0:
		return false
	_bounds = bounds
	_minimum = min_distance
	_maximum = max_distance
	_pitch_min = min_pitch
	_pitch_max = max_pitch
	_omega = omega
	_target = _clamp_focus(focus)
	_goal = Vector3(wrapf(yaw,-PI,PI),clampf(pitch,_pitch_min,_pitch_max),clampf(distance,_minimum,_maximum))
	_configured = true
	snap()
	return true

func _clamp_focus(p: Vector3) -> Vector3:
	return p.clamp(_bounds.position,_bounds.end)

func focus_on(p: Vector3) -> bool:
	if not _configured or not p.is_finite():
		return false
	_target = _clamp_focus(p)
	return true

func orbit(delta_yaw: float, delta_pitch: float) -> bool:
	if not _configured or not is_finite(delta_yaw) or not is_finite(delta_pitch):
		return false
	_goal.x = _angles.x+wrapf(_goal.x+wrapf(delta_yaw,-PI,PI)-_angles.x,-PI,PI)
	_goal.y = clampf(_goal.y+delta_pitch,_pitch_min,_pitch_max)
	return true

func pan(delta: Vector2) -> bool:
	if not _configured or not delta.is_finite():
		return false
	var right := Vector3(cos(_goal.x),0,-sin(_goal.x))
	var forward := Vector3(sin(_goal.x),0,cos(_goal.x))
	return focus_on(_target+right*delta.x+forward*delta.y)

func zoom(scale: float) -> bool:
	if not _configured or not is_finite(scale) or scale <= 0.0:
		return false
	_goal.z = clampf(_goal.z/scale,_minimum,_maximum)
	return true

func frame_box(box: AABB, vertical_fov: float, aspect: float, padding: float = 1.1) -> bool:
	if not _configured or not box.position.is_finite() or not box.size.is_finite() or minf(box.size.x,minf(box.size.y,box.size.z)) < 0.0 or not is_finite(vertical_fov) or vertical_fov <= 0.0 or vertical_fov >= PI or not is_finite(aspect) or aspect <= 0.0 or not is_finite(padding) or padding < 1.0:
		return false
	# Conservative sphere fit for perspective projection. Uses constrained focus,
	# so the radius includes any offset from the desired box center.
	var center: Vector3 = box.get_center()
	var target: Vector3 = _clamp_focus(center)
	var radius: float = box.size.length()*0.5+center.distance_to(target)
	var half: float = minf(vertical_fov*0.5,atan(tan(vertical_fov*0.5)*aspect))
	var desired: float = radius*padding/sin(half)
	if not is_finite(desired):
		return false
	_target = target
	_goal.z = clampf(desired,_minimum,_maximum)
	return desired <= _maximum

func snap() -> void:
	_focus = _target
	_angles = _goal
	_velocity = Vector3.ZERO
	_angular_velocity = Vector3.ZERO

func advance(dt: float) -> bool:
	if not _configured or not is_finite(dt) or dt < 0.0 or dt > 10.0:
		return false
	var f: Dictionary = Spring.vector(_focus,_velocity,_target,_omega,dt)
	var a: Dictionary = Spring.vector(_angles,_angular_velocity,_goal,_omega,dt)
	_focus = _clamp_focus(f["position"])
	_velocity = f["velocity"]
	_angles = a["position"]
	_angular_velocity = a["velocity"]
	_angles.y = clampf(_angles.y,_pitch_min,_pitch_max)
	_angles.z = clampf(_angles.z,_minimum,_maximum)
	# Keep yaw numerically small while preserving the shortest target arc.
	var yaw: float = wrapf(_angles.x,-PI,PI)
	_goal.x += yaw-_angles.x
	_angles.x = yaw
	return _focus.is_finite() and _angles.is_finite()

func pose(clearance: float = -1.0) -> Dictionary:
	if not _configured or not is_finite(clearance) or clearance < -1.0:
		return {}
	var d: float = _angles.z if clearance < 0.0 else minf(_angles.z,maxf(0.001,clearance))
	var direction := Vector3(sin(_angles.x)*cos(_angles.y),sin(_angles.y),cos(_angles.x)*cos(_angles.y))
	return {"focus":_focus,"position":_focus+direction*d,"distance":d,"desired_distance":_angles.z,"yaw":_angles.x,"pitch":_angles.y,"target":_target}

func apply_to(camera: Camera3D, clearance: float = -1.0) -> bool:
	var p: Dictionary = pose(clearance)
	if camera == null or not camera.is_inside_tree() or p.is_empty():
		return false
	camera.global_position = p["position"]
	camera.look_at(p["focus"],Vector3.UP)
	return true

## Run from synchronized main-thread physics. No camera movement on overlap.
func collision_pose(space: PhysicsDirectSpaceState3D, radius: float = 0.2, padding: float = 0.05, mask: int = 1, exclude: Array[RID] = []) -> Dictionary:
	var desired: Dictionary = pose()
	if desired.is_empty() or not is_finite(padding) or padding < 0.0:
		return {"status":"invalid"}
	var motion: Vector3 = desired["position"]-desired["focus"]
	var hit: Dictionary = Queries.sphere_cast(space,desired["focus"],motion,radius,mask,exclude)
	if hit["status"] == "invalid" or hit["status"] == "overlap":
		return {"status":hit["status"]}
	var clearance: float = desired["distance"]
	if hit["status"] == "blocked":
		clearance = clearance*float(hit["safe_fraction"])-padding
	if clearance <= 0.001:
		return {"status":"overlap"}
	return {"status":hit["status"],"pose":pose(clearance),"clearance":clearance}
