# Generic effects and ordered modifiers

EffectSet manages one consumer-defined collection (an entity, area, item or other scope). Definitions specify id, stack policy reject/refresh/stack/replace, optional maxStacks, integer priority, stat modifiers and optional event-to-action trigger declarations. All instances of the same definition share stack policy regardless of source. Apply at current integer simulation time with positive duration or null for indefinite; advance expires effects at the exact boundary and returns receipts. Refresh resets duration/source, replace emits removed instances, stack respects cap. No implicit status rules, cooldown policy, stat bounds or game vocabulary.

evaluate(stat,base) applies modifiers in ascending priority, application token, and definition index order; operations add, multiply, set, min (upper bound), max (lower bound). Consumer defines the intended algebra through priorities. Nonfinite result fails. triggers(event) returns ordered descriptors only; consumer owns event deduplication, recursion budget, condition checks and actual action execution. This does not automatically run triggers or grant effects. Use separate scopes and integrate with ActionSession at a consumer transaction boundary if desired. Checkpoints verify definition hash, exact active instances, time/order and capacity. Full scans are intended for small bounded collections. No network, UI or hidden game-specific policy.

    node --test tests/effect-set.test.mjs

Godot consumers: see [native effect set](native-effect-set.md).
