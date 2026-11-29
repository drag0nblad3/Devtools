# Procedural material maps

    node bin/textures.mjs examples/materials.json godot-lab/materials

Produces deterministic tileable RGB PNG maps: albedo, OpenGL +Y tangent normal (wrapped height derivative), packed ORM (neutral ambient occlusion, roughness, metallic), and grayscale height. Six starter families: stone, wood, metal, scales, soil, fabric. These are stylized synthetic maps, not calibrated physically based measurements. The height map is not automatically connected to displacement. Normal strength controls derivative magnitude; start low (example .03–.08). Size is a power of two from 16–1024. Use periodic sampling/repeating textures and generate mipmaps on import. Keep albedo in sRGB, normal/ORM/height linear. Height and normal are derived from the same periodic field; the scale pattern has intentional cell edges.

No third-party packages or input art. The PNG encoder writes RGB8 with checked CRCs and zlib-compressed rows. Material files are ordinary portable assets; Godot integration can use texture repeat, UVs or triplanar mapping. Existing OBJ generation does not emit UVs.
