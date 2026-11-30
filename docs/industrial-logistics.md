# Industrial logistics and capital

Eleven dependency-free reference kernels extend [local economy](local-economy.md),
[societal lifecycle](societal-lifecycle.md) and [regional history](regional-history.md).
No mandatory controller. The caller owns authority, actor knowledge, tick
boundaries, durable receipt IDs, and publication of coordinated transactions.

| Entry | Contract |
|---|---|
| delivery-contracts.mjs | Funded purchase escrow, dispatch from actual surplus, partial shipments, delivery/loss settlement and cancellation of unsent quantities. |
| machine-capacity.mjs | Condition-derated machine hours and explicit installed technique requirements. |
| capital-expansion.mjs | Budget-constrained proposals from observed demand, utilization and estimated payback. |
| warehouse-capacity.mjs | Priority allocation of available integer storage volume to incoming requests. |
| industrial-work-planning.mjs | Greedy exclusive machine selection, skill matching, material and labor reservations. |
| inventory-reconciliation.mjs | Exact custody/source/sink reconciliation by owner and resource. |
| delivery-risk.mjs | Seeded per-unit cargo risk, bounded work, explicit protection. |
| event-wake-planning.mjs | Select due or invalidated independent actors with priority and a bounded ready batch. |
| storage-commitments.mjs | Persistent named space reservations, receipt, release and withdrawal. |
| production-interruptions.mjs | Authorized cancellation of active jobs with input recovery and waste. |
| project-commissioning.mjs | Commission actual completed construction into a unique asset exactly once. |

## Delivery and custody

Fund a contract from buyer cash above reserve. Each contract records agreed
quantity, price, unsent, in-transit, delivered, lost, cancelled and escrow.
Opening deducts full consideration; it does not guarantee seller stock or
reserve stock for the contract. Dispatch debits seller's actual available
stock above its goods reserve and establishes a unique shipment. Resolve a
shipment once, with delivered+lost equal to shipment quantity. Credit buyer
goods and seller cash for delivered units, refund lost units to buyer.
Cancel only the unsent remainder and refund that escrow; already-dispatched
cargo remains in transit. This is one explicit risk-allocation policy, not
a universal trade rule. Freight charges, insurance, delivery deadlines,
default, legal disputes and negotiation are external.

Persist contract and shipment histories, including closed IDs, and all
cash/stock balances together. Restore verifies in-transit and resolved
cargo totals against contract counts. Each call is ordered and returns a
new state; caller authenticates all actions, authorizes cancellation and
coordinates the fleet/route and cargo transaction so a vehicle cannot leave
with a rejected dispatch. Arrival receipts are trusted inputs; the contract
module does not itself simulate time, route or losses. Do not also credit
the same stock through freight-transit. Replays of closed contracts or
shipments cannot settle twice. Rejected action IDs are not persistent.
There is no automatic expiry/pruning, and validation scans all supplied
records: partition/checkpoint histories deliberately for large simulations.

Inventory reconciliation accepts explicit integer movement legs between
custodians. Null from = source, null to = sink; never omit actual conversion,
consumption, expiry, cargo loss or interruption recovery. Use separate good
IDs for different materials. Work-in-progress input custody can be modeled
as its own owner until conversion or counted as an explicit conversion sink
at start with recovered input credited on cancellation, but do not mix the
two conventions. Reconciliation uses BigInt internally and rejects unsafe
output totals. It does not execute or authorize transfers.

Cargo risk samples each unit with an independent seeded pseudo-random draw
using journey and shipment IDs; choose a new journey ID for a new exposure.
Protection scales risk. Work is linear in total units and returns no partial
result on budget exhaustion. This is illustrative stochastic loss, not a
physical or empirically calibrated damage model.

## Warehouses, production and capital

Warehouse allocation is a stateless advisory volume allocation. Persistent
storage commitments instead derive reserved volume from live named
reservations and update occupied volume on receipt. Receiving less than
reserved releases unused volume. Existing commitments remain valid even
after a capacity reduction; the consumer must handle overfull facilities.
Withdrawals reduce occupancy and are not durable-idempotent across calls.
The storage model does not own actual inventory, handle physical packing or
track item identity. Pair a unique accepted arrival with both custody and
storage updates; do not independently reserve the same space twice.

