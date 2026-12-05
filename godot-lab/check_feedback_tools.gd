extends SceneTree
const Feedback = preload("res://runtime/material_feedback.gd")
const Outline = preload("res://runtime/outline_material.gd")
const Floating = preload("res://runtime/floating_feedback.gd")
const Status = preload("res://runtime/status_indicator.gd")
var failed: bool = false

func _initialize() -> void:
	call_deferred("_run")

func expect(ok: bool, message: String) -> void:
	if not ok:
		push_error(message)
		failed = true

func _run() -> void:
	var factory := Feedback.new()
	var a := factory.create_material()
	var b := factory.create_material()
	expect(a != null and b != null and a != b and a.shader == b.shader,"Shared shader, isolated uniforms")
	expect(factory.update(a,0.5,0.2,0.8),"Feedback update")
	expect(is_equal_approx(float(a.get_shader_parameter("flash_amount")),0.5),"Flash parameter")
	expect(is_zero_approx(float(b.get_shader_parameter("flash_amount"))),"Other instance unaffected")
	expect(not factory.update(a,2.0,0.0,0.0),"Invalid feedback")
	var outline := Outline.new()
	expect(outline.create_material(Color.BLACK,0.05) != null,"Outline shader")
	expect(outline.create_material(Color.BLACK,0.0) == null,"Invalid outline width")
	var floating := Floating.new()
	root.add_child(floating)
	expect(floating.setup(2),"Floating pool setup")
	var first := floating.emit_text("-4",Vector3.ZERO,0.0,Color.RED,1.0,Vector3.UP,2)
	floating.emit_text("Miss",Vector3.RIGHT,0.0,Color.WHITE,1.0,Vector3.UP,0)
	expect(floating.emit_text("Minor",Vector3.ZERO,0.1,Color.WHITE,1.0,Vector3.UP,-1)["status"] == "rejected","Priority protection")
	var third := floating.emit_text("+3",Vector3.RIGHT,0.2,Color.GREEN,1.0,Vector3.UP,1)
	expect(first["status"] == "emitted" and third["evicted"] == 2 and floating.get_child_count() == 2,"Bounded label reuse")
	floating.advance(0.5)
	expect(is_equal_approx((floating.get_child(0) as Label3D).position.y,0.75),"Analytic rise")
	floating.advance(2.0)
	expect(floating.active_count() == 0,"Label expiry")
	var status := Status.new()
	root.add_child(status)
	expect(status.configure(5) and status.set_values(0.4,0.7),"Status setup")
	expect(not status.set_values(-0.1,0.4),"Invalid status value")
	floating.free()
	status.free()
	if not failed:
		print("DEVTOOLS_FEEDBACK_TOOLS_OK")
	quit(1 if failed else 0)
