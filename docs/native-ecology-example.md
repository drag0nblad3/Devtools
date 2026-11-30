# Executable native ecology integration example

The standalone Godot headless fixture check_local_ecology.gd shows how to wire native resource accounting, expiring access leases, private reward learning, independent needs and sparse fields together. It is intentionally a small synthetic model, not a biological simulation or consumer game.

120 individuals each know two local stations. Staggered fixed cadence produces 30 decisions/tick over 24 ticks (720 total). Private needs determine context, individual learning selects a known station, actual reservation conflict or insufficient stock yields a failed reward. A successful authoritative transfer is followed by an explicit need effect and local field deposit. No station is assigned by a central planner and stock is finite. The field completes bounded slices before the next tick. The test checks material and field conservation, receipt invariants, and presence of both successful and failed actions.

At the midpoint, serialize each component with Variant binary encoding (objects disabled) and restore into an independent world. Compare the full component state after every subsequent tick, including random state, pending lease expirations and individual need urgency. Cadence is reconstructed from stable IDs and saved tick; this example does not serialize a general callback scheduler. The test is not a full save format, does not model movement, survival, real physics or fair allocation, and has no Android timing claim. Consumers must supply actual discovery, movement, action legality and physiology. Use this as an executable wiring example, not game rules.

    godot --headless --path godot-lab -s check_local_ecology.gd
