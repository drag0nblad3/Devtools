# Procedural geometry v1

A portable offline pipeline: author a ring profile, generate deterministic variants and explicit lower-segment LOD meshes, then import OBJ in Godot or other 3D software. This is independent of game-specific coordinate scales, animation rigs and materials.

    node bin/geometry.mjs batch examples/geometry.json ./generated-demo

Outputs one OBJ per asset/variant/LOD, with a JSON manifest of bounds, volume, triangle counts and topology diagnostics. The output directory must be new. Example profiles: stepped stone column, beveled armored casing, curved organic limb. All are original geometric test assets.

## Recipe
Each asset has an ID, segment count, rings (strictly increasing Y), optional LOD segment list (descending integer factors), variant count, variation (0–0.25), flat shading and maximum triangles per mesh. A ring specifies y, rx, rz, optional x/z offset, twist in radians, and superellipse exponent (0.25–3; below 1 gives a squarer profile). Caps are closed. Adjacent twist must be at most 60 degrees. LODs reduce ring resolution but do not simplify longitudinal profile or automatically preserve silhouettes; compare visually. Variants scale axes deterministically from a seed.

The inspector rejects nonfinite vertices, invalid indices, degenerate/duplicate faces, open or nonmanifold edges, inconsistent winding, unused vertices and nonpositive signed volume. This is a local indexed-topology check, not a proof of self-intersection freedom, single connected component or collision accuracy. No UVs, rigging, collision geometry or material textures are generated. Explicit vertex normals smooth the side surface unless flat=true; caps stay flat.

## Godot validation

    node bin/geometry.mjs batch examples/geometry.json godot-lab/generated
    godot --headless --path godot-lab --import
    godot --headless --path godot-lab -s check_meshes.gd

The fixture verifies that each generated OBJ imports as a Mesh with matching bounds and triangle count. It does not render images or measure device performance. Use the manifest to select LODs in game-specific code; no automatic runtime switching is installed.

## Next
Add arbitrary-axis sweep paths and articulated assembly recipes; then visual turntable/contact-sheet captures with a real renderer, material role and attachment validation, and runtime LOD/batching adapters.
