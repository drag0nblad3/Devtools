# Evolving terrain and living landscapes

Optional composable reference kernels. No mandatory simulation manager, no game rules,
no automatic rescue populations. All authoritative resources belong to the consumer.

## Terrain process foundations

hydraulicStep transports opening shallow water and suspended sediment along cardinal
head gradients, erodes/deposits conservatively against explicit bedrock, accepts
uniform rainfall, evaporation and outlet indices. Outlets drain opening water and
sediment; later inflow drains next tick. Dry sediment remains unless water arrives.
It is a bounded explicit gameplay approximation, not a hydraulic engineering solver.
Use stable time steps and coherent units. Use existing drainage to derive drainage
networks after changed terrain; do not count both the hydrology and drainage stocks.

terrainSupport maps bounded explicit rock cells to the existing directed support
cascade (downward and diagonal-down support, capacities supplied by caller).
A collapse receipt is a proposal, not a real structural safety analysis or automatic
voxel edit. VoxelRegion provides deterministic global material sampling (0 air),
sparse absolute edits, revision checks, dirty halo chunks and checkpoint restoration.
Use createGeologicalSolids for cavity/vein fields, existing voxelSurface and native
voxel_realization for geometry and collision; no new native volumetric worker or
streaming controller is supplied. Use ChunkStream with three-dimensional coordinates
for residency and the existing worker adapter pattern with detached input.

createRegionalTerrainSampler combines an immutable regional elevation field
with a global-coordinate detail sampler; regional boundaries clamp, and adjacent
separately generated regional fields are not implicitly matched. The regional fixture
runs 12 tectonic epochs and samples local detail from the existing geology noise.
TerrainInfrastructureImpact indexes explicitly registered footprint/dependency cells
and returns affected asset IDs; caller decides whether to inspect, repair, reroute or
rebuild road, building or utility geometry. No automatic damage or repair.

partitionRegionRecords deterministically partitions signed 2D/3D coordinate+integer
records. createRegionStore writes separate bounded, checksummed region slots through
SaveManifest and existing backup-aware save-file. Caller owns private directory,
base identity and world generation manifest. Per-region commits are not a global
transaction: multi-region edits need a generation/commit manifest and recovery
protocol. Never unload dirty authoritative records until durable writes succeed.
environment-feature-worker uses existing global geology noise and independently
addressed generationStream for each cell and type. It proposes vegetation, ore or
other features from caller field ranges and probability, not an ecology equilibrium.
Use existing parallelMap; the real worker_threads parity test is registered.

## Living processes

climateAt supplies seasonal temperature, light and rainfall envelopes, not climate
circulation. soilWaterStep explicitly accounts for rain, runoff, uptake, drainage
and evaporation. plantCompetition uses nutrient-equivalent biomass, germinates only
from existing seeds and scales simultaneous growth by light, temperature, water,
space and mineral nutrient availability. Opening biomass above space is not
implicitly killed. Decomposition mineralizes detritus and reports nutrient leaching.
encounterFeeding computes saturating local prey demand, trophicStep resolves competing
requests and explicit waste. No omniscient search or spontaneous biomass.
disperseStock transfers existing biomass or seeds across supplied links, respecting
opening stock and destination free space. It is an aggregate movement rule, not
individual pathfinding. lifeCycleStep wraps existing populationStep for staged
integer populations with finite reproductive food; food consumption and biomass
accounting remain caller responsibilities. diseaseStep is a local deterministic
SIR-style compartment transition with explicit imported exposure. pollinationStep
allocates finite visits and transfers adult biomass to seeds. disturbBiomass partitions
damage into detritus, ash and exports; caller supplies hazard/spread rules.

## Composed reference

examples/living-landscape.mjs runs a finite landscape with seasonal rain, soil moisture,
two competing plant types, grass/seed/shrub stocks, herbivores, predators and
pollinators, density-limited feeding, local dispersal, seed production, detritus,
mineralization, disturbances, drainage and hydraulic terrain. Nutrient-equivalent
biomass is conserved with explicit leaching/export; carbon, energy and individual
demography are not simulated here. Population masses are continuous; small nonzero
numbers are not viable biological populations. Disease and integer life-stage kernels
are tested separately, not integrated in this example. The growth parameters and
habitat differences are synthetic, not fitted ecological rates.

