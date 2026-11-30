# Technology, culture, finance and local communication

Fourteen independent portable reference kernels extend the decentralized
development suite. All are dependency-free. The consumer owns the clock,
subjective observations, authorization, settlement of transactions and persistence.
These are game abstractions, not calibrated economic, psychological or religious
models. No real-world religion catalog, normative doctrine, or demographic assumptions.

| Entry | Contract |
|---|---|
| research-progress.mjs | Persistent deterministic research units, opening knowledge prerequisites, per-unit labor and materials. |
| experimental-discovery.mjs | Seeded local trial success, explicit candidate hypotheses and costs, stops on discovery. |
| technology-adoption.mjs | Known techniques installed on explicit assets only after paying capital goods and hours. |
| enterprise-lifecycle.mjs | Sustained margin, reserve and demand observations produce expansion or restructuring proposals. |
| enterprise-formation.mjs | Atomic consenting owner contributions of stock and cash into a new business with explicit ownership weights. |
| household-transitions.mjs | Transfer distinct people between explicit households, with consent and destination capacity. |
| credit-contracts.mjs | Bilateral funded loans, simple outstanding-principal interest, integer basis points and fractional carry, repayments. |
| financial-position.mjs | Marked property, cash, loan receivables/debts, net worth from explicit supplied valuations. |
| local-message-network.mjs | One-hop directed links, bandwidth per tick, delay, expiry and delivery receipts. |
| message-inbox.mjs | Bounded local origin-ID deduplication and forwarding proposals with hop limits. |
| local-belief-updates.mjs | Private trust-weighted adjustment of confidence in propositions using explicit reports. |
| tradition-affiliation.mjs | Voluntary single primary affiliation changes including null; preference, switching friction and optional group capacity. |
| community-practices.mjs | Explicit willing attendees, time, venue capacity and material budgets for practices. |
| tradition-branches.mjs | New traditions, reforms, synthesis or schisms with acyclic parent provenance and explicit support/approval. |

## Technology lifecycle

Research completes a known candidate technique; experimental discovery tests
a supplied hypothesis with explicit chance, cost and prerequisites. Neither
generates an unrestricted invention catalog. Candidate generation and useful
technology effects are game-defined. Research prerequisites are opening knowledge;
experiment session IDs must differ for new trials, otherwise draws repeat.
Each successful trial consumes its cost too. Knowledge is local to the supplied
actor; transmit designs through explicit contacts and decide whether recipients
understand them. Adoption requires the technique to be known and any installed
asset prerequisites to be present; successful installation updates tech IDs.
A game chooses the resulting recipe/capacity/effect changes. Adoption orders
are ordered and can use earlier installations in the same call.

## Household and enterprise lifecycle

Household transitions use explicit, consenting group transfers. Supply empty
destination households for formation; empty source IDs are returned for optional
dissolution. No birth, death, marriage law, inheritance, asset or cash transfer
is implicit. Compose with demographic receipts, ownership and treasury authority.
Enterprise formation transfers existing stock and cash once; existing business
IDs prevent duplicate founding. Ownership weights are caller-defined, not
estimated market value. Business distress and expansion are proposals; closure,
layoffs, purchases and new capacity require separate transactions. Existing
closed businesses do not automatically reopen. Use local price and labor models
from decentralized-development.md.

## Finance

Credit offers transfer available cash from lender to borrower on explicit
acceptance, respecting lender reserve. Existing loans accrue simple interest
on opening principal per period, with fractional basis-point carry; new loans
do not accrue until a subsequent call. Payments pay accrued whole-unit interest
before principal, respecting borrower reserve. Zero-balance loan records remain
for ID replay protection; fractional residue is forgiven when paid off.
Persist accepted state and receipts; payment IDs are unique only within a call.
No money creation, compounding interest, amortization schedule, maturity,
collateral enforcement, default or banking policy yet. Financial position
reports supplied valuations, not a market price oracle; receivables and debts
cancel in a closed-account aggregate. Avoid counting ownership shares and the
underlying property twice in consolidated reports.

## Communication and belief

Each network call represents one dispatch tick; delayed deliveries may be
processed later, but the caller must not repeat the same tick to gain bandwidth.
A message in flight retains its arrival tick even if a link disappears. A
message arriving by its expiry tick may be delivered; inbox retention and
forwarding require expiry strictly after the current tick. No automatic reroute
or communication across absent links. Payload is an opaque bounded string,
not authenticated evidence. Inbox proposes forwarding only on first accepted
origin receipt; it does not implement retries or delivery acknowledgments.
The caller may filter proposals according to individual motivation, costs
and contacts. Origin IDs deduplicate within unexpired local memory, not global
truth. Maintain per-agent inboxes and process each accepted report only once.
Belief updates are simple weighted interpolation, not Bayesian evidence
aggregation or objective verification. Unknown trust has weight zero. Reports
expire and are ordered by observation tick then ID. Replaying reports can
change confidence; persist acceptance IDs outside this pure kernel.
Never pass private world truth into a decision unless observed.

## Generic religion and culture

Tradition records are opaque IDs and caller-defined traits. Religious beliefs,
membership and practice are modeled independently: no belief or tradition is
assumed true, false, morally preferable, universal, or economically beneficial.
A game may represent religions, philosophies, guilds, civic communities, and
unaffiliated individuals. Affiliation is one primary membership per person in
this first kernel; run separate namespaces or extend with explicit plural
membership rules for overlapping traditions. Switching requires explicit
consent and eligibility, positive subjective preference gain after attachment
and switching friction, and opening group vacancy. Departures do not free
vacancy for same-tick arrivals. Existing members are not expelled by a capacity
limit. Null is a valid affiliation and destination.

Practices are arbitrary named events and consume fixed and per-attendee goods,
venue time and participant time only after meeting minimum attendance. Venue
seats are reusable across non-overlapping abstract time budgets; this is not a
calendar scheduler. There is no implicit psychological or supernatural effect:
game-defined receipts can trigger voluntary learning, social connections,
service provision, morale or other effects. Separate treasury/stock authorities
handle donations, endowments and charitable transfers. Branch proposals create
a new ID with parent provenance and traits, subject to explicit approval and
support. They never change existing memberships or beliefs. Existing ancestry
must be acyclic; branching only uses opening traditions. This supports
reform, schism, synthesis and founding without equating them to conflict.

## Example integration and next work

1. A local shortage motivates a business or institution to propose research.
2. An accepted funded loan provides cash; actual transactions buy inputs and
   labor. Research produces a technique receipt.
3. A design message is transmitted, deduplicated and evaluated by recipients.
4. An informed business installs the technique with actual capital goods.
5. Changed production and service receipts influence household and enterprise
   decisions. Loan servicing and balance sheets reflect actual outcomes.
6. Communities gather, exchange ideas and may establish new traditions;
   individuals independently decide whether to affiliate.

Tests include this financed-research/local-message/adoption chain, failure
costs, cash conservation, household identity, ancestry and limited attendance.
Run `node --test tests/technology-culture-finance.test.mjs`.

Next: discovery from combinatorial design spaces, obsolescence and knowledge
loss, multi-generational households and succession, ownership transfers and
business liquidation, scheduled debt/default/collateral with explicit authority,
local reputation and selective message propagation, recurring religious calendars,
plural affiliations, institution budgets, charity, leadership succession and
procedural tradition generation. Keep all features optional and game-agnostic.
