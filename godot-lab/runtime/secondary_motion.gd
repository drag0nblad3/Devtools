extends RefCounted
## Critically damped presentation offsets using the existing spring solver.
## Applies to an explicit visual child/pivot, never an authoritative body.
const Spring = preload("res://runtime/spring_motion.gd")
var _position := Vector3.ZERO
var _velocity := Vector3.ZERO
var _rest := Vector3.ZERO
var _pivot: Node3D
var _frequency: float = 12.0
var _limit: float = 0.5

func configure(pivot: Node3D, frequency: float = 12.0, limit: float = 0.5) -> bool:
	if not is_instance_valid(pivot) or not is_finite(frequency) or frequency <= 0.0 or not is_finite(limit) or limit <= 0.0:
		return false
	_pivot = pivot
	_rest = pivot.position
	_position = Vector3.ZERO
	_velocity = Vector3.ZERO
	_frequency = frequency
	_limit = limit
	return true

func impulse(velocity: Vector3) -> bool:
	if not is_instance_valid(_pivot) or not velocity.is_finite() or not (_velocity+velocity).is_finite():
		return false
	_velocity = (_velocity+velocity).limit_length(_limit*_frequency*4.0)
	return true

func advance(dt: float, target: Vector3 = Vector3.ZERO) -> bool:
	if not is_instance_valid(_pivot) or not is_finite(dt) or dt < 0.0 or not target.is_finite():
		return false
	var r: Dictionary = Spring.vector(_position,_velocity,target.limit_length(_limit),_frequency,dt)
	var next: Vector3 = r["position"]
	_position = next.limit_length(_limit)
	_velocity = r["velocity"]
	_pivot.position = _rest+_position
	return true

func reset() -> void:
	_position = Vector3.ZERO
	_velocity = Vector3.ZERO
	if is_instance_valid(_pivot):
		_pivot.position = _rest