Seed 17, 96 cells, 730 days:
- normal: cumulative growth 13939.62, final soil water 1293.86, grazer .376,
  predator 1.814, pollinator 22.78, 56 disturbance cell-events;
- drought: cumulative growth 1480.37, final soil water 29.69, grazer approximately
  1.47e-7, predator approximately 2.26e-5, pollinator approximately .00103.
- maximum absolute balance residual across both runs: nutrients <8e-12,
  water <9.2e-9, ground plus sediment <7.3e-13. Four further 365-day runs
  conserve all three. Counts and balances, not calibration or timing.

## Validation

node --test tests/living-landscape.test.mjs tests/terrain-region-io.test.mjs
node examples/benchmark-living-landscape.mjs
godot --headless --path godot-lab -s check_terrain_pipeline_benchmark.gd

Native profiling fixture records actual numeric, mesh/collision staging and LOD
CPU times when run (16,32,64 cell chunks). No live rendering/VRAM/device claim.
Standalone reference package extends local-ecology and stages all required
dependencies without modifying a consuming project. The existing native
local-ecology profile remains the individual-agent composition. Node file/worker,
full CI, independent staged package and Godot runs are registered but not yet verified.

## Complexity layer (optional)

Set complex:true in simulateLivingLandscape to enable the richer composition while retaining the original baseline defaults. DietStep resolves simultaneous multi-prey intake using one shared consumer budget and a common accessible prey cap, then delegates actual transfer to trophicStep. Carrion is a separate finite stock, animal deaths produce carrion, scavengers consume it, and omnivores compete for multiple resources. CanopyLight accounts for light by height and leaf area; the example uses incident light as a growth multiplier, not a full photosynthetic energy balance. Phenology accumulates chill/heat and gates dormancy/flowering; the consumer resets the seasonal state. HabitatFeedback modifies infiltration, evaporation, refuge and hydraulic erosion resistance. FireSpreadStep advances from opening burning cells using local fuel/moisture and an explicit RNG; the example applies damage and material fate with disturbBiomass. Burning is a stylized discrete duration model, not a real fire forecast. All parameters are synthetic.

Additional independent kernels: soilProfileStep cascades water and dissolved nutrients through bounded soil layers and allocates layer-specific root demands. MetabolismStep distinguishes energy from structural biomass, debits consumed food, reports growth, heat, waste and starvation (caller decides mortality; minimumMass is a validated bound, not automatic starvation tissue catabolism). ConceiveClutch transfers parent mass/energy to gestation escrow; resolveClutch returns newborns and failed material; authority must consume escrow exactly once. MutualismStep exchanges finite carbon and minerals without reusing incoming resources. ContactDiseaseStep models opening local transmission. ParasiteLoadStep transfers existing host material into parasite growth, shedding and waste; host failure is a proposal. InheritTraits supports bounded numeric parental inheritance and mutation, not genetics/loci or calibrated evolutionary fitness. ChooseForageIntent uses only supplied observations, preferences, risk, reachability and age; actual reservations and movement are consumer-owned. Promote/DemoteCohort conserves count, mass and energy; promotion assumes homogeneous cohorts, and consumer retains individual identities, traits and stage distributions if required. No two authorities may own the same stock. These independent individual/layered-soil/symbiosis/disease kernels are not yet integrated into the aggregate landscape example.

Complex fixture, seed 17, 96 cells, 730 days: normal rainfall growth 18229.5301, grazer biomass 86.4846, scavenger 99.7400, predator .3327, omnivore .0702, 72 ignition events/216 burning-cell-ticks. Drought growth 530.1709, 183 ignitions/549 burning-cell-ticks, all animal groups near zero. All totals are synthetic nutrient-equivalent biomass, not headcounts or viable populations. Maximum residual across both: nutrient <9.2e-12, water <1.46e-8, solids <6.7e-13. Four additional one-year seeds checked. Normal and drought simple-mode prior metrics unchanged. No ecological equilibrium or target-device speed claimed.

