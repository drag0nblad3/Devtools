# Regional development and infrastructure lifecycle

These modules extend [world networks](world-networks.md) without requiring a shared world framework. Select roots individually. Input IDs, costs, authority, physical units, budgets and policies belong to the consumer.

| Module | Responsibility |
|---|---|
| network-audit.mjs | Iterative undirected multigraph component, bridge, articulation and cycle-rank audit. Parallel edges remain distinct. Bridge side sizes count nodes in the split component. |
| network-upgrades.mjs | Compare explicit single edge additions/replacements against the same ordered capacity demand baseline; rank by additional served units per construction cost. |
| network-hierarchy.mjs | Assign ordered tiers from loads, promotion/demotion thresholds, previous tier and minimum service tier. |
| territory-field.mjs | Exact weighted multi-source cell distance and ownership with barriers, optional diagonals and seed biases; lower numeric ID wins exact ties. |
| frontage-parcels.mjs | Seeded exact integer rectangular block subdivision into full-depth street-facing parcels with bounded frontage. |
| parcel-footprint.mjs | Setback-constrained rectangular core and optional connected side/rear wing; entrance and explicit occupied cells. |
| route-rounding.mjs | Bounded quadratic corner fillets on open 3D centerlines, preserving endpoints. |
| junction-patch.mjs | Flat star-shaped intersection surface with individually sized approach mouths. |
| regional-trade.mjs | Integer stock/cash settlement over explicit commodity links with reserves, targets, bids, asks, carrier fees and link capacities. |
| runtime/route_surface.gd | Validate and convert a portable +Y-wound indexed surface into a native Godot ArrayMesh and optional static triangle collision. |

## Independent contracts

- Network audit is linear in graph size. Bridge side counts are topological, not service-demand or economic loss. Upgrade ranking reruns the greedy demand assignment; it is not a globally optimal portfolio, and incomplete evaluations are never ranked. Hierarchy is classification only; it does not automatically upgrade capacity or consume funds.
- Territory distances use positive symmetric mean endpoint costs; zero is blocked. Bias is an initial additive distance and can let another source win even a seed cell. Only settled cells are published when the expansion budget is exhausted. An owner may have zero cells. It is not a political boundary model.
- Parcels tile one rectangular block exactly. Road-side access is an assumption, not a physical access audit. Footprints preserve integer cells, use the local increasing frontage axis for left/right setbacks, and expose wing shortfall separately from core feasibility. The core is placed once, not optimized to fit a wing. No floor plans, doors, roofs, styles or arbitrary polygon subdivision.
- Route fillets preserve endpoint positions, but do not guarantee clearance, slope, or curvature limits. Validate smoothed samples and road widths separately. Junction approaches have coplanar mouths; directions are outward in XZ. Radius is caller-selected; reject overlapping mouths or angular gaps of at least 180 degrees. Match each mouth to a ribbon starting outward from its center. Junction UVs are planar, ribbon UVs longitudinal; seams may require a material adapter.
- Trade settles links once in descending price surplus order. Seller and carrier cash gains equal buyer spending; stock is moved, not created. Accounts are detached from input. Carrier may also be buyer or seller; affordability is conservative before any carrier refund. No equilibrium, contracts, travel delay, shared corridor capacity, taxes or automatic production; link eligibility and transport cost are external. Combine with network demand only when an adapter explicitly reconciles shipments and capacity.
- Native route surface is an open top surface, with conventional input winding converted to Godot clockwise winding and area-weighted normals. It does not weld across patches, guarantee manifoldness, perform terrain deformation or generate structural decks. Coordinates/UVs are capped for native float precision. Static collision is opt-in and must be installed on the main thread. The cross-language fixture generates actual junction and sloped ribbon data, imports both and checks raycast heights.

## Example lifecycle

1. Generate or supply terrain, settlements and logical transport links.
2. Audit bottlenecks, estimate capacity-constrained demand, rank explicit investments, and classify road tiers with hysteresis.
3. Compute weighted territories. Subdivide approved rectangular blocks by frontage and generate bounded building footprints.
4. Select safe centerlines, smooth optional corners, reserve explicit junction mouths, then generate ribbons and junction patches.
5. Verify actual physical surfaces, access and traversal in the engine.
6. Run an explicit regional trade tick; publish new stock/cash only after consumer authority validates the returned transfers.

Portable tests: `node --test tests/regional-development.test.mjs`.
Native fixture: `node examples/route-surfaces.mjs godot-lab/route-surfaces.json`, then `godot --headless --path godot-lab -s check_route_surface.gd`.
No consumer game changes, device performance claim or mandatory framework.
