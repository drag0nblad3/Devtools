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