## Continued terrain and persistence work

The portable voxel-window-worker captures detached one-cell halo material windows and delegates to the existing voxelSurface. Native voxel_window_worker accepts packed numeric input and returns exposed quads without scene access; voxel_window_stage delegates to existing voxel_realization on the main thread. Use the persistent numeric pool, verify per-chunk revision/lease identity before publication, and retain old geometry when staging fails. Global streaming residency, native per-chunk lease coordinator and scene collision replacement remain consumer-owned. Native engine execution not yet verified.

planRegionCommit/admitRegionManifest plan immutable region generations and only admit complete write receipts. createRegionGenerationStore uses existing save manifest/file adapters, validates staged state, accepts identical orphan stages on retry, rejects conflicting stages, writes root last, and retains immutable old references for root backup recovery. Trusted private directory, single writer. No garbage collection, automatic orphan repair, global integrity scan, or multiwriter transaction. Unchanged files are checked when read, not all scanned before commit. Per-file directory durability remains platform-dependent. Region IDs are bounded safe strings and callers supply component validation. The real disk recovery fixture is registered, not yet executed here.

Validation: node --test tests/ecosystem-complexity.test.mjs tests/ecosystem-individual-traits.test.mjs tests/living-landscape-complex.test.mjs tests/region-generation-store.test.mjs. Native: godot --headless --path godot-lab -s check_voxel_window_worker.gd. Direct source execution: 12 complexity unit tests, 3 individual tests and 1 rich landscape replay/conservation case passed. Actual Node I/O and isolated adoption, native worker and full CI still pending.

## Coarse regional ecosystems

The preferred regional layer is aggregate, not individual. Three optional kernels: aquaticHabitatStep tracks algae, aquatic plants, invertebrates, fish, predators, detritus, mineral nutrients and a separate oxygen stock; limited producer growth, reaeration, photosynthesis, respiration, oxygen-limited decomposition and dry-habitat mortality. forestPatchStep uses three tree size/age biomass classes, seed bank, canopy competition, maturation, disturbance, litter and nutrient recycling, delegating plant growth to plantCompetition. ecosystemExchange resolves directed transfers between named habitat pools using opening stock, not incoming material from the same tick. Caller supplies compatible units and connectivity; no automatic species or water flow knowledge. One coarse step per caller-selected interval. Rates are per step, not calibrated weekly or annual rates. No individual trees, animals, detailed chemistry, CFD or scene simulation.

examples/regional-ecology.mjs composes six patches: upland, riparian forest, regrowth, stream, wetland and lake. It includes land insect/bird biomass, seed exchange, forest shade, rainfall/runoff, nutrient/litter export, downstream transfer, fish migration, aquatic insect emergence and optional lake outflow. Depth is scenario forcing, not a conserved water-volume simulation. Oxygen and nutrient-equivalent stocks have explicit separate accounts; downstream exports and enrichment are explicit. Wetland drying causes mortality; no spontaneous recruitment. Five-year (260 weekly steps) synthetic comparison: initial total 325 units. Closed basin: 132 weeks below model oxygen threshold 2. Outflow fraction .08 per step: zero low-oxygen weeks, 191.3025 units exported. Open baseline regrowth canopy at end .4014; open drought .1633. Fish biomass declines to very low levels even in the open baseline; parameters are uncalibrated and survival is not guaranteed. Five direct source test cases passed at 58075c2; five scenario comparisons max material residual <=1.26e-12. Local-ecology profile includes these optional modules and isolated fixture. Full Node and native CI still need confirmation. For large worlds, use sparse habitat graph and region schedule; no per-tile organism update required.

## Regional biome diversity

