# Individual agent integration

For simulations of crowds, colonies, creatures or NPCs, start with one mind per entity. Use native local_agent.gd, agent_clock.gd and local_sensor.gd. Read [native local agents](native-local-agents.md), [clock](native-agent-clock.md), [perception](local-perception.md).

The adapter owns sensor range, collision masks, observable facts, legal action definitions, resource/physics rules and execution. Example GDScript pattern (inside the consumer's synchronized simulation loop; not a complete script):

    const Mind = preload("res://runtime/local_agent.gd")
    var mind := Mind.new("worker-1", {"value": 1.0}, 19)
    # Observe only facts the worker actually perceives.
    mind.observe({"known": true}, 0.0)
    var goals: Array[Dictionary] = [{"id":"investigate","legal":true,"features":{"value":1.0},"target":{"done":true}}]
    var actions: Array[Dictionary] = [{"id":"inspect","requires":{"known":true},"effects":{"done":true},"cost":1.0}]
    var result: Dictionary = mind.begin(0.0, goals, actions)
    if result["status"] == "planning":
        result = mind.advance_plan(0.0, 8)
    # If planning remains pending, resume on a later bounded update.
    # If proposed, validate and perform the actual action in the game.
    # Only after actual success and perception:
    # mind.acknowledge(result["token"], true, {"done":true}, now)

Build goals/actions from mind.view(now), not from a global map of hidden targets. The example facts are illustrative. For action failure, send false plus actual observations; do not fabricate expected effects. Invalidate active plans when the permitted action model changes. If a report is delivered, use receive with explicit trust and timing. Delayed communication must be delivered only to actual recipients.

Add needs.gd for individual urgency, individual_learning.gd for learned preferences from actual rewards, and resource_leases.gd for short-lived access to shared stations. Expire leases before claims; conflict is an observation of failed access, not knowledge of all competitors. Claims do not transfer resources or guarantee physical reach. Use [native resource ledger](native-resource-ledger.md) for validated conservative integer transfers; send success only after the actual transfer commits. No central optimal assignment unless the game explicitly models an informed commander.

Stagger agent_clock callbacks, but never skip time integration, collision authority or required survival processes. Use optional detail only for discretionary refreshes. Save at completed planning boundaries; preserve receipts and reconcile outstanding external actions. Native event/lease checkpoint restoration preserves queued events and ownership together; see [native event leases](native-event-leases.md).

Acceptance: two agents with different observations make appropriately different plans; hidden facts remain absent; failed actions don't silently succeed; conflict and delayed reports affect only relevant individuals; deterministic replay on identical inputs; test with low food/blocked access and permit genuine failure. Start with the upstream check_local_agent.gd, check_agent_checkpoint.gd, check_needs.gd and check_agent_clock.gd.

For larger composition of needs, private learning, ledger, leases and field systems with midpoint restore, see [native ecology integration example](native-ecology-example.md).

Optional [social memory](social-memory.md) is private contextual reliability, updated only by explicit verified outcomes; pass an appropriate trust estimate to a report receiver, never a global truth or reputation map. [Local offers](local-offers.md) separates bilateral consent from an authority's actual resource transaction. [Population transitions](population-process.md) is a separate grouped-count kernel, not a substitute for individual decisions. Adopt just the modules relevant to the game; none requires a central agent controller.
