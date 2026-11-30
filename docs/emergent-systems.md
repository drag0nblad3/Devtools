# Local event scheduling and environmental fields

These are independent, engine-neutral building blocks for decentralized agents, crowds, ecosystems, and interactive physical simulations. They do not choose a goal for any agent or reveal hidden world state.

- **AgentClock** (lib/agent-clock.mjs): integer simulation ticks; persistent indexed priority heap; deterministic due-time/FIFO ordering, cancellation, early wakeup, variable intervals, bounded callbacks per run and explicit backlog. Missed recurring activations are skipped, not replayed. Callers choose cadence and must bound callback work, including LocalAgent planning expansions. A failure disables just that task. The scheduler does not distribute CPU threads or promise a real-time frame deadline.
- **LocalSignals** (lib/local-signals.mjs): trusted world-side spatial index of listeners for sound, vibrations, contact cues or local events. Move listeners with put; emit only explicitly observable payloads. Transmission callback can model obstruction or distance attenuation; recipient sees strength, time and a detached payload, not source coordinates or identity unless provided as an observable. Delivery order is nearest first then ID. No automatic communication, retries, or range inference. Query and sort cost is not covered by callback budgets; use small ranges and bounded populations. A budget result indicates discarded unprocessed candidates, not a negative observation. Callbacks should not mutate the registry or reenter emit.
- **ScalarField** (lib/scalar-field.mjs): double-buffered 2D/3D regular-grid diffusion, blocked cells, impermeable outer boundaries, deposition, uptake, anisotropic coefficients, decay and local gradient. Coefficients are dimensionless per step: require 2*(x+y+z) <= 1; decay is a fractional loss per step. For physical diffusion use D*dt/(cell spacing squared) per axis and choose stable dt. No advection, pressure, fluid dynamics, variable cell volumes or dynamic walls. The full grid is authoritative world state; expose only a local sample or gradient to agent policy. A dense scan is O(cells), suitable for modest grids; no mobile performance claim.

Use separate clocks for fixed-rate world physics and slower/asynchronous cognition. Use explicit environmental deposits and observations, not shared agent memory. A consumer may integrate clock wakeups with stimuli, choose a local gradient to influence movement, and validate physical action legality before supplying receipts to LocalAgent.

    node --test tests/emergent-systems.test.mjs

## Godot sliced diffusion

The native runtime/scalar_field.gd uses packed arrays and immutable published snapshots during a step. Configure a Vector3i grid and optional blocked cells; deposit/withdraw between steps, begin_step with per-axis coefficients and decay, then advance with a bounded cell count until complete. Readers see the preceding completed field throughout; mutations during a step are rejected. Cancel leaves published state unchanged. This is a main-thread cooperative slice, not parallel computation. Grid setup and explicit snapshot/total scans are not sliced; profile before using large fields. No guarantee of exact floating-point parity with JavaScript (Godot Vector3 coefficient precision may differ).

    godot --headless --path godot-lab -s check_scalar_field.gd

Native dense fields precompute six-direction connectivity at configuration and 64 possible retained-weight masks per step. Zero-coefficient axes are excluded from the inner loop; exact per-cell results, wall and boundary handling, cancellation and sliced publication are retained. A coordinate-based oracle covers 1-cell axes, walls, coefficient changes and decay. Setup costs and the target-device crossover still need measurement.