listEcologicalBiomes/ecologicalBiome provide 19 detached editable presets: tropical, temperate, boreal and dry woodland; savanna, temperate grassland, Mediterranean scrub, hot desert, tundra and alpine meadow; freshwater stream, temperate lake, seasonal pond, freshwater marsh, peat wetland, estuary, salt marsh, coastal sea and open ocean. All values are synthetic per standardized patch/reference step, not real measured climate, salinity thresholds or ecosystem rates. chooseLandBiome is a simple temperature/rainfall/elevation classification heuristic; rain is reference-step model forcing, not annual millimeters. biomeSeason provides a caller-controlled cycle, drought, temperature, rain, depth and salinity forcing. No geographic adjacency or atmospheric simulation is inferred.

initialBiomePatch explicitly creates opening stocks once. stepBiomePatch composes existing forest or aquatic kernels and a new two-guild open-land vegetation kernel; it does not initialize or rescue depleted populations. Compatible custom profiles can tune climate and coefficients but must retain the stock schema and kind. Water and oxygen ledger accounts are separate from nutrient-equivalent material. Aquatic thermal ranges, winter ice and salinity stress affect growth, reaeration and mortality; no full water chemistry, stratification, tides, coral ecology or individual movement. Forest dormancy gates growth/maturation/seed production. Terrestrial patches share generic herbivore and predator stocks. Rates and initial stocks require scenario calibration.

exchangeBiomeNetwork uses a sparse directed graph: land corridors move compatible seed pools and generic animals, runoff conveys nutrient/litter stocks, aquatic corridors move dissolved material and salinity-compatible biomass, and shore links transfer emerging invertebrate biomass to land consumers. Dry aquatic corridors block swimming transport. No same-exchange reuse of incoming stock. Depth is forcing, not a water-volume solver. The example biome-mosaic connects all 19 presets with 38 directed corridors and updates one patch per reference week; its network is synthetic, not a geographic map. The isolated reference bundle includes all three habitat kernels and mosaic test. Run node --test tests/ecosystem-biomes.test.mjs.

## Terrain-driven ecological placement and land use

layoutEcologicalTerrain accepts a bounded finite elevation raster (meters for default lapse rate), latitude span, sea level, wind direction, rainfall forcing and drainage thresholds. It distinguishes boundary-connected submerged ocean from inland basins, uses existing priority-flood and flow accumulation kernels for lakes/wetlands/streams, applies a stylized directional rain-shadow model, and classifies land biomes by temperature/rain/elevation. All boundary cells are outlets; marine submergence requires strict elevation below sea level. The inferred depression depth is potential filled depth, not predicted lake volume or water persistence. Stream threshold and rain are model units; cell spacing/area are not calibrated. Dry patches connect to first downstream aquatic patch in outlet-to-headwater order, avoiding repeated path walks; direct runoff corridors abstract intervening terrestrial transport and retention. Marine neighbors exchange stocks; no ocean circulation. terrainBiomeProfile uses actual terrain temperature/rain and bounded scaled depth while retaining the chosen profile's biological coefficients. Inputs may originate from existing tectonics or noise terrain samplers.

observeBiomeTransition requires consecutive matching target observations; changed or recovered target resets the pending record. The caller chooses observation frequency and required count. convertBiomePatch uses a zero-stock target schema, retains compatible pools, returns incompatible living biomass to litter or detritus, and accounts for soil-water and oxygen release. It is a discrete accepted change after hysteresis, not continuous vegetation species succession; no spontaneous colonization. Caller must update profiles/corridors/revisions atomically with accepted conversion. A barren converted habitat needs compatible seed/biomass transport to recolonize. No automatic conversion at runtime in the example.

ecologicalLandUse applies labor- and reserve-limited harvest to actual ecological living stocks, deterministic priority ordering, clearing to local detritus, waste fraction, external nutrient/irrigation inputs and explicit exported quantities. Do not double-count exported receipts in the existing independent renewable-harvest model. Caller owns society-side inventory and labor reservations, and any physical unit conversion. landUseCorridors reduces land/shore connectivity using supplied fragmentation, without reducing hydraulic runoff or water corridors. No automatic farm crop or settlement behavior.

