# Decentralized development kernels

Sixteen standalone, dependency-free portable JS modules complement
[societal lifecycle](societal-lifecycle.md). They are pure proposals or
explicit immutable state updates, not a world controller. A consumer owns
time, actor knowledge, authorization, transaction boundaries and persistence.

## Preventive maintenance and embodied resources

| Entry | Contract |
|---|---|
| maintenance-forecast.mjs | Constant assumed exponential hazard; estimates service/failure crossing times, projected condition, procurement lead-time urgency, and repair batch estimates. |
| asset-inspection.mjs | Prioritized, labor-limited inspections with stable seeded bounded errors and estimate intervals. |
| embodied-materials.mjs | Trusted consumed-material receipts split into embodied quantity and waste, with persistent applied receipt IDs. |
| asset-replacement.mjs | Discounted finite-horizon comparison of explicit keep/repair/replace/upgrade alternatives, cost and service forecasts. |

Forecasting does not know true condition unless the caller supplies it.
Use inspection estimates or conservative lower bounds. Thresholds at zero
are unreachable in finite exponential time except if condition is already
zero; null means no predicted crossing under these assumptions. A horizon
plus lead-time window marks due projects; repair batch estimates use condition
at lead time, not at the end of the horizon. Inspections consume specified
hours, sample independently by inspection ID and asset ID, and never return
true condition as a separate field. Error bounds are model bounds, not
statistical confidence intervals.

Embodied receipts do not consume stock: apply only after a successful
construction/maintenance transaction. Every receipt has a stable globally
unique ID and per-material consumed quantity, embodied quantity, recovery
fraction. Persist the updated assets and applied IDs atomically with the
work/stock transaction; duplicate IDs cannot credit material twice. This
does not authenticate receipts or detect a conflicting payload under the
same ID. Recovery classes must match when combining the same material ID.
Waste is explicit. Feed embodied stock to salvageAssets after applying
asset condition and demolition policy. The history budget is a hard bound;
no automatic receipt pruning or reuse of IDs.

Replacement analysis uses caller-supplied nonnegative period costs and
service values in a common unit, and optional terminal salvage. Capital
cost is at opening, all other flows at period end. It is deterministic,
not a calibrated reliability or life-cycle cost prediction.

## Local economic decisions

| Entry | Contract |
|---|---|
| household-demand.mjs | Purchase intentions using observed prices, inventory targets, willingness to pay, priority and protected cash. |
| enterprise-planning.mjs | Rank recipe contribution per labor hour using local estimates; reserve actual opening input stock, expected output demand and wage budget. |
| local-price-adjustment.mjs | Adaptive integer posted price from observed demand fill and excess stock, with bounded proportional adjustment and fractional carry. |
| labor-market.mjs | Bilateral eligible offers, worker/employer hours, skills, minimum wage and employer budget commitments. |
| treasury-transfers.mjs | Ordered balanced integer transfers with payer reserves and partial/all-or-nothing obligations. |
| capital-project-selection.mjs | Exact bounded 0/1 knapsack over integer project costs and independent additive value. |
| stock-aging.mjs | Expire lots by tick, then issue stock earliest-expiry-first, oldest-created-next, with consumption and expiry receipts. |

Household need targets for the same good are cumulative inventory targets,
not separate amounts to add. Purchase intentions are not guaranteed fills;
reconcile against actual market receipts. Enterprise planning requires
on-hand inputs and sufficient estimated demand for every output. Input buy
prices represent opportunity cost, not automatic purchases. Margin excludes
capital, fixed costs, transport and taxes unless represented by the consumer.
It does not assume wage commitments or sales actually settle. Output stock
and revenues are not reused during planning. Feed approved plans to
productionTick after labor and input authority are verified. Labor matching
is greedy preference/wage order, not a stable matching or global optimum;
the caller supplies mutually acceptable contacts and preferences. Contracts
are commitments; settle only after accepted work using treasury or an
authoritative resource ledger. Treasury may reuse cash received earlier in
the same ordered batch; priority controls sequence. No credit creation,
tax-rate policy, debt, bank, or securities model is implicit.

