# Utility development and regional agents

Eleven standalone reference tools complement [industrial decisions](industrial-decisions.md)
and [industrial logistics](industrial-logistics.md). All are independently adoptable;
no engine dependencies or global actor knowledge.

| Entry | Contract |
|---|---|
| utility-network.mjs | Priority multi-hop allocation with shared link and source capacity. |
| utility-outages.mjs | Consecutive observation thresholds and hysteresis for interruption/restoration. |
| utility-billing.mjs | Actual delivered units, tariffs, affordable payment and unpaid balances. |
| investment-scenarios.mjs | Weighted discounted returns and worst-case period-by-period liquidity. |
| public-project-finance.mjs | Approved capital escrow, explicit disbursement and closing refund. |
| enterprise-performance.mjs | Local rolling estimates from actual operating observations. |
| occupational-choice.mjs | Known affordable voluntary retraining/occupation intentions. |
| apprenticeship-contracts.mjs | Persistent skill training with explicit learner and teacher hours and materials. |
| labor-mobility.mjs | Joint job and housing reservations for voluntary moves. |
| local-observation-index.mjs | Revisioned local topic subscriptions and targeted notification IDs. |
| revisioned-entities.mjs | Atomic touched-row updates with optimistic revision checks. |

## Utilities and public investment

Utility dispatch uses backward shortest-hop searches from each prioritized load
to remaining sources, following directed edges correctly. Undirected edge
capacity is shared across directions; each allocation consumes actual source
and link capacity. It is an integer resource-flow approximation, not
alternating-current load flow, pressure simulation, physical line losses,
minimum-cost flow, or maximum-flow optimization. Greedy allocation can leave
feasible alternative routings unused. Separate distinct utility commodities.
Budget exhaustion returns explicitly partial dispatch results; do not interpret
unprocessed loads as physical outages. Use authoritative allocations only.
Electricity generation and conversion losses are separate modules. Actual
service demand should be derived from actor intentions.

Outage tracking expects one observation per load per integer tick. Gaps reset
consecutive counters; missing observations do not imply service failure.
Outage starts at the threshold-crossing observation, not an inferred earlier
instant. The recovery event reports duration since recorded outage. Utility
billing settles actual delivered units from existing cash and protects account
reserves. Unpaid amounts are receipts for separate arrears/debt models, not
automatically persisted receivables. A billed service may already have been
consumed despite nonpayment; prepayment, disconnection policy and credit
approval are external. Deduplicate delivery IDs across calls.

Investment scenarios use supplied positive relative weights, integer net
period cashflows and capital outlay at time zero. Discounted expected value,
worst scenario and liquidity shortfall are advisory estimates, not calibrated
forecasts; all scenarios must protect reserve for a liquid result. No implicit
portfolio optimization or approval. Public project finance transfers actual
sponsor cash into separate escrow, authorizes payees explicitly and refunds
only the unspent balance on closing. Closing is not proof that construction
finished. The caller authenticates work receipts, persists processed payout
IDs across calls, and commits asset commissioning only after actual work.
Include project escrow in financial reconciliation. Distinct accounts and
funding books must not represent the same cash twice.

## Occupations and household mobility

Occupational-choice proposals use current income, expected local earnings,
training money/time, preference and switching inertia. Score compares values
in caller-chosen units over an explicitly chosen decision horizon. Known,
willing and affordable options only; no job or training guarantee. Training
money is checked, not transferred. Apprenticeship contracts preserve progress,
consume explicit teacher/student hours and materials per unit, and grant
the named skill at completion; no automatic salary, tuition, proficiency
curve or placement. One active contract per person in this model. Closed IDs
are retained. Contract progress and program definitions must be restored
consistently. Tuition/wages are external transfers. Labor mobility reserves
whole households against both opening housing and job capacities, with
explicit cost, consent and known destination. This does not spend cash,
release origin capacity, move agents or allocate actual jobs. Physical travel
and destination admission require subsequent authoritative transactions.

## Local knowledge and state architecture

Enterprise performance uses exponential smoothing of supplied actual realized
revenue/expense, unfilled orders and utilization. No hidden demand, market
forecast, or objective preference is inferred. Observations are at most one
per actor per tick. Time gaps do not add invented observations.

