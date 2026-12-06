# Visual Systems Builder

Independent browser workbench for stock-and-flow game prototypes. Open the static studio/visual-systems/index.html with a local HTTP server, or build an offline single file:

    node studio/visual-systems/build.mjs /tmp/visual-systems.html

The output path must not exist. Open the HTML in a browser. No consumer game, server, account, installation, external dependencies or arbitrary code execution is required.

## Model

A stock declares an ID, name, integer initial quantity and capacity. A flow declares integer executions per tick, priority, input and output ports (units per execution), and optionally an opening-stock threshold gate. Empty inputs create units; empty outputs consume units. Multiple inputs and outputs are atomic. The same stock cannot be both input and output of a single flow; represent net conversion explicitly. Feedback cycles are allowed.

Each tick snapshots stock quantities and headroom. Flows reserve both in descending priority, then lexical ID order. New products and newly freed capacity cannot be used until the next tick. Rate, input and capacity constraints bound integer executions. Gates read opening stock. This deterministic policy intentionally differs from continuous-time or proportional-allocation simulation. No claim of conservation across different resources; conversions/sources/sinks declare the intended unit changes.

## Workbench

Select a stock or flow in the map or lists. Edit fields, add/remove input or output ports, change gate, and apply. Connected stocks cannot be deleted until their ports/gates are removed. Undo/redo retains up to 50 model checkpoints. Import/export version 1 JSON. Run up to 1000 ticks and inspect stock chart, flow execution totals, bottleneck receipts and individual ticks. Compare a single alternative flow rate against the baseline without modifying the model. Export results for review. All data stays in the page until explicitly exported.

Includes three generic examples: settlement production, colony food cycle and regeneration/spending. Examples are not calibrated to any existing game. Limits: 100 stocks, 200 flows, integer quantities up to 1 billion, bounded tick/port work. The model core is pure, independent and usable by another tool. Scenario API accepts up to 12 alternatives. The visual editor uses a deterministic two-column graph and editable ports rather than drag-connected nodes; large graphs may be crowded. No stochastic outcomes, continuous values, arbitrary formulas, agent scheduling, automatic code generation, or runtime integration yet. No game-specific assumptions or assets.

## Verification

    node --test tests/visual-systems.test.mjs
    node --test

CI builds an offline preview artifact and performs a browser startup smoke when Chrome is available. Verify actual interactive behavior before relying on it in production. No deployment is configured.
