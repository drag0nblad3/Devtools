# Local resource access stress fixture

examples/local-exchange.mjs composes AgentClock, ResourceLeases, ResourceLedger, IndividualLearning and EventTrace. Each agent knows only two nearby candidate stations (one if there is only one station), makes an independent seeded contextual choice, requests exclusive use for two ticks, receives success or conflict and learns from that receipt. There is no task assignment, global resource scan or guaranteed success. The authoritative adapter performs one conservative material transfer for each successful claim; held reservations expire naturally. The fixture verifies conservation, receipt counts, bounded scheduling and repeat hashes. With 1,000 agents over 80 ticks, expected 20,000 decisions and peak 250 per tick, plus both successful and failed requests. A second test compares one shared station against many stations.

The model is synthetic: instantaneous local access, fixed station stock, no movement or survival model, and deterministic scheduling order can influence outcomes. Do not interpret it as evidence of emergent biological intelligence, fair allocation or mobile performance. Actual consumer policies, discovery, travel and permissions remain external.

    node --test tests/local-exchange.test.mjs
