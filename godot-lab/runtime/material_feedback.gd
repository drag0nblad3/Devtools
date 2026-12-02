extends RefCounted
## Explicitly opt-in stylized unlit material. Shader is embedded so the
## runtime bundle has no separate resource dependency. Share the Shader,
## not per-object parameters or authoritative game state.
var _shader: Shader

func _get_shader() -> Shader:
	if _shader == null:
		_shader = Shader.new()
		_shader.code = """
shader_type spatial;
render_mode unshaded, cull_back;
uniform vec4 base_tint : source_color = vec4(0.35,0.55,0.8,1.0);
uniform vec4 flash_tint : source_color = vec4(1.0,0.25,0.12,1.0);
uniform vec4 edge_tint : source_color = vec4(1.0,0.75,0.1,1.0);
uniform float flash_amount : hint_range(0.0,1.0) = 0.0;
uniform float dissolve : hint_range(0.0,1.0) = 0.0;
uniform float rim_strength : hint_range(0.0,1.0) = 0.0;
uniform float cell_scale = 18.0;
uniform float edge_width = 0.08;
varying vec3 local_pos;
void vertex() {
	local_pos = VERTEX;
}
float cell_hash(vec3 p) {
	return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);
}
void fragment() {
	float noise_value = cell_hash(floor(local_pos*cell_scale));
	if (dissolve >= 1.0 || noise_value < dissolve) { discard; }
	float rim = pow(1.0-clamp(dot(normalize(NORMAL),normalize(VIEW)),0.0,1.0),2.0)*rim_strength;
	vec3 color = mix(base_tint.rgb,flash_tint.rgb,flash_amount);
	color = mix(color,edge_tint.rgb,rim);
	if (dissolve > 0.0 && noise_value < dissolve+edge_width) {
		color = edge_tint.rgb;
	}
	ALBEDO = color;
}
"""
	return _shader

func create_material(base: Color = Color(0.35,0.55,0.8), flash: Color = Color(1,0.25,0.12), edge: Color = Color(1,0.75,0.1)) -> ShaderMaterial:
	if not _color_valid(base) or not _color_valid(flash) or not _color_valid(edge):
		return null
	var material := ShaderMaterial.new()
	material.shader = _get_shader()
	material.set_shader_parameter("base_tint",base)
	material.set_shader_parameter("flash_tint",flash)
	material.set_shader_parameter("edge_tint",edge)
	material.set_shader_parameter("flash_amount",0.0)
	material.set_shader_parameter("dissolve",0.0)
	material.set_shader_parameter("rim_strength",0.0)
	return material

func _color_valid(c: Color) -> bool:
	return is_finite(c.r) and is_finite(c.g) and is_finite(c.b) and is_finite(c.a)

func update(material: ShaderMaterial, flash: float, dissolve: float, rim: float) -> bool:
	if material == null or material.shader != _get_shader() or not is_finite(flash) or not is_finite(dissolve) or not is_finite(rim) or minf(flash,minf(dissolve,rim)) < 0.0 or maxf(flash,maxf(dissolve,rim)) > 1.0:
		return false
	material.set_shader_parameter("flash_amount",flash)
	material.set_shader_parameter("dissolve",dissolve)
	material.set_shader_parameter("rim_strength",rim)
	return true
