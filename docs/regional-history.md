# Regional history and development

Ten independent portable JS kernels plus a reproducible 150-year example.
No mandatory simulation controller, real-world institutional policy, or
automatic authoritative state ownership.

| Module | Contract |
|---|---|
| land-tenure.mjs | Explicit parcel sale/lease, consent, owner authority, cash reserve, expiration. |
| parcel-development.mjs | Reserve parcel area and service capacity against explicit authorized use. |
| institution-charters.mjs | Found, amend, dissolve with support and authorization; dissolution requires cleared holdings and obligations. |
| agreement-compliance.mjs | Assess observed numeric clauses; missing evidence stays unknown. |
| credit-clearing.mjs | Least funded fixed point of integer priority claims in a closed cash network. |
| historical-records.mjs | Stable-ID event records with existing, nonfuture causal parents. |
| archive-preservation.mjs | Condition decay, readable threshold and resource-consuming maintenance. |
| cultural-divergence.mjs | Synchronous local trait-frequency influence and explicit innovations. |
| renewable-harvest.mjs | Capacity-bounded stock regeneration, fractional carry, labor-limited harvest. |
| local-opportunity-memory.mjs | Local exponential moving estimate from observations, rejecting stale reports. |

## Ownership, institutions and agreements

Land tenure uses existing owner and account IDs. Lease is prepaid, grants
exclusive use until the supplied tick, and blocks sale or another lease
while active. This is a deliberately simple policy, not a universal property
law or periodic rent system. Use scheduled obligations for separate rent
contracts and reconcile them explicitly. No parcel subdivision, inheritance,
eviction or title registration beyond the supplied state.

Development reservations are not construction. Use actual parcel controller
(owner or tenant under caller policy), allowed uses, occupied/reserved area
and service commitments. The consumer must release cancelled reservations,
commission completed projects and prevent double counting reservations as
built assets. Charters describe institution identity and opaque rule IDs.
Founding starts empty; membership and asset transfers must occur through
other transactions. Dissolution requires zero members, asset count, cash
and liabilities in supplied state. Agreement assessment uses explicit
observations and inclusive bounds; no automatic enforcement, adjudication,
or inference of intent.

## Credit network

The clearing kernel starts all estimated payments at zero and updates
synchronously from opening cash, protected reserves and prior-round incoming
payments. Each debtor pays claims in stable ascending ID priority, not
proportionally. This defines a monotone bounded iteration; when converged
it returns the least funded fixed point. Unfunded circular obligations do
not spontaneously settle through netting. Cash is conserved; unpaid claims
are returned rather than written off. With insufficient rounds/checks,
no partial cash settlement is published. Claims are due amounts only,
not full underlying loan books. Consumer chooses priorities/IDs, supplies
all relevant accounts, applies receipts once to actual liabilities and
handles default, collateral and legal eligibility separately. This is an
abstract game mechanism, not a general banking clearing standard.

## Records, resources and culture

Historical parents must already exist in append order and cannot occur
after their child. No automatic discovery of causality or authenticity.
Duplicate IDs are not re-appended; persist unique IDs and verify payloads
externally. Archive condition is separate from record contents. The
readability threshold does not automatically erase records or restore
lost knowledge; consumers define recovery and backup behavior. Repair
uses actual hours and material bills.

Renewable stocks use exponential approach toward capacity and explicit
fractional carry. Regeneration is an explicit environmental source;
harvesting moves stock into a receipt, not automatically an inventory.
Reserve is protected per request; use consistent policies. The model
allows regrowth from zero stock (external renewal proxy), so it is not
a population-extinction model. No seasonality beyond supplied rates/dt.
Opportunity memory stores a local estimate, sample count and observation
tick; older observations are rejected. No automatic forgetting; readers
decide how to discount age, and must avoid replaying accepted observations.

Culture operates on independent trait frequencies in [0,1], not a
distribution over mutually exclusive identities. Contacts read opening
frequencies, combine weighted influences, and update simultaneously.
Innovations provide explicit local target/weight; no universal culture
ranking, inferred moral value, random mutation, or individual conversion.
Use plural affiliations and local belief models for actual membership.

## Long-duration regional example

    node examples/regional-history.mjs /tmp/regional-history.json
    node --test tests/regional-history*.test.mjs

The example connects renewable production, actual harvest labor, essential
consumption, finite cash, direct regional trade, road wear and repairs,
construction, demographic growth, migration, resource-limited research,
local knowledge teaching, technology installation, cultural contacts,
and event recording. Three settlements start with 100 inhabitants, finite
stock, cash and distinct cultural frequencies. The same seeded weather
sequence includes a road shock in year 35 and five-year ridge drought.
Connected policy maintains roads and permits direct trade, migration and
teaching; isolated policy disables these and road repairs. It is a
comparison of policy bundles, not a causal estimate of connectivity alone.

Seed 17, 150 years:

| Metric | Connected | Isolated |
|---|---:|---:|
| Population | 222 | 219 |
| Discoveries | 1 | 3 |
| Adoptions | 3 | 3 |
| Migration people-moves | 103 | 0 |
| Food traded units | 1744 | 0 |
| Housing projects | 24 | 20 |
| Road repair batches | 44 | 0 |
| Food, wood, population and cash residuals | all zero | all zero |

All quantities use illustrative game rates. Towns are aggregate actors,
not simulated individual households, firms or generations of named people.
Irrigation reduces harvest labor cost, not physical water demand; cultural
innovations use configured local targets. Trade is immediate at annual
resolution; no freight transit or actual vehicle simulation in this example.
Migration willingness is an explicit shortage policy and does not transfer
personal assets. History records actual completion events; causal parents
are optional, and this example does not infer causality. Land tenure,
credit clearing, archives and institution charters are standalone tested
tools, not all integrated into the example. No device benchmark or native
Godot port yet.

The regression suite includes the reference comparison plus five additional
seeds over 250 years in both policies, with conservation checks. Future
work should integrate individual households/firms, credit network and
property ownership, local information-limited choices, institution
founding and dissolution, true long-term production chains and performance
profiling before scaling to thousands of settlements.
