extends RefCounted
## Build standard materials from generated maps. UV-mapped preview by default.
## For production configure normal/ORM PNG import as linear, mipmapped maps.

static func build(base: String, entry: Dictionary, triplanar: bool = false) -> StandardMaterial3D:
	var maps: Dictionary = entry["maps"]
	var material := StandardMaterial3D.new()
	material.albedo_texture = load(base.path_join(str(maps["albedo"]))) as Texture2D
	material.normal_enabled = true
	material.normal_texture = load(base.path_join(str(maps["normal"]))) as Texture2D
	material.roughness = 1.0
	material.roughness_texture = load(base.path_join(str(maps["orm"]))) as Texture2D
	material.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_GREEN
	material.metallic = 1.0
	material.metallic_texture = material.roughness_texture
	material.metallic_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_BLUE
	material.texture_repeat = true
	material.uv1_triplanar = triplanar
	if material.albedo_texture == null or material.normal_texture == null or material.roughness_texture == null:
		return null
	return material
