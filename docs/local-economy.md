# Local economy and production integration

Ten independent portable modules complement [regional history](regional-history.md),
[societal lifecycle](societal-lifecycle.md) and
[decentralized development](decentralized-development.md). No new dependencies
or mandatory world controller. The consumer owns clocks, actor observations,
consent, resource authority, and transaction publication.

| Entry | Contract |
|---|---|
| local-market-clearing.mjs | Posted bilateral buy/sell orders, explicit allowed contacts, priority, limit prices, opening sell stock, cash and goods reserves. |
| production-jobs.mjs | Persistent station jobs, input debit at start, output receipt at completion, duration, exclusive station occupancy. |
| business-liquidation.mjs | Approved debt-cleared and idle business closure; exact share-weighted cash and material distribution receipts. |
| tax-assessment.mjs | Explicit taxable bases, deductions, allowance and progressive marginal bracket schedule in basis points. |
| housing-allocation.mjs | Voluntary housing contracts, opening occupancy, expiry, suitability and affordability. |
| collective-decisions.mjs | Explicit eligible weighted ballots, participation quorum and approval threshold. |
| production-input-forecast.mjs | Net demand against opening stock, expand bills upstream through a single-output recipe DAG. |
| historical-aggregates.mjs | Time buckets storing count, sum, minimum and maximum, bounded history retention. |
| dividend-distribution.mjs | Funded share-weighted dividends with protected working capital. |
| cashflow-history.mjs | Categorize actual transfers and reconcile opening/closing cash per account. |

## Transactions and local information

Market buyers see only contacts and posted orders supplied by the consumer.
Clearing prioritizes buyers by priority then descending limit and stable
ID, and sellers by ascending ask and stable ID. Trades occur at the
seller's ask. Stock available for sale is limited to the opening surplus;
goods purchased during clearing cannot be sold again in that call. Cash
received earlier in the ordered batch can be spent later. Buy and sell
orders are not reservations beyond this call; persist accepted receipts and
remove or adjust fulfilled orders before retrying. No time-resolved freight,
distance costs, strategic bidding, or market equilibrium solver. Connected
markets in the demonstration are instantaneous allowed contacts, not a
shipping network. For physical deliveries compose with freight and a
single authoritative stock transfer path.

Production jobs consume actual materials at start and credit declared
outputs at completion. Inputs in work-in-progress are recorded on the job
and are no longer available inventory. Stations occupied at opening remain
unavailable for a new job in that call, even if the previous job finishes.
New output can feed a different idle station in that call. Treat a call as
one dispatch step; repeated calls for the same tick require consumer-owned
phase guards. No automatic cancellation, fuel use, worker attendance during
the duration, wear, or physical conservation across different goods;
the recipe describes conversion. Starting labor hours are provided per
station, not allocated automatically. Job IDs prevent replay while active
and during their completion call; remove completed jobs/orders and persist
receipt history externally.

Input forecasts are advisory plans, not guaranteed production. Exactly one
single-output recipe per good, no co-products or alternative recipe selection.
Cycles anywhere in the supplied recipe graph are rejected. Opening stock is
netted once against aggregate direct and dependent demand; batch rounding can
create surplus. Production order is upstream first. Forecasting assumes
unbounded production capability and requires later labor, station, time and
stock validation. It does not procure inputs.

## Ownership, taxation, governance and housing

Liquidation is blocked until debts and active jobs are cleared and authority
is explicit. It distributes existing cash and fungible goods to supplied
owners by exact integer largest remainder; recipients must credit receipts
once. It does not resolve debts, sell land, terminate employment, or transfer
unique titles implicitly. Dividends instead transfer actual cash to existing
shareholders within the returned account set; share weights are exact, not
market valuations. Dividends may be partial when requested payout exceeds
cash above reserve. No declaration of actual profits, legal restrictions,
share issuance or tax treatment; the consumer defines approved payouts.
Cashflow summaries accept only realized transfers between known accounts;
internal money movement is conserved. Categories distinguish gross inflows
and outflows, not accrual accounting. Residuals expose missing receipts.

Tax assessment is a pure calculation on a supplied base, not collection.
Deductions and allowance reduce taxable income to at least zero. Brackets
are increasing exclusive lower/inclusive upper marginal bands with final
open bound; exact BigInt calculation rounds total tax down once. Tax policy
is entirely game-defined. Settle the assessment through treasury transfers
or the authority ledger, with actual arrears or obligations separately.

Housing requests propose one occupant household per unit. Nonexpired
contracts remain in force; poor condition does not forcibly evict occupants.
Rent is a proposed obligation, not a payment; actual rent and continuing
habitability require separate simulation. Existing leases expire at the
specified tick. No family law, implicit household formation or title change.
Collective decisions use explicit voter eligibility, weights, and one ballot
per voter per proposal. Abstentions count for quorum but not approval.
Thresholds are inclusive, empty/indecisive ballots cannot approve. Results
are proposals/authorization inputs only, never automatic policy execution.
These are fictional governance mechanics, not real election guidance.

## Historical statistics

Use time buckets for bounded telemetry instead of retaining every sample.
Samples are finite numbers, bucket width an integer number of ticks.
Mean = sum/count. Store raw causal events separately where history matters.
Bucket overflow omits samples with explicit counts, not automatic eviction.
Caller owns tick cadence, deduplication and rollup policy.

## Repeatable local-economy example

    node examples/local-economy.mjs /tmp/local-economy.json
    node --test tests/local-economy-kernels.test.mjs tests/local-economy-example.test.mjs

The example has twelve two-person household actors, two mill businesses and
two town treasuries, separate local quotes and optional cross-district
contacts, private demand intentions, employment contracts, delayed grain
conversion, actual wage/tax/aid transfers, and explicit owner dividends.
The production cycle starts jobs only on accepted labor and available grain.
The owner dividend policy distributes cash above an illustrative working
capital threshold equally to local households. This is not an estimated
optimal payout policy. Grain harvest is an explicit exogenous replenishment
source capped by local storage, with a localized shock during weeks 40-59.
Population is fixed; no implicit demographic rescue. No actual transport
distance or delivery time, rent, loan or physical asset failure in this
example. The adaptive quote uses local residents' orders and fills (including
remote purchases when connected), not actual clearing of only that firm's
orders. Cash constrained households may not submit bids for all their needs;
absence of bids is not absence of hunger.

Seed 17, 260 weeks: connected+dividends consumes 5640 of 6240 food demand
units (90.38%); separate+dividends 5950 (95.35%); connected without dividends
442 (7.08%). All three preserve 1160 integer cash units, and have zero
grain/food accounting residuals. No-dividend stagnation is an intentional
counterexample: goods remain physically present but unaffordable, and new
jobs stop as demand declines. Connectivity is not a universal benefit in
this particular model. These results are illustrative, not calibrated policy
predictions. Ten additional 1040-week runs across seeds and policy switches
preserved conservation (10400 simulated weeks). Full Node CI verifies the
regressions; direct harness execution is not a native or device benchmark.

Next: persistent localized order books and actual logistics settlement,
multistage producer networks with explicit capital and depreciation, household
income history and differentiated property, actual institutional housing and
credit contracts, endogenous formation/closure, public project voting and
maintenance, and scalable event-based simulation. Keep the modules optional.
