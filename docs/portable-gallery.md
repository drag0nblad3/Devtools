# Portable asset gallery

Generate geometry, simplification, materials and terrain fixtures, then import with Godot 4.5.

    godot --headless --path godot-lab -s check_assets.gd
    xvfb-run -a -s "-screen 0 1000x1000x24" godot --audio-driver Dummy --path godot-lab --rendering-method gl_compatibility -s asset_gallery.gd

The headless check validates imported triangle counts, bounds, terrain UVs and normals, PNG dimensions and sampled normal-map Z. The real-renderer gallery produces material_swatches.png (row-major stone/wood/metal/scales/soil/fabric), terrain_scatter.png and mesh_simplification.png (original left, reduced right). Captures reject blank images; human or agent inspection is still necessary. The material loader is a basic StandardMaterial3D adapter with ORM channels and optional triplanar projection; production projects must set appropriate import compression, color space and mipmaps.

No external assets or game-specific meshes are needed. The gallery is a reusable fixture, not an editor plugin.
