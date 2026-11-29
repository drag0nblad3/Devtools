# Content-addressed asset generation

    node bin/asset-cache.mjs . /tmp/devtools-assets examples/cache-plan.json

Run the same plan twice. The second invocation verifies and reuses unchanged outputs rather than generating them again. Cache keys incorporate recipe bytes, explicit generator source dependencies, Node version, platform and architecture. Supported jobs invoke only known toolkit commands with argument arrays, no shell. Cache is published from a temporary directory only after successful generation; it verifies each output's SHA-256, size and exact file inventory on hits. Corruption fails closed; remove that key explicitly to rebuild. Cache entries are never overwritten deliberately, and no consumer project is edited.

Use a trusted local checkout and private cache root. These helpers do not defend against concurrent malicious changes to filesystem paths or authenticate cached content. The explicit generator dependency list must be updated when imports change; otherwise stale outputs are possible. This initial cache supports geometry, assembly, materials, terrain, audio and animation. It does not cache Godot editor imports, live game state or external resources. Cache eviction is manual. Generated data is read-only by convention; copy before modifying. The CI smoke test covers a cold/warm run and the unit tests cover recipe invalidation and tampering.
