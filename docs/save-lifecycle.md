# Game-level save lifecycle (portable Node)

SaveManifest composes stable versioned component IDs into one hashed checkpoint, using existing seal/open helpers. Define each current version, pure validate(state), optional required:false, and explicit single-version migrations {from,apply}. capture accepts current component states; prepare verifies integrity, game ID, versions, required/duplicate/unknown components, runs migrations in order, validates current state and returns a detached candidate and normalized packet. No component is applied to live world; instantiate a new world and publish only after all restores succeed. Unknown components are rejected rather than silently discarded. JSON-safe data only; unsafe integer precision is not recoverable by JSON; use strings or native Variant for int64. Trusted callbacks only. Hashes detect accidental corruption, not malicious tampering.

storeSave/loadSave use a bounded local JSON file and .bak. Single writer, private trusted directory; no concurrent writers, symlink security boundary, cloud or encrypted storage. New file is written exclusively to a same-directory temporary file, fsynced and renamed; valid primary is copied to backup first, invalid primary never replaces a valid backup. Strictly increasing sequence relative to both valid files. Read primary first, then verified backup; recovery never auto-overwrites. Directory fsync is best effort and reported; platform/filesystem power-loss guarantees vary. No automatic deletion of invalid saves. Keep game capture at a safe simulation boundary and restore all components into a fresh candidate world.

    node --test tests/save-lifecycle.test.mjs

For Godot-native Variant state and exact int64, see [native save lifecycle](native-save-lifecycle.md).