examples/terrain-ecology-world.mjs composes the existing geology noise and an explicit seeded west-ocean/east-land elevation envelope with terrain layout, patch profiles, ecology, network and optional forestry/fishing receipts. Seed 17, 12x9, 104 weeks: nine biome categories, 51 marine cells, 389 corridors, 5043.2 opening nutrient-equivalent units. Baseline forest cover at selected patch .5228; development case .1479; 16.5023 harvested, 14.02695 exported, 10.4 nutrients imported. Seed 39, 20x14, 156 weeks, development: nine categories, 102 marine cells, 904 corridors, 14.3576 exported, 15.6 nutrient input; maximum material residual 4.19e-11. Both fixtures are synthetic. Fish stock declines too far for a calibrated sustainable ecosystem, so no equilibrium claim. The reference uses a standardized patch per cell; it is not a physical hectare model. Six targeted test cases: five direct unit cases plus deterministic integration and multi-year ledgers. Real Node/full CI and standalone adoption pending for this batch.

## Managed land, flood exposure and regional epochs

farmStep uses a separate managed footprint with crop/seed, pasture/pasture seed, livestock/feed, litter and nutrient stocks. Plant growth competes for soil water, space and nutrients via plantCompetition; existing livestock consume actual feed then pasture and return unassimilated material and mortality to litter. Explicit import receipts, labor-limited sowing/harvest/slaughter, reserves, crop seed allocation, irrigation and disturbance. Rates are synthetic per reference tick. No livestock or crop rescue; no discrete animals, species-specific crops or farm economy. establishFarm replaces a terrestrial biome stock schema, retains compatible herbaceous pasture and recycles all other biomass to local litter. abandonFarm performs the reverse, optionally retains pasture and explicit feral livestock fraction; reforestation requires incoming compatible seeds, not newly initialized trees. Caller must own land-use graph changes and use exactly one authority per footprint.

floodExposure propagates explicit static water-surface levels through connected submerged cardinal neighbors using a priority heap. Highest connected water level wins; equal level prefers higher salinity, then lower source index. This is a bounded exposure envelope, not a volume-conserving inundation, tidal or mixing simulation. soilConditionStep produces bounded degradation/recovery with erosion, compaction, salt, cover and restoration. The example uses soil condition as a productivity/infiltration modifier and flooding as damage forcing. No physical soil transport is implied.

EcologyRegionClock canonically orders patches/edges, stages patch-local results from the committed opening epoch under a caller-selected patch-count budget, and publishes only after the whole-network exchange. Separate allowExchange flag permits scheduling that indivisible O(P+E) phase; no hard frame-time guarantee or background thread. snapshot/checkpoint are detached; a checkpoint stores only the last committed epoch and discards staged work on restore. Caller supplies compatible immutable graph and profiles with a baseId that identifies their revision; no automatic content hash or cross-region exchange. Clock currently operates on wild biome schemas only. Existing createRegionGenerationStore can publish several checkpoints with one root generation and leave unchanged regions intact; tests/ecosystem-region-save.test.mjs exercises actual disk I/O, pending CI. No managed farm persistence adapter or asynchronous boundary protocol yet.

examples/managed-ecology.mjs simulates 208 weekly ticks with field, wild grassland seed source and freshwater marsh. Abandonment at week 104; 20 flood weeks; opening material 157.6, imported 15, exported 44.83518 (43.93518 crop and .9 livestock), final 127.76482. End soil condition .5097 passive vs .9910 active restoration; vegetation .4196 vs 1.1345. Without flooding, condition .7392; separate 260-week managed-only run exported 58.91750. Max material residual across scenarios <1e-13; water <8e-15 and oxygen 0. Wetland oxygen may collapse; slow vegetation recovery and declining livestock/crop stocks are not calibrated predictions. Seven direct-source cases passed at be3a10f, plus an actual disk fixture awaiting Node CI. The isolated local-ecology bundle expects 56 tests. No native port in this batch.
