# Portable asset packs

    node bin/pack.mjs create . examples/pack.json portable-demo
    node bin/pack.mjs verify portable-demo

A deterministic explicit allowlist bundles generated files into a new directory, with SHA-256 hashes and byte counts in pack.json. Paths are relative, portable and case-collision checked. Symlinks and traversal are rejected. No recursive source collection: the caller must explicitly choose every file, avoiding accidental copies of unrelated game assets or credentials. Packs are capped at 128 MiB. Verification rejects changed/missing/extra files and symlinks. Empty extra directories are harmless and ignored. This is integrity verification, not authentication or code signing.

The example bundles material maps, original sound effects, four terrain chunks and original and simplified meshes plus their report, and portable animation clips. Run the corresponding generators first. Verify before importing into a game, since engine import adds sidecar files. A game can copy selected verified files; the tool does not install into consumer repositories or modify their configs. Generated assets are original, but users remain responsible for rights to any input assets.