LocalObservationIndex keeps topic-to-agent and agent-to-topic indexes;
publishing a newer revision returns stable sorted subscriber IDs. Subscription
authority and observation visibility belong to the consumer. Notifications
contain no truth assertion or automatic payload; the actor queries its
authorized local observation. Duplicate/older revisions do not wake agents.
A topic's revision may only be forgotten after all subscribers are removed;
callers must avoid stale revision reuse if reintroducing topics. Persist
snapshot alongside authoritative state. This is not cross-thread messaging.

RevisionedEntities is a synchronous optimistic entity store for
structured-cloneable values. A commit checks all expected revisions before
publication, clones only supplied values, and applies one monotonic epoch to
all changed rows. A conflict or capacity failure publishes no changes.
Reads return detached rows. Deletion/recreation receives a fresh revision,
preventing stale updates from overwriting a new row. Expected null means
currently absent, not absence throughout all intervening history. For plans
depending on read-only rows, validate them in caller-owned logic; the store
does not implement general serializable transactions or read sets. Snapshot
and restore still copy the complete store; payload size and serialization
are consumer responsibilities. Use ordinary bounded plain records for
portable saves. The scheduler and store are single-thread reference tools,
not concurrency synchronization primitives. Native ports and benchmarked
runtime performance remain separate work.

The integration test creates 100 independently scheduled actors subscribed
to ten local districts. One district revision invalidates exactly ten
actors; only their rows change before all later scheduled wakes. Compose
with ActorAgenda, resource ledgers and checkpoint boundaries. This is
functional validation, not measured device performance.

## Utility development example

    node examples/utility-development.mjs /tmp/utility-development.json
    node --test tests/utility-development-kernels.test.mjs tests/utility-development-example.test.mjs

Eight households (one person each), a mill, a power provider, a town treasury
and builders use actual cash, wage and owner transfers. Initially only two
people are industrially skilled. Manual output uses more labor and fewer
service units; powered output consumes finite fuel and grid capacity. Training
has a fixed teacher budget and materials, triggered by previously observed
unfilled orders/work. The town funds projects after sustained power shortage
using illustrative low/high cashflow scenarios, not learned project-specific
causal return estimates. A three-tick delay stands in for construction; no
physical construction material bill is modeled for the expansion. Repair
consumes an abstract grain resource and fixed labor. Harvest/fuel sources
are explicit bounded exogenous additions, not simulated mining or ecology.
Fuel drought occurs at ticks 45–55 and line damage at tick 70. Cash, fuel,
grain, food and generated energy residuals are verified every tick. Manual
fallback and work gating limit actual production; unused reservations
are not debited.

Seed 17, 160 periods:
| Policy | Food coverage | Unmet power | Expansions | Trained | Wasted energy |
|---|---:|---:|---:|---:|---:|
| Investment, training, upkeep | 90.08% | 160 | 3 | 6 | 14 |
| No expansion | 94.22% | 654 | 0 | 6 | 28 |
| No training | 76.41% | 213 | 3 | 0 | 15 |
| No upkeep | 83.28% | 1697 | 3 | 6 | 1003 |

All have zero accounting residuals. No-expansion food access exceeds the
full-policy case in this configuration: labor-intensive manual production
and financial circulation differ. These are illustrative policy bundles,
not causal real-world predictions. Fixed population, fixed price, stylized
recipes, centrally configured ownership/teacher budget, bounded project
count and no physical delivery in this particular example. The regional
history and industrial-chain examples remain distinct; a unified
multi-generation world is not yet implemented. Ten additional 400-period
runs across seeds and policies conserve all five accounting dimensions.
Fifteen regression cases passed direct execution, including targeted wakes
and multi-seed runs. Actual Node/Godot CI is required for full verification;
the direct execution harness uses a checkpoint digest shim and not a
target-device performance benchmark.

Next: integrate actual asynchronous transport and multi-generational
household/enterprise history, configurable demographic transitions,
institutional ownership and credit, non-scripted local project appraisal,
physical construction, event-driven coordination, and performance profiling.
