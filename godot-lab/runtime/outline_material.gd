extends RefCounted
## Inverted-hull silhouette for suitable closed meshes. Caller owns duplicate
## geometry and visibility. Thickness is mesh-local, not screen pixels.
var _shader: Shader

func create_material(tint: Color = Color.BLACK, thickness: float = 0.03) -> ShaderMaterial:
	if not is_finite(thickness) or thickness <= 0.0 or thickness > 10.0 or not is_finite(tint.r) or not is_finite(tint.g) or not is_finite(tint.b):
		return null
	if _shader == null:
		_shader = Shader.new()
		_shader.code = """
shader_type spatial;
render_mode unshaded, cull_front;
uniform vec4 outline_tint : source_color = vec4(0.0,0.0,0.0,1.0);
uniform float thickness = 0.03;
void vertex() {
	VERTEX += NORMAL * thickness;
}
void fragment() {
	ALBEDO = outline_tint.rgb;
}
"""
	var material := ShaderMaterial.new()
	material.shader = _shader
	material.set_shader_parameter("outline_tint",tint)
	material.set_shader_parameter("thickness",thickness)
	return material
