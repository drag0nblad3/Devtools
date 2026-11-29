# Sweeps and articulated assemblies

Run from the toolkit checkout:

    node bin/assembly.mjs examples/assembly.json godot-lab/assemblies
    godot --headless --path godot-lab --import
    godot --headless --path godot-lab -s check_assembly.gd
    xvfb-run -a -s "-screen 0 800x800x24" godot --path godot-lab --rendering-method gl_compatibility -s gallery.gd

The example is an original stylized survey automaton. The batch outputs OBJ files per part/LOD and a JSON hierarchy. The loader builds independent pivot nodes with visual offsets, material roles and colors; rotating a parent moves its descendants. Rotations are Godot XYZ Euler angles in radians (Godot default YXZ order); positions and offsets use local coordinates. Parents precede children. Material roles are visual metadata only, never gameplay damage. All LODs preserve the same pivot hierarchy; switching is explicit by rebuilding, not an automatic runtime system.

A sweep uses a path of 3D stations with at=[x,y,z], rx, rz and optional twist (radians). Parallel-transport frames reduce orientation flips; adjacent path direction changes over 60 degrees are rejected. Sweeps have end caps and support the same discrete radial LODs as ring profiles. Subdivide bends and visually inspect closely spaced stations: local manifold checks cannot prove freedom from self-intersection. No UVs or skinning yet.

The gallery captures 12 views (four angles per LOD) with consistent camera and lights. It is a fixed example fixture, not a general fit-to-bounds renderer. CI uploads images, but passing capture checks do not establish visual quality. Import testing checks pivots, offsets and bounds and exercises parent rotation. Consumer games can copy the loader and provide their own materials, coordinates and animation controllers; no game imports are modified.