Machine capacity is a linear fraction between failure and full condition,
then floor to integer hours (floating-point boundary rounding can differ by
one unit). Requirements include known installed tags, not the actor's
research knowledge. Industrial work planning is greedy priority order,
smallest compatible idle station, then less versatile available workers.
Only feasible orders reserve their machine, worker hours and materials;
partial tentative worker selections are not committed. Each station
handles one order in the batch. Reservations are intentions, not
authoritative wage/stock transactions. Supply explicit local worker pool;
no hidden recruitment. Use production-jobs for the actual start and finish.

Interrupted jobs are explicitly cancelled only with authority; recover
floor(input * recovery) and report waste. Cancelled outputs do not exist.
No automatic partial output, repair or equipment damage. Use machine failure
receipts as the policy input. Job removal prevents a repeated cancellation;
retain completed IDs externally when needed.

Capital expansion is a greedy advisory rank by estimated simple payback
with minimum utilization, observed unmet demand and protected cash.
It can make poor investments from incomplete estimates. The cost is a
caller estimate, not a payment. Commissioning requires a project already
complete, a distinct asset ID and an uncommissioned project ID. It does not
revalidate construction bills or derive the asset's design; caller supplies
trusted project state and an approved asset specification. Persist
commissioned IDs even after assets are destroyed. Construction, wages,
materials and financing are separate actual transactions.

The wake planner scans supplied actors once, selects those due or explicitly
invalidated, and returns deferred IDs and next pending tick. It does not
advance actor state. Persist unserved invalidations and set new wake times
after accepted work; do not drop deferred actors. For large sparse worlds
use the existing event agenda/heap rather than scanning every actor per
simulation tick. No measured native or mobile performance improvement.

## Industrial chain example

    node examples/industrial-chain.mjs /tmp/industrial-chain.json
    node --test tests/industrial-logistics.test.mjs tests/industrial-chain-example.test.mjs

Three businesses form a loop: mine produces ore, smelter converts ore to
metal, workshop converts metal to tools, mine consumes tools. Three carts
have explicit pickup/depot locations, travel duration, occupied cargo and
empty return journeys. All cargo purchases are funded through escrow.
Loss refunds and seller payments occur on arrival. Roads and machines
degrade with explicit usage; shocks occur at ticks 45 and 85. Maintenance
uses existing inputs; new forge requires actual construction labor payment
and material batches, followed by commissioning. Per-tick total cash
(including escrow), goods in account stock and in-transit quantities
reconcile against explicit production, use and loss. Production inputs are
accounted as consumed at job start, recovery as a source; output is only
credited on completion. This example checks each good separately, not
physical mass equivalence of different recipes.

Seed 17, 160 ticks: maintained+expansion completes 37 manufacturing jobs,
delivers 183 units, loses 7, completes 33 repairs, commissions one forge
with 18 paid to builders, zero road-closure ticks; maintenance-only completes
40 jobs and delivers 191 units; neglect completes 16 jobs and delivers 73
units with 116 aggregate road-closure ticks. Cash including escrow remains
540 and all ore/metal/tool residuals are zero every tick. Eight further
400-tick runs span seeds and policy choices; all 3200 ticks reconcile.
Expansion did not improve throughput in this scenario, a useful bottleneck
counterexample rather than evidence about actual industrial investment.

The example uses fixed prices, fixed labor budgets and explicit simplified
harvest source, known trading contacts, one cart per lane, an illustrative
route-capacity rule, no labor wage simulation except capital payment, no
household demographics or calibrated economics. Road closure applies to
new departures, not already in-flight trips. Buyers observe posted stock
and route conditions directly in this demonstration; full private message
propagation and dynamic routing remain optional integration work. No target
device benchmark or native port is claimed.

Next: bottleneck-aware investment using observed queue/throughput receipts,
actual fleet enlargement and route planning, persistent order books,
escrow-backed freight fees and insurance, multi-enterprise/household economy
with property and credit, event-driven bounded historical archives and
regional population integration. Preserve modularity and explicit authority.
