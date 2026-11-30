# Industrial decisions and sparse scheduling

Eleven optional reference kernels extend [industrial logistics](industrial-logistics.md)
and [local economy](local-economy.md). They are independent of engine and world
controller, and keep observations, reservations and authoritative transactions separate.

| Entry | Contract |
|---|---|
| industrial-throughput.mjs | Acyclic single-output process graph, opening source quantities, explicit stage batch demand/capacity, binding input constraints. |
| industrial-counterfactual.mjs | Compare independent changes to source or stage capacity by final target stock gain per project cost. |
| fuel-conversion.mjs | Prioritized integer generator dispatch, explicit opening fuel and energy output. |
| energy-storage.mjs | Integer charge/discharge, capacity, limits, basis-point efficiencies and conversion losses. |
| service-work-gating.mjs | Priority reservations of indivisible work batches against shared resource budgets. |
| fleet-throughput.mjs | Round-trip horizon estimate including return and handling, aggregate route and demand caps. |
| purchase-negotiation.mjs | Revisioned bilateral offers/counters, expiry, explicit acceptance and rejection. |
| carrier-settlement.mjs | Explicit funded freight-fee escrow, payment or refund once. |
| household-time-budget.mjs | Skill-compatible household time reservations with priorities and atomic/partial requests. |
| household-wealth.mjs | Household cash/property/debt diagnostics, net-worth bands and median. |
| actor-agenda.mjs | Keyed sparse wake scheduling, early invalidation, cancellation, bounded drains and checkpoint restore. |

## Throughput and investment

Evaluate a snapshot of local estimates, not the entire hidden world state.
Each stage has one output good and a fixed input bill; multiple producers of
the same good and cycles are rejected. Stages use a stable topological order
derived from input order. Competing downstream stages consume the available
stock in that order. This is a greedy planning estimate, not a global optimum,
multi-period material reservation, or proof of physical feasibility. Supply
and output quantities are integer planning-window units; capacity and demand
are batches. Final target stock includes opening source stock if present.
Counterfactual projects change one source or capacity at a time; complementarity,
transport, construction time, prices and depreciation require explicit scenarios.
Ranked output gain per cost is not profit or an investment recommendation.
Use actual local forecasts and uncertainty, then construction/commissioning
transactions. In the reference test, the mine supplies 24 ore, the smelter
makes 18 metal, and the forge makes six tools. Expanding mine or smelter alone
adds no final output; expanding forge from three to six batches doubles it.
The fleet estimator assumes identical vehicles starting at pickup and counts
only full round trips in the horizon. The aggregate route cap is a throughput
envelope, not a timetable or proof of per-tick dispatch feasibility.

## Services and energy

Generator dispatch consumes existing fuel in caller-defined priority order;
integer output may exceed demand. There is no implicit fuel source, generation
cost, emissions or network electrical model. Energy storage consumes surplus
or supplies unmet demand, with explicit efficiency rounding and loss accounting;
it does not charge and discharge simultaneously. Stored energy, delivered energy,
excess and losses reconcile opening energy plus supply. Use shared-service-flow
for distribution and service-work-gating to reserve complete work batches against
power, water, labor or other integer resource constraints. Work reservations are
not execution. Release unused commitments and debit authoritative resources once.

## Negotiation and freight

Offers require known counterparties supplied by the consumer. Counterparty
responses must refer to the current revision and cannot accept their own offer.
Expiry is exclusive. Accepted terms are proposals to fund a delivery contract,
not automatic goods transfer or guaranteed financing. Retain closed negotiation
IDs and handle funding failures explicitly. Carrier fee holds debit existing
payer cash; payment/refund requires trusted authorization and closes the held
fee once. Goods escrow and freight fee escrow are separate balance pools:
include both in conservation checks, use a single authoritative account state
between calls, and coordinate dispatch/arrival/cancellation receipts. Neither
kernel performs routing or certifies delivery. Cross-module atomicity and
persistent action deduplication are consumer responsibilities.

## Households

Time allocation reserves actual member hours within each household. Tasks
are priority ordered, less versatile eligible members are preferred, and an
atomic task that cannot be fully staffed consumes no time. There is no assumed
division of labor, consent or universal household policy: supply only authorized
hours and intentions. Separate tasks may compete for the same time. Wealth
bands use inclusive upper thresholds, final open band, and household-level
median; they include negative net worth. Property values are provided estimates,
not inferred market prices or behavioral traits. Diagnostics should not be
treated as individual knowledge unless the simulation exposes them.

## Sparse scheduling

ActorAgenda composes EventAgenda and the lightweight checkpoint format. One
pending wake per actor; rescheduling replaces its prior wake. Invalidate at
the current agenda tick to wake an actor after a local change. Draining removes
the wake; consumers decide when to schedule it again. A bounded drain reports
whether work remains due. Advance monotonically; never skip mandatory work
because an actor is not visible. Persist authoritative world state and agenda
together at completed step boundaries. Restore verifies the checkpoint through
the existing SHA-256 format and rebuilds the actor-to-event index. Equal due
and priority use the underlying EventAgenda serial order, not lexicographic
actor ID. No actual actor evaluation is performed by this scheduler.

Reference workload: schedule 20,000 actors evenly over 1,000 ticks, drain all
20,000 wake events. A full scan would inspect 20 million actor/tick pairs.
This is a comparison of polling counts, not CPU timing or asymptotic work of
the entire simulation: heap insertion/removal, checkpoint and state costs remain.
Test actual workload and target-device performance before adopting.

## Validation

Run `node --test tests/industrial-decisions.test.mjs`. The integration fixture
combines negotiated goods purchase, funded goods escrow, physical cargo receipt,
one lost unit and separate carrier fee payment, preserving cash and explicit
stock/loss accounting. Tests cover bottleneck ranking, energy rounding, household
reservations and sparse queue restore. Direct synchronous execution passed all
twelve cases; the direct harness substitutes a digest shim for Node crypto,
so native Node CI is required for real checkpoint integrity verification.

Next: multi-period investment scenarios, actual energy networks, regional
production/household integration and time-resolved freight, measured large-scale
simulation performance and selectively justified native ports. No consumer
changes or claims of a complete calibrated economy.
