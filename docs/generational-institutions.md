# Generational development and institutions

Fifteen portable independent reference kernels extend [technology, culture,
finance and local communication](technology-culture-finance.md). No imports,
engine coupling, universal cultural rules, or automatic global authority.
The caller defines clocks, eligibility, consent, local knowledge, and
transaction boundaries. All monetary examples use fictional integer units.

| Entry | Contract |
|---|---|
| life-course.mjs | Explicit births and deaths, stable identities, configurable age stages. |
| estate-distribution.mjs | Largest-remainder integer allocation of cleared estate holdings. |
| ownership-exchange.mjs | Bilateral existing-share exchange for existing cash. |
| scheduled-obligations.mjs | Recurring finite installments, FIFO arrears and delinquency. |
| debt-resolution.mjs | Approved balance reduction and optional collateral title transfer. |
| institution-budgets.mjs | Priority reservation of cash and actual stock for program units. |
| role-succession.mjs | Eligible willing successors for expired or vacant roles. |
| recurring-calendar.mjs | Bounded integer-tick recurring occurrence enumeration. |
| plural-affiliations.mjs | Voluntary overlapping compatible group memberships. |
| knowledge-retention.mjs | Exponential decay toward archival floors, moderated by practice. |
| design-combinations.mjs | Enumerate locally known compatible component designs. |
| patronage-funding.mjs | Voluntary transfers into purpose-restricted fund buckets. |
| pilgrimage-planning.mjs | Reserve voluntary known travel options under time, cash and site constraints. |
| procedural-traditions.mjs | Seeded distinct profiles from weighted trait categories and exclusions. |
| relationship-history.mjs | Directed trust and affinity, updated from encounters with lazy decay. |

## Generations and property

Life-course inputs are explicit demographic events, not a fertility/mortality
predictor. Deaths apply at the beginning of the interval, survivors age,
then births enter at age zero. Dead records remain for identity continuity;
stage labels are derived from supplied thresholds. Parent records must exist;
no biological assumptions or parent eligibility are inferred. Duplicate birth
person IDs in a batch cannot create another individual; already existing
birth identities are invalid. Reconcile with household membership, population
and available labor after committing receipts. Do not also apply aggregate
birth/death counts to the same population.

An estate is a separate, debt-cleared pool of goods, including optional cash
as a resource ID. Eligibility and legal policy are external. Integer shares
are computed using BigInt exact arithmetic, largest remainders, and stable
heir-ID tie breaks; emptied estates cannot distribute again. The receiving
accounts must be credited exactly once from the receipt. Property titles,
unique indivisible objects and liabilities require explicit adapters. Share
exchange transfers existing shares and cash atomically within its state;
no share issuance, company valuation, dividend, automatic control or voting
rules. Orders are unique in a call; persist processed orders externally.

## Finance and institutional budgets

Scheduled obligations are finite equal-amount periodic installments. Tick
catch-up adds due installments in bulk, with a hard maxDue limit. Partial
settlement applies FIFO: the oldest unpaid date is derived from the suffix
of unpaid installments, and initial arrears chronology must be consistent.
Grace is measured from that date. Payment inputs must be actual settlement
receipts; cash is not moved by the scheduler. Save contracts and accepted
receipt IDs together to avoid replay. Use separate loan servicing for
principal/interest; do not count the same contractual debt twice. This is
not a full amortization/default model.

Debt resolution changes outstanding debt and optionally transfers a property
title from borrower to lender. It requires explicit authorization and
ownership; it does not decide legal rights, default, asset valuation,
liquidation or creditor priority. Balances are reduced interest-first;
no cash payment is implied. Orders can also represent approved write-offs
with null asset. The debt amount is the caller-approved settlement value,
not an inferred collateral price.

Institution budgets reserve cash and goods by priority, protecting a cash
reserve; they do not themselves spend resources. Consume from authoritative
inventory/cash only when work is accepted, and release unused reservations.
Patronage transfers available cash to an explicit recipient purpose bucket
(e.g. education, upkeep, relief); honor purpose restrictions when selecting
the bucket for spending. No automatic donations, bank investment, returns or
enforcement. Donors and institutions are separate account pools; avoid
duplicating the same balance. One active role per person is the succession
kernel's policy, not a universal rule; expired appointments become vacant,
and existing nonexpired incumbents stay. Selection is greedy by priority
and score. The caller may vacate roles on death/resignation, and defines
eligibility, terms and appointment authority.

## Cultural institutions

Calendar occurrences have stable IDs from rule ID and occurrence index,
using [from,to) windows with inclusive optional rule end. No real-world
calendar or moon/season assumptions. Budget stop emits no partial events.
Compose with actual event scheduling and attendance; do not run a ritual twice
by re-querying the same occurrence.

Plural memberships can overlap unless a caller-defined exclusion applies
in either direction. Opening vacancy is conservative: leaving does not free
same-tick group capacity. An existing membership is not expelled because
limits change. The individual may voluntarily leave or join; no automatic
belief or practice change. Primary affiliation remains a separate optional
model, so choose the appropriate authority.

Pilgrimage is an abstract travel reservation proposal using known options,
subjective value, consent, cash/time and destination slots. One journey
per traveler per call. No routing, payment, travel execution, arrival or
guaranteed effect. Use existing routing/freight/treasury modules and actual
arrival receipts. Procedural traditions choose one trait per category from
explicit fictional catalogs; pair exclusions are symmetric. Bounded weighted
rejection sampling can return shortfall even when solutions exist. Profiles
are seeds for institutions, not automatic beliefs or populations. Avoid
real-world stereotypes or assumed supernatural properties. Relationship
updates use local encounter receipts with independent trust and affinity
in [-1,1]. Lazy decay occurs only when a directed relationship is updated;
other edges keep their stored timestamp. Reading effective values between
updates requires applying the same decay rule externally. No implicit
reciprocity, association-based penalties or objective religious rankings.

## Knowledge and technological change

Knowledge decays toward a supplied preservation floor; full practice prevents
decay under this model. Known status is a threshold on proficiency, not
destruction of installed equipment. Preservation requires a consumer-defined
archive/teacher mechanism and actual resources; the floor is not generated
automatically. Candidate designs enumerate one known component per slot,
exclude forbidden pairs and sum caller-defined values. Bounded enumeration
is deterministic, not optimization or physical invention. Evaluate promising
designs through local experiments/research; an experiment's success does not
install technology or spread knowledge globally.

## Validation and integration

Run `node --test tests/generational-institutions.test.mjs`.
The composed fixture links earmarked donations, program reservations, a
calendar occurrence, actual resource-limited participation and wages.
Other cases check conservation of goods, money and shares, chronological
installments, stable identities, voluntary membership, deterministic generation
and local knowledge. All modules can be adopted separately.

Next: multi-generation regional example, endogenous household formation and
succession policy, institutional account/collateral integration, recurrent
program delivery, explicit actor-driven scheduling, archive upkeep, research
candidate evaluation and bounded local information transmission.
