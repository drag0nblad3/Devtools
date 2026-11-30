# Authoritative action transactions

ActionSession is a portable, synchronous reference for game commands. Consumer adapter supplies id/version, validate(state,command) -> {legal,...}, apply(state,command,rng) -> {state,revealed,reversible,events}, and invariant(state). Adapter callbacks receive detached JSON state and must be pure aside from local candidate mutation. Never access live world, global RNG or external I/O in validation/application. Preview invokes legality only, never stochastic execution; commit revalidates against current authoritative revision and optionally checks preview command hash. Failed validation or invariant leaves state, RNG and history unchanged. Events are receipts, not automatically dispatched effects. Caller publishes presentation only after committed status.

Undo uses bounded prior-state snapshots for explicitly reversible actions with no random calls and no reported information disclosure. All other actions clear older undo history; undo increments revision to invalidate previews. Consumers must mark hidden-information disclosure accurately, even if no RNG was used; external side effects cannot be undone. RNG is a private seeded stream with counted calls. Checkpoints preserve state, revision and RNG, intentionally not undo history. Preview tokens are advisory revision/hash checks, not authentication. Full state copies and hashing are synchronous; benchmark or use a consumer-specific transaction adapter for large worlds. No multiplayer or game-specific mechanics.

    node --test tests/action-session.test.mjs

Godot consumers can use the [native action session](native-action-session.md) with exact Variant state and native RNG.
