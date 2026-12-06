# Visual Systems Builder

Independent browser workbench for stock-and-flow game prototypes. Open the static studio/visual-systems/index.html with a local HTTP server, or build an offline single file:

    node studio/visual-systems/build.mjs /tmp/visual-systems.html

The output path must not exist. Open the HTML in a browser. No consumer game, server, account, installation, external dependencies or arbitrary code execution is required.

## Model

A stock declares an ID, name, integer initial quantity and capacity. A flow declares integer executions per tick, priority, input and output ports (units per execution), and optionally an opening-stock threshold gate. Empty inputs create units; empty outputs consume units. Multiple inputs and outputs are atomic. The same stock cannot be both input and output of a single flow; represent net conversion explicitly. Feedback cycles are allowed.

Each tick snapshots stock quantities and headroom. Flows reserve both in descending priority, then lexical ID order. New products and newly freed capacity cannot be used until the next tick. Rate, input and capacity constraints bound integer executions. Gates read opening stock. This deterministic policy intentionally differs from continuous-time or proportional-allocation simulation. No claim of conservation across different resources; conversions/sources/sinks declare the intended unit changes.

## Workbench

Select a stock or flow in the map or lists. Edit fields, add/remove input or output ports, change gate, and apply. Connected stocks cannot be deleted until their ports/gates are removed. Undo/redo retains up to 50 model checkpoints. Import/export version 1 JSON. Run up to 1000 ticks and inspect stock chart, flow execution totals, bottleneck receipts and individual ticks. Compare a single alternative flow rate against the baseline without modifying the model. Export results for review. All data stays in the page until explicitly exported.

Includes three generic examples: settlement production, colony food cycle and regeneration/spending. Examples are not calibrated to any existing game. Limits: 100 stocks, 200 flows, integer quantities up to 1 billion, bounded tick/port work. The model core is pure, independent and usable by another tool. Scenario API accepts up to 12 alternatives. The visual editor uses a deterministic two-column graph and editable ports rather than drag-connected nodes; large graphs may be crowded. No continuous values, arbitrary formulas, agent scheduling, automatic code generation, or runtime integration yet. No game-specific assumptions or assets.

## Verification

    node --test tests/visual-systems.test.mjs
    node --test

CI builds an offline preview artifact and performs a browser startup smoke when Chrome is available. Verify actual interactive behavior before relying on it in production. No deployment is configured.

## Timed disturbances, feedback and experiments

Models may optionally declare up to 500 one-shot events. Events execute before the opening snapshot, in tick then lexical ID order. A stockDelta adds or removes an integer quantity and clips to zero/capacity; the actual applied delta is included in detailed receipts. A setRate replaces the flow's nominal rate until another event changes it. It supersedes the initial scenario rate override from that tick onward.

Optional productivity drivers add floor(opening stock / per) * increment to the nominal rate, capped at cap. Arithmetic saturates before multiplication. Drivers observe stock without consuming it; use explicit ports for consumed resources. Threshold gates still apply. The optional per-flow jitter is a bounded integer offset keyed by seed, tick and stable flow ID. It is only applied when variability is enabled, and is clipped to nonnegative rate and the driver cap. This is a discrete synthetic variation model, not a calibrated probability distribution. Seeds are unsigned 32-bit integers.

The experiment API supports initial stock and nominal rate overrides without editing the original model. Run up to 256 repeated trials using consecutive seeds, and up to 64 values in a one-parameter sweep with the same seed for paired comparisons. Results include empirical P10, median, P90, means and the fraction of runs experiencing stock depletion, saturation or flow constraints. Aggregate work budgets may reject large experiments before starting. The current workbench runs calculations synchronously; large permitted runs may temporarily block interaction. Detailed receipts are omitted in summary experiments to bound allocations.

Diagnostics include a stock ledger (opening + production - consumption + actual event delta = closing), minimum, maximum, mean and empty/full tick counts. Minimum, maximum and mean use the initial and end-of-tick states, not transient event or reservation states; empty/full counts exclude tick zero. Bottleneck counts can overlap when several ports constrain the same flow. Missing producers/consumers are advisory, not errors.

## Acceptance checks and regression command

A model may declare up to 200 checks of stock final/min/max/emptyTicks/fullTicks or flow executed/blockedTicks/gateTicks, with gte, lte or eq comparisons. Single runs report exact pass/fail; repeated trials report empirical pass fractions; sweeps report whether all checks pass per parameter value. Checks are part of model JSON, not executable user code.

    node studio/visual-systems/check.mjs model.json --ticks 60 --seed 1
    node studio/visual-systems/check.mjs model.json --ticks 60 --seed 1 --stochastic

The read-only command prints a JSON receipt and exits 0 if all checks pass, 1 if any fail, or 2 if input is invalid (including a model with no checks). The chosen run settings are explicit. An acceptance result is evidence for that specific simulation policy, parameter set and seed, not proof of runtime game behavior.

CI additionally creates a temporary instrumented offline HTML file and exercises model changes, result invalidation, simulation, acceptance checks, trials, sweep and undo/redo when Chrome is available. The preview artifact does not contain test instrumentation.
