extends RefCounted
## Opt-in opaque lit material for supplied albedo artwork and scalar PBR
## values. Does not translate arbitrary shaders or imported material graphs.
var _shader: Shader

func _get_shader() -> Shader:
	if _shader == null:
		_shader = Shader.new()
		_shader.code = """
shader_type spatial;
render_mode cull_back;
uniform sampler2D artwork : source_color, filter_linear_mipmap, repeat_enable;
uniform vec4 tint : source_color = vec4(1.0);
uniform vec4 effect_color : source_color = vec4(1.0,0.3,0.15,1.0);
uniform float flash_amount : hint_range(0.0,1.0) = 0.0;
uniform float rim_amount : hint_range(0.0,1.0) = 0.0;
uniform float dissolve : hint_range(0.0,1.0) = 0.0;
uniform float roughness_value : hint_range(0.0,1.0) = 0.8;
uniform float metallic_value : hint_range(0.0,1.0) = 0.0;
uniform float cutout : hint_range(0.0,1.0) = 0.0;
varying vec3 local_pos;
void vertex() { local_pos = VERTEX; }
void fragment() {
	vec4 tex = texture(artwork, UV) * tint;
	if (tex.a < cutout) { discard; }
	float n = fract(sin(dot(floor(local_pos*20.0),vec3(12.9898,78.233,37.719)))*43758.5453);
	if (dissolve >= 1.0 || n < dissolve) { discard; }
	float rim = pow(1.0-clamp(dot(normalize(NORMAL),normalize(VIEW)),0.0,1.0),2.0)*rim_amount;
	float edge = (dissolve > 0.0 && n < dissolve+0.06) ? 1.0 : 0.0;
	ALBEDO = tex.rgb;
	ROUGHNESS = roughness_value;
	METALLIC = metallic_value;
	EMISSION = effect_color.rgb * (flash_amount*0.8 + rim + edge);
}
"""
	return _shader

func _unit(v: float) -> bool:
	return is_finite(v) and v >= 0.0 and v <= 1.0

func _color(c: Color) -> bool:
	return is_finite(c.r) and is_finite(c.g) and is_finite(c.b) and is_finite(c.a)

func create(texture: Texture2D, tint: Color = Color.WHITE, effect: Color = Color(1,0.3,0.15), roughness: float = 0.8, metallic: float = 0.0, cutout: float = 0.0) -> ShaderMaterial:
	if texture == null or not _color(tint) or not _color(effect) or not _unit(roughness) or not _unit(metallic) or not _unit(cutout):
		return null
	var m := ShaderMaterial.new()
	m.shader = _get_shader()
	m.set_shader_parameter("artwork",texture)
	m.set_shader_parameter("tint",tint)
	m.set_shader_parameter("effect_color",effect)
	m.set_shader_parameter("roughness_value",roughness)
	m.set_shader_parameter("metallic_value",metallic)
	m.set_shader_parameter("cutout",cutout)
	update(m,0.0,0.0,0.0)
	return m

func update(m: ShaderMaterial, flash: float, rim: float, dissolve: float) -> bool:
	if m == null or m.shader != _get_shader() or not _unit(flash) or not _unit(rim) or not _unit(dissolve):
		return false
	m.set_shader_parameter("flash_amount",flash)
	m.set_shader_parameter("rim_amount",rim)
	m.set_shader_parameter("dissolve",dissolve)
	return true
