# Societal lifecycle and material logistics

These are independent simulation kernels. No mandatory world framework,
game-specific economy, automatic global state, or engine dependency.
All are dependency-free except supply-dispatch.mjs, which uses the existing
pathfinding Heap. Use only the needed entry points.

## Deterioration and investment

| Module | Contract |
|---|---|
| asset-deterioration.mjs | Condition in [0,1], age, explicit wear rates and usage/weather/overload exposure, instantaneous shock, degraded/failed service capacity receipts. |
| maintenance-work.mjs | Ordered atomic work batches consume integer labor and material bills; repairs increase condition up to 1; upgrades increase integer capacity/level. |
| maintenance-priority.mjs | Emergency-first ranking of feasible projects by weighted service/risk/growth benefit per cost. |
| salvage-materials.mjs | Remove requested asset, recover integer fraction of embodied materials based on condition/recovery/efficiency, report waste. |
| construction-projects.mjs | Persistent stage/progress, per-batch labor and material costs, explicit prerequisites and completion receipts. |

Deterioration uses exponential condition loss for ordinary wear, with
instantaneous fractional shock even at dt=0. Rates are model parameters, not
material engineering data. Capacity is zero at or below failureThreshold,
linearly reduced below operatingThreshold, nominal above it. A failed asset can
be repaired in this abstraction; consumers may forbid repair or require
replacement using their own policy. Maintenance repair orders that reach full
condition are complete; batch quantities are integer. Upgrade capacity applies
per completed work batch and does not automatically restore condition.
Construction handles at most one stage per project per tick, with prerequisites
evaluated at opening; the caller commissions new assets only from completion
receipts, not from a project name. Completed projects should remain in the input
or be replaced with an explicit prerequisite adapter. Material bills describe
consumption, not automatically embodied material; track embodied materials
separately before permitting salvage. Salvage removes whole assets; a condition
zero asset yields no reusable material in this simple model. No demolition
labor, structural collapse, or repair/replacement optimization is implicit.

## Material supply and transport

| Module | Contract |
|---|---|
| stock-replenishment.mjs | Inventory position = onHand + inbound - committed; reorder threshold/target, protected reserve and surplus. |
| material-bills.mjs | Priority forecast of project demand, on-hand and inbound coverage, shortages, no stock mutation. |
| supply-dispatch.mjs | Multi-source shortest paths from depots with exportable stock; priority requests, shared per-window route capacity, integer load units and shipment receipts. |
| freight-transit.mjs | Aggregate remaining ticks, delivery and explicit losses. |
| freight-network.mjs | Alternative detailed execution, explicit route-leg waiting and traversal, actual departure competition and closure. |
| infrastructure-condition.mjs | Convert nominal edges and explicit component condition into capacity, cost and traversal ticks; weakest component limits link. |

Dispatch subtracts goods from source inventory when a shipment is created.
Reserve includes any local committed stock that must not be exported; the
replenishment surplus is advisory, so adapt policies to freight reserve fields.
Requests represent net inbound needs, not raw total demand; subtract local
stock and already inbound quantities explicitly. Positive-cost Dijkstra
chooses the cheapest available source/route and reallocates after exhausting
stock or edge capacity. Edge costs are routing preferences, not payments.
Load unit is positive integer per unit of cargo. Whole-path capacity is
charged in the dispatch window. This is a greedy policy, not optimal
multicommodity flow or a time-expanded reservation calendar.

Choose exactly one transit executor for a shipment. Aggregate transit uses
remaining ticks and explicit loss receipts. Detailed freight network uses
leg and legRemaining instead (missing values start at leg 0, waiting);
ignore aggregate remaining in detailed mode. A departed leg takes its
recorded ticks to arrive, with no same-tick onward departure. Each tick admits
whole shipments using current edge capacity; existing in-flight shipments
continue even if the edge closes. Capacity is departure throughput, not
maximum simultaneous occupancy. Missing edges/changed route topology are
invalid: retain closed links with capacity 0 or explicitly reroute before
execution. No implicit reroute, splitting, physical vehicle fleets, spoilage
or financial settlement in detailed mode; a shipment larger than capacity
waits until caller splits it or capacity recovers. Unique dispatchId required
per dispatch; persist accepted state/receipts to avoid replay.

