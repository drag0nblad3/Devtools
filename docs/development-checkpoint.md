# Current development checkpoint

- Branch devtools/runtime-planning, PR #3; main baseline 5b9bf1de3a7d99bd2929fcbe5633eacc4d3266cd.
- Verified 4ecd782c66bda3fa24922c0199f6a36a1a875c97 both workflows passed. All eight native three-way field cases exact; packed active beats dictionary sparse throughout, dense wins dense cases. 512x512 256 sources: 513.024 ms packed, 918.184 sparse, 1098.705 dense (12 steps). 128-job dispatch: 1234 to 87 us (one worker), 1491 to 115 us (four), total barrier not faster. Shared CI, not Android timings.
- Added explicit backend conversion at fa88875eb098eef6e0ac5fec8c9365f985a8f52c, existing validators, nine source/target combinations; verify new CI before merging. Updated measured guidance.
- User approved remaining roadmap, excluding multiplayer, localization and accessibility (no current plans). Start save lifecycle, gameplay regression, content validation and rules primitives. Verified 19d54ff603e673a248e69927dc9afee5452f7032 both workflows passed including field conversion.
- Prioritize reusable game foundations, not further specialization by default; inspect existing consumer systems before building overlapping modules. No consumer changes, builds, release or merge.
- History: development-history.md.

- Implemented portable save manifest, explicit component migrations and atomic local save/backup lifecycle. Verify tests. Next native Variant save lifecycle and action regression.

- Added native Variant manifest and file lifecycle, exact int64, migration, integrity and backup recovery fixture. Verify latest native CI.

- Added portable authoritative action session, pure legality previews, revision/hash checks, atomic candidate/RNG commit, explicit information/randomness undo barriers and checkpoint replay. Verify CI.

- Added typed game-agnostic content registry, atomic replacement, stable IDs, one-hop aliases, bounded diagnostics and reference audit. Verify CI.

- Added command-level deterministic gameplay regression with generated/scripted commands, separate selection RNG, illegal-action invariants, repeated restore and first divergence. Verify CI.

- Hardened nested content reference checks and expired action RNG receipts. Added portable effect collections with ordered modifiers, explicit stacking/lifetimes, trigger descriptors and checkpoint validation. Verify CI.

- Added native Variant action session with exact RNG, conservative undo, stale preview rejection, candidate validation and restore. Native save lifecycle passed both workflows at 45f8e7c8cfbca5edd1b3f927417f8cbfcf9196aa. Verify latest CI.

- Hardened both save adapters to distinguish intact incompatible envelopes from corruption, prevent destructive downgrade and preserve newer valid backup. Verify new tests.

- Added native effect scopes with ordered stat modifiers, explicit stack policy, timed expiration, trigger descriptors and exact compatibility checkpoints. Verify CI; next standalone gameplay foundation profile.

- Added eighth adoption profile gameplay-foundations, composed native action/effect/save fixture, standalone staging and integration guide. Verify latest full CI.

- Added standalone content-check CLI, generic schema/records fixture and regression; verifies content pre-import without modifying files.

- Standalone gameplay foundation profile failed at 3611a076d4a723d3c42155606d598ecbdd364bc9 without printed native log. Added bounded failure log excerpt and early standalone step; diagnose and correct before declaring full CI green.

- Standalone failure identified typed empty array assignment in EffectSet.apply at line 75. Replaced ternary with explicit typed array and assign; native effect check now has timeout. Revalidate.