Price changes are heuristics, not market-clearing prices. Carry preserves
sub-unit movements until an actual bound would be crossed. Rounding can
exceed the proportional bound by one unit. Use realized receipts as inputs
and recompute each period. Capital selection is exact for independent
projects only: no dependencies, interactions, recurring budgets, uncertainty,
or multiple resources. Bound (budget+1)*eligible projects; no partial answer
on budget stop. Stock aging uses absolute ticks, with expiry at expires <= tick;
null means nonperishable. No cold-chain model or automatic lot transfer.

## Infrastructure, settlement and knowledge

| Entry | Contract |
|---|---|
| shared-service-flow.mjs | Greedy shared provider capacity across explicit compatible provider-consumer links, priority then link cost. |
| fleet-dispatch.mjs | Assign whole jobs to fitting idle vehicles at pickup, tags and explicit trip duration, arrival receipts. |
| settlement-founding.mjs | Rank explicit voluntary founding proposals; atomically transfer willing population, startup cash and goods to unoccupied sites. |
| settlement-continuity.mjs | Hysteretic active/declining/abandoned lifecycle based on observed population and viability. |
| knowledge-diffusion.mjs | Ordered teaching contacts use opening knowledge, finite teacher effort and explicit learning rates. |

Service allocation prevents double promises at a provider, but is not a
multihop network flow solver or electrical load-flow model. For dependencies,
combine with evaluateServices using prior/explicit capacity state. The
fleet module represents vehicle occupancy only. It does not own goods,
reserve road capacity, route, consume fuel, pay drivers or split jobs.
Use freight network and stock authority separately; coordinate job IDs
and arrival receipts. A trip that has started retains its duration. IDs
are protected while active and in the tick they arrive; persist completed
job IDs or remove accepted jobs from the caller queue to avoid replay.
Repositioning is an explicit job. No independent depot movement is assumed.

Founding uses explicit proposal suitability and risk, not hidden world
truth. Moves are instantaneous at commit; stage actual travel and site
preparation separately if required. Existing founders and startup stocks
are deducted at source, not created. Site occupancy is claimed once.
Continuity uses sustained poor conditions and a higher recovery threshold;
only zero-population sites may transition to abandoned, and abandoned sites
require explicit reoccupation. No implicit population death or asset disposal.
Knowledge transfer copies learning rather than conserving knowledge as a
commodity; teacher effort is conserved. A learner cannot relay new knowledge
until the next step. This is an abstract proficiency model, not individual
cognition or research discovery.

## Suggested composition

1. Agents inspect assets and maintain private observations; forecast likely
   deterioration with their own assumptions and supply lead time.
2. Households estimate needs and propose purchases; businesses evaluate
   production and issue local labor offers.
3. Match accepted work, reserve stock/cash, execute production, settle
   actual wages, purchases and public transfers. Track perishable lots.
4. Institutions compare maintenance/replacement/investment proposals using
   observed risks, costs and budgets. Allocate shared services.
5. Dispatch freight and assign vehicles using explicit accepted job receipts,
   then process arrivals; avoid two systems crediting the same goods.
6. Apply work receipts, including embodied/waste allocation. Track salvage
   from decommissioned assets through stock receipts.
7. Residents may propose founding or migration; track voluntary commitments,
   local site knowledge, startup materials, and settlement continuity.
8. Teaching and learning influence the next tick's skills and decisions.

The regression fixture connects private business planning, labor contracts,
production, wages/taxes, regional trade and actual maintenance. Tests also
verify exact capital selection against exhaustive subsets across 100
small portfolios, replay-safe material receipts, stock/people/cash
accounting, and non-cascading teaching.

Run `node --test tests/decentralized-development.test.mjs`.
No engine integration or target-device performance results yet. These
modules intentionally do not claim to be a complete integrated economy,
physical freight solver, or calibrated social model.