Condition infrastructure from nominal designs every tick, never from the
already degraded output. Lowest required component condition controls capacity
and penalty. Route capacity uses a small tolerance at integer boundaries.
Closed links have capacity 0. Cost and ticks stay within dispatch bounds.

Material forecasts allocate in priority order for planning only; allocations
are not atomic job reservations. Partial allocation to an unready job may
reduce coverage of later jobs. Actual work validates and consumes physical
stock atomically in its own order. Use consistent priorities and local
inventory authority.

## Labor, population and services

| Module | Contract |
|---|---|
| workforce-allocation.mjs | Priority jobs, all-required skill tags, integer available hours, specialist-first greedy assignment. |
| skill-cohorts.mjs | Training transfers existing people between cohorts using seats, teacher hours, materials. |
| service-dependencies.mjs | DAG of service capacity with prerequisite availability fractions; coverage/unmet demand and cycle detection. |
| essential-consumption.mjs | Priority per-capita integer needs, stock consumption and weighted/minimum coverage. |
| settlement-demography.mjs | Abstract deterministic population births/deaths with fractional carry, housing limits, conditions and attractiveness. |
| settlement-migration.mjs | Explicit willing population, opening housing/job vacancies, allowed directed movement links, friction and attractiveness. |

Workforce allocation is greedy, not a maximum skill matching optimizer;
use the existing capacity matching kernel where exact matching is needed.
Training changes skill categories, not population; graduates cannot retrain
in the same tick from incoming cohorts. Caller reconciles labor pools with
population and available time. Service dependencies propagate availability
ratios, not resource consumption; multiple dependents can each see the
same upstream available capacity. Allocate shared capacity separately.
No cyclic service model; cycles return an explicit status without publishing
partial service state. Essentials consume integer stock in priority order;
for zero demand coverage is 1. Demography uses abstract rates per tick with
dt <= 1, existing overcrowding does not remove people, housing only restricts
new births. Fractional carry is deterministic and not an individual stochastic
model. Employment affects attractiveness, not birth/death directly. Migration
only considers explicit willing movers, attractiveness gains, route capacity,
opening housing and vacant jobs; destination jobs are decremented by arrivals,
source job changes are external. Recompute willingness, conditions, job
vacancies and labor pools per tick. No political or cultural model, no
individual-level coercion, no scientifically calibrated rates.

## Practical integration sequence

1. Advance wear from actual previous usage, exposure and damage events.
2. Derive effective road/utility capacity and receive freight arrivals.
3. Allocate labor and local materials to repairs, improvement and construction.
4. Apply completed asset receipts, then evaluate services and essential stock.
5. Advance demography, migration and skills; update housing/jobs/workforce.
6. Forecast work bills and replenishment net of inbound cargo, reserve local
   essentials and dispatch shipments on current links.
7. Persist stock, work progress, shipment state and population. Record receipts;
   compare conservation before/after, separating consumption and sources.

These phases are a suggested example, not mandated. A game may use daily
coarse simulation, per-tick factory simulation, or individual agents making
local decisions. Avoid running two inventory authorities for the same stock.

## Repeatable comparison

    node examples/societal-lifecycle.mjs /tmp/lifecycle.json
    node --test tests/societal-lifecycle.test.mjs

The example compares identical 24-day worlds with and without maintenance
and emergency reserve policy, a shock on day 8, queued freight, housing
construction and food-driven demography. It deliberately uses accelerated
illustrative rates. It records the full timeline and material residuals;
the current reference run ends at 20 versus 2 inhabitants, with 0 versus 14
shortage days, and zero food and stone residual in both. This does not claim
a general optimal policy or real-world prediction. The comparison uses a
finite initial farm stock, not automatic food creation; long runs will need
production/imports. The integration test also exercises emergency salvage
when local stock is insufficient.

Next: ongoing production/workforce coupling, construction materials embodied
in assets, actual shared service flow, risk and redundancy planning,
depreciation/financing budgets, household-specific needs and heterogeneous
local-agent decisions; native packed ports only where profiling shows need.
