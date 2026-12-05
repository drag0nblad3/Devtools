# Living ecosystems roadmap

Purpose: game-agnostic evolving worlds that can be observed, inhabited or modified.
Start with coherent local matter/water/energy accounts and ecological feedback;
do not force a target population, hide rescue stock or give agents global knowledge.
Use explicit species traits and scenario-specific parameters rather than hardcoded
real species. Separate authoring, authoritative simulation, presentation and saves.

## Current foundation
Seasonal climate envelopes, hydrology and sediment, regional terrain and editable
volumes, soil water, shared plant competition, seed banks, pollination, feeding,
decomposition, dispersal, disturbances, disease and food-limited stage transitions.
Existing independent agents, spatial indexes, event agendas, population processes,
groundwater, resource ledgers and worker pools remain the reusable base.
Aggregate landscape reference is synthetic and intentionally allows collapse.
The optional complexity layer now adds shared multi-prey intake, carrion and scavenging, canopy and phenology, vegetation/hydrology feedback and local fire propagation to the reference. Layered soil, individual metabolism/clutches, traits, local foraging, parasite loads, symbiosis, contact spread and conservative detail transfer have independent tested kernels. Immutable region generations and detached native voxel workers are implemented with real I/O/engine fixtures pending.

## Next development stages
1. Habitat and climate: soil layers and nutrient chemistry, temperature/moisture
   extremes, actual seasonal phenology, light/shade and vegetation succession,
   soil stabilization/erosion feedback, aquatic and wetland habitat.
2. Species and individual lives: trait catalogs, age/stage clocks, reproductive
   strategies, gestation and eggs, energy budgets and metabolism, starvation,
   shelter, parental care, senescence and inherited variation. Couple biomass
   and discrete counts with conservative promotion/demotion receipts.
3. Spatial food webs: plant/animal resource quality, territoriality and movement
   based on individual perceptions; foraging, hunting, refuge, scavenging,
   decomposition, fungal networks, parasites, host-seeking and pathogen spread;
   pollination and seed dispersal tied to actual transport.
4. Ecological dynamics: disturbance propagation (fire, flood, drought, storms),
   succession and local extinction/recolonization, habitat fragmentation,
   competition and mutualisms. Validate natural failure and plausible variability,
   not guaranteed coexistence.
5. Large worlds: persistent region ecology state, coarse/fine simulation with
   explicit stock conservation, activity-based wake scheduling, background
   numeric phases, deterministic random streams, isolated clean adoption,
   native Godot ports where justified by measured workloads.
6. Coupled societies: grazing, forestry, fisheries, farming, invasive species,
   land clearing, irrigation, mining, settlements and wildlife responses.
   Couple via existing trade, property, infrastructure and resource ledgers.
7. Calibration and validation: controlled single-process oracles, long-horizon
   multi-seed experiments, sensitivity, extinction and recovery curves,
   conservation bounds, measured native/device timing and memory. Clearly label
   stylized gameplay assumptions versus empirical biological inputs.

Do not introduce multiplayer, localization or accessibility-specific tooling
without separate scope change. No consumer modifications or releases by default.

## Next integration batch

- Couple individual metabolism, life-cycle escrow, inherited traits and food receipts into a persistent local-agent fixture; ensure extinction really removes authority counts, and detail promotion cannot duplicate offspring or parasite burden.
- Add aquatic oxygen, nutrient loading, wetland and freshwater food webs; soil-layer uptake, soil organisms, succession and plant structure.
- Expand parasites/host-seeking, spatial disease, territory, nests and parental care; integrate actual local sensing and transport rather than global scores.
- Build native region streaming orchestration for voxel lease identity, safe scene swap, navigation and infrastructure revalidation; measure against existing geometry benchmark. Confirm pending full regression before merging.
- Multi-year multi-seed comparisons with explicit resource/energy ledgers, density and individual counts, seasonal oscillations, invasions and disturbances; no tuning to guarantee survival.

## Regional layer scope decision

Keep aquatic ecosystems, forests and ecosystem coupling relatively coarse: habitat stocks, size classes, graph transfers and configurable seasonal/weekly steps. Do not require individual organisms, detailed genetics, local movement or full water chemistry at this layer. The three aggregate kernels and six-patch regional fixture implement the initial scope. Individual tools remain optional for games needing them; avoid deepening regional complexity until profiling or a gameplay requirement warrants it. Future regional additions should favor broader biome variety, hydrology inputs, land-use impacts and calibrated stock rates over additional organism detail.

The regional diversity pass adds 19 synthetic biome presets (four forests/woodlands, six open-land types, nine aquatic/wetland/marine types), temperature/seasonal and moisture forcing, optional ice/salinity stresses, a single patch-step adapter and sparse directed habitat corridors. Extend catalog breadth or use caller-authored compatible profiles instead of increasing organism detail. Catalog values are stylized reference-step parameters, not measured climate normals or ecological rates.

## Terrain and land-use integration

The regional layer now supports terrain-driven classification and drainage corridors (priority-flood and existing flow accumulation), caller-supplied latitude/elevation and wind/rain-shadow climate, coast-connected marine classification versus inland depressions, terrain-to-reference profile adaptation, hysteretic biome transition proposals and conservative stock conversion, and labor/reserve-limited forestry, fishing, clearing, nutrient inputs, irrigation and fragmentation receipts. The seeded world fixture composes these with existing geology noise. Keep ecological patch stocks coarse; improve watershed routing, map scale/patch area, long-run calibration, persistence and actual consumer integrations before adding organism detail. Habitat conversions require a separate caller-controlled graph/profile revision and recolonization sources; no automatic transition on a single season or spontaneous new living stocks.

## Managed land and region update integration

The lightweight regional scope now includes managed crop/pasture/livestock/feed stocks, explicit planting/harvest labor and imports/exports, conversion from wild to managed land and back without double-counting footprints, connected flood depth/salinity forcing, persistent soil degradation and recovery, and budgeted staged regional epochs with committed-only checkpoints. The managed floodplain fixture connects fields to a wild seed source and wetland. Existing region-generation storage has a dedicated actual disk adoption fixture for ecology clock checkpoints. Keep the regional clock independent of rendering and high-detail agents; it currently schedules wild biome patches only. Managed patches use their own kernel, not simultaneous wild updates. Next integration should unify caller-managed graph/land-use revisions, support cross-region boundary exchange exactly once, and measure network-phase cost before further scale work. No automatic conversion or perpetual survival guarantees.
