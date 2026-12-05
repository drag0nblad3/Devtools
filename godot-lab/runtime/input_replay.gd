extends RefCounted
## Replay native InputEvent objects through an explicit consumer adapter.
## Headless deterministic fixture, not OS injection or a touch recorder.
## All times are supplied; no global Input singleton state is changed.
static func run(steps: Array[Dictionary], dispatch: Callable, observe: Callable, max_trace: int = 64) -> Dictionary:
	if steps.size() > 10000 or max_trace < 0 or max_trace > 1000 or not dispatch.is_valid() or not observe.is_valid():
		return {"status":"invalid"}
	var trace: Array[Dictionary] = []
	var now: float = 0.0
	for i: int in steps.size():
		var step: Dictionary = steps[i]
		if not step.get("kind") is String or not step.get("time") is float and not step.get("time") is int:
			return {"status":"invalid","step":i+1}
		var time: float = float(step["time"])
		if not is_finite(time) or time < now or not step.get("expect",{}) is Dictionary:
			return {"status":"invalid","step":i+1}
		now = time
		var event: InputEvent = null
		var kind: String = step["kind"]
		if kind in ["touch_down","touch_up","touch_drag"]:
			if not step.get("position") is Vector2 or not step.get("index") is int or int(step["index"]) < 0 or not (step["position"] as Vector2).is_finite():
				return {"status":"invalid","step":i+1}
			if kind == "touch_drag":
				var drag := InputEventScreenDrag.new()
				drag.index = int(step["index"])
				drag.position = step["position"]
				event = drag
			else:
				var touch := InputEventScreenTouch.new()
				touch.index = int(step["index"])
				touch.position = step["position"]
				touch.pressed = kind == "touch_down"
				event = touch
		elif kind in ["mouse_down","mouse_up"]:
			if not step.get("position") is Vector2 or not (step["position"] as Vector2).is_finite():
				return {"status":"invalid","step":i+1}
			var button := InputEventMouseButton.new()
			button.position = step["position"]
			button.button_index = MOUSE_BUTTON_LEFT
			button.pressed = kind == "mouse_down"
			event = button
		# Consumer handles named actions such as opening a modal, waiting or
		# closing a menu. No implicit scene traversal or command execution.
		var receipt: Variant = dispatch.call(step.duplicate(true),event)
		if receipt != true:
			return {"status":"failed","step":i+1,"phase":"dispatch","trace":trace}
		var view: Variant = observe.call()
		if not view is Dictionary:
			return {"status":"failed","step":i+1,"phase":"observe","trace":trace}
		if max_trace > 0:
			if trace.size() >= max_trace:
				trace.pop_front()
			trace.append({"step":i+1,"kind":kind,"view":view.duplicate(true)})
		var expected: Dictionary = step.get("expect",{})
		for key: Variant in expected:
			if not view.has(key) or view[key] != expected[key]:
				return {"status":"failed","step":i+1,"phase":"expect","key":key,"expected":expected[key],"actual":view.get(key),"trace":trace}
	return {"status":"complete","steps":steps.size(),"trace":trace}
