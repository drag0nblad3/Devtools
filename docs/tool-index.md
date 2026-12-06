# Tool index

Select by task. Start with [integration guide](integration-guide.md) and [choosing algorithms](choosing-tools.md). Paths beginning `runtime/` are under `godot-lab/runtime/`. Primary entries, not every dependency.

## Independent workbenches

| Tool | Guide | Entry point |
|---|---|---|
| Visual stock-and-flow systems builder | [visual-systems](visual-systems.md) | `studio/visual-systems/index.html` |

## Evolving landscapes and living ecosystems

| Tool | Guide | Entry point |
|---|---|---|
| Hydraulic terrain and sediment transport | [living-landscape](living-landscape.md) | `lib/hydraulic-terrain.mjs` |
| Terrain excavation support cascade | [living-landscape](living-landscape.md) | `lib/terrain-support.mjs` |
| Sparse persistent volumetric terrain | [living-landscape](living-landscape.md) | `lib/voxel-region.mjs` |
| Regional elevation and seamless detail sampler | [living-landscape](living-landscape.md) | `lib/regional-terrain-sampler.mjs` |
| Local infrastructure impact index | [living-landscape](living-landscape.md) | `lib/terrain-infrastructure-impact.mjs` |
| Sparse region record partition | [living-landscape](living-landscape.md) | `lib/region-records.mjs` |
| Independent region save slots | [living-landscape](living-landscape.md) | `lib/region-save.mjs` |
| Deterministic environmental feature worker | [living-landscape](living-landscape.md) | `lib/environment-feature-worker.mjs` |
| Seasonal climate forcing | [living-landscape](living-landscape.md) | `lib/ecosystem-climate.mjs` |
| Soil moisture and water ledger | [living-landscape](living-landscape.md) | `lib/ecosystem-soil.mjs` |
| Shared-resource plant competition and germination | [living-landscape](living-landscape.md) | `lib/plant-competition.mjs` |
| Decomposition and nutrient recycling | [living-landscape](living-landscape.md) | `lib/ecosystem-decomposition.mjs` |
| Capacity-limited biomass dispersal | [living-landscape](living-landscape.md) | `lib/ecosystem-dispersal.mjs` |
| Disease compartment transitions | [living-landscape](living-landscape.md) | `lib/ecosystem-disease.mjs` |
| Food-limited stage reproduction | [living-landscape](living-landscape.md) | `lib/ecosystem-life-cycle.mjs` |
| Disturbance and biomass fate | [living-landscape](living-landscape.md) | `lib/ecosystem-disturbance.mjs` |
| Pollination and seed allocation | [living-landscape](living-landscape.md) | `lib/ecosystem-pollination.mjs` |
| Encounter-limited feeding demand | [living-landscape](living-landscape.md) | `lib/ecosystem-feeding.mjs` |

| Multi-prey diet and shared intake | [living-landscape](living-landscape.md) | `lib/ecosystem-diet.mjs` |
| Canopy light and phenology | [living-landscape](living-landscape.md) | `lib/ecosystem-canopy.mjs` |
| Layered soil water and nutrient transport | [living-landscape](living-landscape.md) | `lib/ecosystem-soil-profile.mjs` |
| Individual energy and mass metabolism | [living-landscape](living-landscape.md) | `lib/ecosystem-metabolism.mjs` |
| Gestation and clutch escrow | [living-landscape](living-landscape.md) | `lib/ecosystem-reproduction.mjs` |
| Local fire spread | [living-landscape](living-landscape.md) | `lib/ecosystem-disturbance-spread.mjs` |
| Mutualistic material exchange | [living-landscape](living-landscape.md) | `lib/ecosystem-mutualism.mjs` |
| Local contact disease | [living-landscape](living-landscape.md) | `lib/ecosystem-contact.mjs` |
| Conservative aggregate/individual detail transfer | [living-landscape](living-landscape.md) | `lib/ecosystem-cohort-detail.mjs` |
| Habitat and erosion feedback | [living-landscape](living-landscape.md) | `lib/ecosystem-habitat-feedback.mjs` |
| Inherited traits | [living-landscape](living-landscape.md) | `lib/ecosystem-traits.mjs` |
| Observation-based foraging intent | [living-landscape](living-landscape.md) | `lib/ecosystem-local-foraging.mjs` |
| Host parasite burden | [living-landscape](living-landscape.md) | `lib/ecosystem-parasite-load.mjs` |
| Detached voxel window mesh worker | [living-landscape](living-landscape.md) | `lib/voxel-window-worker.mjs` |
| Immutable region commit planning | [living-landscape](living-landscape.md) | `lib/region-commit-plan.mjs` |
| Region generation root save store | [living-landscape](living-landscape.md) | `lib/region-generation-store.mjs` |
| Native voxel halo worker and staging | [living-landscape](living-landscape.md) | `runtime/voxel_window_worker.gd`; `runtime/voxel_window_stage.gd` |

| Coarse aquatic habitat and oxygen ledger | [living-landscape](living-landscape.md) | `lib/ecosystem-aquatic.mjs` |
| Forest succession and size classes | [living-landscape](living-landscape.md) | `lib/ecosystem-forest.mjs` |
| Cross-habitat stock exchange | [living-landscape](living-landscape.md) | `lib/ecosystem-exchange.mjs` |

| Editable coarse biome presets and seasonal forcing | [living-landscape](living-landscape.md) | `lib/ecosystem-biomes.mjs` |
| Grassland, scrub, desert and tundra vegetation | [living-landscape](living-landscape.md) | `lib/ecosystem-open-habitat.mjs` |
| Common biome patch step | [living-landscape](living-landscape.md) | `lib/ecosystem-biome-step.mjs` |
| Sparse habitat corridor exchange | [living-landscape](living-landscape.md) | `lib/ecosystem-biome-network.mjs` |

| Terrain-driven ecological layout and drainage corridors | [living-landscape](living-landscape.md) | `lib/ecosystem-terrain-layout.mjs` |
| Terrain climate and depth adaptation | [living-landscape](living-landscape.md) | `lib/ecosystem-terrain-profile.mjs` |
| Hysteretic biome transitions and stock conversion | [living-landscape](living-landscape.md) | `lib/ecosystem-biome-transition.mjs` |
| Labor-limited ecological harvest, clearing and fragmentation | [living-landscape](living-landscape.md) | `lib/ecosystem-land-use.mjs` |

| Managed crops, pasture, livestock and labor receipts | [living-landscape](living-landscape.md) | `lib/ecosystem-agriculture.mjs` |
| Flood exposure and persistent soil condition | [living-landscape](living-landscape.md) | `lib/ecosystem-flood-exposure.mjs` |
| Wild/managed land conversion and abandonment | [living-landscape](living-landscape.md) | `lib/ecosystem-farm-conversion.mjs` |
| Budgeted regional ecological epochs and checkpoints | [living-landscape](living-landscape.md) | `lib/ecosystem-region-clock.mjs` |

## Workshop large terrain editing and rebuilding

| Goal | Documentation | Main entry |
|---|---|---|
| terrain patch history | [workshop-terrain-rebuild](workshop-terrain-rebuild.md) | `lib/terrain-patch-history.mjs` |
| chunk rebuild queue | [workshop-terrain-rebuild](workshop-terrain-rebuild.md) | `lib/chunk-rebuild-queue.mjs` |
| heightfield chunk mesh | [workshop-terrain-rebuild](workshop-terrain-rebuild.md) | `lib/heightfield-chunk-mesh.mjs` |
| Global sparse procedural terrain and weighted mesh cache | [workshop-procedural-terrain](workshop-procedural-terrain.md) | `lib/procedural-terrain.mjs` |
| Conservative terrain error and visual detail selection | [workshop-procedural-terrain](workshop-procedural-terrain.md) | `lib/terrain-lod-policy.mjs` |
| Route across loaded terrain tiles | [workshop-procedural-terrain](workshop-procedural-terrain.md) | `lib/terrain-tile-route.mjs` |
| Local terrain navigation tiles and route revisions | [workshop-procedural-terrain](workshop-procedural-terrain.md) | `lib/terrain-navigation-tile.mjs` |
| Conservative integer deformation proposals | [workshop-procedural-terrain](workshop-procedural-terrain.md) | `lib/terrain-deformation.mjs` |
| Native visual-only terrain LOD | [workshop-procedural-terrain](workshop-procedural-terrain.md) | `godot-lab/runtime/heightfield_visual_lod.gd` |
| Native sparse terrain authority | [workshop-terrain-rebuild](workshop-terrain-rebuild.md) | `godot-lab/runtime/heightfield_authority.gd` |
| Boundary-preserving terrain visual LOD | [workshop-terrain-rebuild](workshop-terrain-rebuild.md) | `lib/heightfield-lod.mjs` |
| Adaptive frame phase allowance | [workshop-terrain-rebuild](workshop-terrain-rebuild.md) | `lib/adaptive-work-budget.mjs` |
| Native persistent terrain rebuild and collision publication | [workshop-terrain-rebuild](workshop-terrain-rebuild.md) | `godot-lab/runtime/heightfield_rebuild_controller.gd` |
| heightfield mesh worker | [workshop-terrain-rebuild](workshop-terrain-rebuild.md) | `lib/heightfield-mesh-worker.mjs` |

## Workshop adoption and recovery

| Goal | Documentation | Main entry |
|---|---|---|
| foothold selection | [workshop-adoption-recovery](workshop-adoption-recovery.md) | `lib/foothold-selection.mjs` |
| support step admission | [workshop-adoption-recovery](workshop-adoption-recovery.md) | `lib/support-step-admission.mjs` |
| asset release gate | [workshop-adoption-recovery](workshop-adoption-recovery.md) | `lib/asset-release-gate.mjs` |
| animation pose blend | [workshop-adoption-recovery](workshop-adoption-recovery.md) | `lib/animation-pose-blend.mjs` |
| Native graph editor | [workshop-adoption-recovery](workshop-adoption-recovery.md) | `runtime/graph_editor_view.gd` |
| Native heightfield brush | [workshop-adoption-recovery](workshop-adoption-recovery.md) | `runtime/heightfield_brush_view.gd` |

## Workshop terrain and campaign validation

| Goal | Documentation | Main entry |
|---|---|---|
| terrain foot sampling | [workshop-terrain-campaign](workshop-terrain-campaign.md) | `lib/terrain-foot-sampling.mjs` |
| support polygon | [workshop-terrain-campaign](workshop-terrain-campaign.md) | `lib/support-polygon.mjs` |
| stance foot lock | [workshop-terrain-campaign](workshop-terrain-campaign.md) | `lib/stance-foot-lock.mjs` |
| body height planning | [workshop-terrain-campaign](workshop-terrain-campaign.md) | `lib/body-height-planning.mjs` |
| uv overlap audit | [workshop-terrain-campaign](workshop-terrain-campaign.md) | `lib/uv-overlap-audit.mjs` |
| campaign solvability | [workshop-terrain-campaign](workshop-terrain-campaign.md) | `lib/campaign-solvability.mjs` |
| instrument synthesis | [workshop-terrain-campaign](workshop-terrain-campaign.md) | `lib/instrument-synthesis.mjs` |
| curved strip uv | [workshop-terrain-campaign](workshop-terrain-campaign.md) | `lib/curved-strip-uv.mjs` |
| benchmark samples | [workshop-terrain-campaign](workshop-terrain-campaign.md) | `lib/benchmark-samples.mjs` |

## Workshop IK and connected content pipelines

| Goal | Documentation | Main entry |
|---|---|---|
| two bone ik | [workshop-ik-content](workshop-ik-content.md) | `lib/two-bone-ik.mjs` |
| two bone pose | [workshop-ik-content](workshop-ik-content.md) | `lib/two-bone-pose.mjs` |
| bone socket transforms | [workshop-ik-content](workshop-ik-content.md) | `lib/bone-socket-transforms.mjs` |
| history quest seeds | [workshop-ik-content](workshop-ik-content.md) | `lib/history-quest-seeds.mjs` |
| terrain edit chunks | [workshop-ik-content](workshop-ik-content.md) | `lib/terrain-edit-chunks.mjs` |
| editor graph layout | [workshop-ik-content](workshop-ik-content.md) | `lib/editor-graph-layout.mjs` |
| planar uv islands | [workshop-ik-content](workshop-ik-content.md) | `lib/planar-uv-islands.mjs` |
| coevolving policies | [workshop-ik-content](workshop-ik-content.md) | `lib/coevolving-policies.mjs` |
| ambient layer synthesis | [workshop-ik-content](workshop-ik-content.md) | `lib/ambient-layer-synthesis.mjs` |

## Workshop creature, competition and editor pipelines

| Goal | Documentation | Main entry |
|---|---|---|
| creature body plan | [workshop-creatures-editors](workshop-creatures-editors.md) | `lib/creature-body-plan.mjs` |
| skin deformation | [workshop-creatures-editors](workshop-creatures-editors.md) | `lib/skin-deformation.mjs` |
| gait cycle | [workshop-creatures-editors](workshop-creatures-editors.md) | `lib/gait-cycle.mjs` |
| mesh deformation audit | [workshop-creatures-editors](workshop-creatures-editors.md) | `lib/mesh-deformation-audit.mjs` |
| graph edit transactions | [workshop-creatures-editors](workshop-creatures-editors.md) | `lib/graph-edit-transactions.mjs` |
| terrain brush | [workshop-creatures-editors](workshop-creatures-editors.md) | `lib/terrain-brush.mjs` |
| competitive policy search | [workshop-creatures-editors](workshop-creatures-editors.md) | `lib/competitive-policy-search.mjs` |
| character history | [workshop-creatures-editors](workshop-creatures-editors.md) | `lib/character-history.mjs` |
| asset topology audit | [workshop-creatures-editors](workshop-creatures-editors.md) | `lib/asset-topology-audit.mjs` |
| audio loop crossfade | [workshop-creatures-editors](workshop-creatures-editors.md) | `lib/audio-loop-crossfade.mjs` |
| procedural sound variants | [workshop-creatures-editors](workshop-creatures-editors.md) | `lib/procedural-sound-variants.mjs` |
| pcm wave export | [workshop-creatures-editors](workshop-creatures-editors.md) | `lib/pcm-wave-export.mjs` |

## Workshop character and campaign pipelines

| Goal | Documentation | Main entry |
|---|---|---|
| pareto front | [workshop-character-campaign](workshop-character-campaign.md) | `lib/pareto-front.mjs` |
| adversarial policy audit | [workshop-character-campaign](workshop-character-campaign.md) | `lib/adversarial-policy-audit.mjs` |
| pacing sequence | [workshop-character-campaign](workshop-character-campaign.md) | `lib/pacing-sequence.mjs` |
| campaign branches | [workshop-character-campaign](workshop-character-campaign.md) | `lib/campaign-branches.mjs` |
| character mesh assembly | [workshop-character-campaign](workshop-character-campaign.md) | `lib/character-mesh-assembly.mjs` |
| triangle uv layout | [workshop-character-campaign](workshop-character-campaign.md) | `lib/triangle-uv-layout.mjs` |
| chart material bake | [workshop-character-campaign](workshop-character-campaign.md) | `lib/chart-material-bake.mjs` |
| mesh vertex normals | [workshop-character-campaign](workshop-character-campaign.md) | `lib/mesh-vertex-normals.mjs` |
| audio environment | [workshop-character-campaign](workshop-character-campaign.md) | `lib/audio-environment.mjs` |
| instrument envelope | [workshop-character-campaign](workshop-character-campaign.md) | `lib/instrument-envelope.mjs` |
| render suite audit | [workshop-character-campaign](workshop-character-campaign.md) | `lib/render-suite-audit.mjs` |
| skeleton rest | [workshop-character-campaign](workshop-character-campaign.md) | `lib/skeleton-rest.mjs` |
| quest template generation | [workshop-character-campaign](workshop-character-campaign.md) | `lib/quest-template-generation.mjs` |
| Native debug property editor | [workshop-character-campaign](workshop-character-campaign.md) | `runtime/property_inspector_view.gd` |

## Workshop production pipelines

| Goal | Documentation | Main entry |
|---|---|---|
| discrete strategy search | [workshop-production](workshop-production.md) | `lib/discrete-strategy-search.mjs` |
| counterexample reduction | [workshop-production](workshop-production.md) | `lib/counterexample-reduction.mjs` |
| scenario test matrix | [workshop-production](workshop-production.md) | `lib/scenario-test-matrix.mjs` |
| action costs | [workshop-production](workshop-production.md) | `lib/action-costs.mjs` |
| conditional effects | [workshop-production](workshop-production.md) | `lib/conditional-effects.mjs` |
| target selection | [workshop-production](workshop-production.md) | `lib/target-selection.mjs` |
| skinned gltf | [workshop-production](workshop-production.md) | `lib/skinned-gltf.mjs` |
| rotation retarget | [workshop-production](workshop-production.md) | `lib/rotation-retarget.mjs` |
| stateful dialogue | [workshop-production](workshop-production.md) | `lib/stateful-dialogue.mjs` |
| quest objectives | [workshop-production](workshop-production.md) | `lib/quest-objectives.mjs` |
| drag drop transaction | [workshop-production](workshop-production.md) | `lib/drag-drop-transaction.mjs` |
| polyphonic audio | [workshop-production](workshop-production.md) | `lib/polyphonic-audio.mjs` |
| performance regression | [workshop-production](workshop-production.md) | `lib/performance-regression.mjs` |
| sprite sheet frames | [workshop-production](workshop-production.md) | `lib/sprite-sheet-frames.mjs` |
| Native slot drag proposal | [workshop-production](workshop-production.md) | `runtime/slot_drop_control.gd` |

## Workshop integrated pipelines

| Goal | Documentation | Main entry |
|---|---|---|
| mechanic candidates | [workshop-pipelines](workshop-pipelines.md) | `lib/mechanic-candidates.mjs` |
| strategy tournament | [workshop-pipelines](workshop-pipelines.md) | `lib/strategy-tournament.mjs` |
| difficulty profile | [workshop-pipelines](workshop-pipelines.md) | `lib/difficulty-profile.mjs` |
| ability commitments | [workshop-pipelines](workshop-pipelines.md) | `lib/ability-commitments.mjs` |
| damage resolution | [workshop-pipelines](workshop-pipelines.md) | `lib/damage-resolution.mjs` |
| finite rule audit | [workshop-pipelines](workshop-pipelines.md) | `lib/finite-rule-audit.mjs` |
| limb mesh | [workshop-pipelines](workshop-pipelines.md) | `lib/limb-mesh.mjs` |
| skin influences | [workshop-pipelines](workshop-pipelines.md) | `lib/skin-influences.mjs` |
| retarget translations | [workshop-pipelines](workshop-pipelines.md) | `lib/retarget-translations.mjs` |
| narrative facts | [workshop-pipelines](workshop-pipelines.md) | `lib/narrative-facts.mjs` |
| editor history | [workshop-pipelines](workshop-pipelines.md) | `lib/editor-history.mjs` |
| grid hit routing | [workshop-pipelines](workshop-pipelines.md) | `lib/grid-hit-routing.mjs` |
| procedural note plan | [workshop-pipelines](workshop-pipelines.md) | `lib/procedural-note-plan.mjs` |
| note synthesis | [workshop-pipelines](workshop-pipelines.md) | `lib/note-synthesis.mjs` |
| mesh obj export | [workshop-pipelines](workshop-pipelines.md) | `lib/mesh-obj-export.mjs` |
| Native virtualized row control | [workshop-pipelines](workshop-pipelines.md) | `runtime/virtual_list_view.gd` |

## Game development workshop

| Goal | Documentation | Main entry |
|---|---|---|
| dice distributions | [game-development-workshop](game-development-workshop.md) | `lib/dice-distributions.mjs` |
| weighted card draw | [game-development-workshop](game-development-workshop.md) | `lib/weighted-card-draw.mjs` |
| playtest matchups | [game-development-workshop](game-development-workshop.md) | `lib/playtest-matchups.mjs` |
| resource loop audit | [game-development-workshop](game-development-workshop.md) | `lib/resource-loop-audit.mjs` |
| paired sensitivity | [game-development-workshop](game-development-workshop.md) | `lib/paired-sensitivity.mjs` |
| card zones | [game-development-workshop](game-development-workshop.md) | `lib/card-zones.mjs` |
| trigger resolution | [game-development-workshop](game-development-workshop.md) | `lib/trigger-resolution.mjs` |
| phase turn order | [game-development-workshop](game-development-workshop.md) | `lib/phase-turn-order.mjs` |
| texture atlas layout | [game-development-workshop](game-development-workshop.md) | `lib/texture-atlas-layout.mjs` |
| bone retarget map | [game-development-workshop](game-development-workshop.md) | `lib/bone-retarget-map.mjs` |
| pixel regression | [game-development-workshop](game-development-workshop.md) | `lib/pixel-regression.mjs` |
| save mutation fixtures | [game-development-workshop](game-development-workshop.md) | `lib/save-mutation-fixtures.mjs` |
| adaptive panel layout | [game-development-workshop](game-development-workshop.md) | `lib/adaptive-panel-layout.mjs` |
| virtual list window | [game-development-workshop](game-development-workshop.md) | `lib/virtual-list-window.mjs` |
| mystery evidence | [game-development-workshop](game-development-workshop.md) | `lib/mystery-evidence.mjs` |
| dialogue graph audit | [game-development-workshop](game-development-workshop.md) | `lib/dialogue-graph-audit.mjs` |
| encounter budget | [game-development-workshop](game-development-workshop.md) | `lib/encounter-budget.mjs` |
| adaptive audio plan | [game-development-workshop](game-development-workshop.md) | `lib/adaptive-audio-plan.mjs` |
| inspector fields | [game-development-workshop](game-development-workshop.md) | `lib/inspector-fields.mjs` |
| mechanic portfolio | [game-development-workshop](game-development-workshop.md) | `lib/mechanic-portfolio.mjs` |

## Utility development and regional agents

| Goal | Documentation | Main entry |
|---|---|---|
| Multi-hop shared utility dispatch | [utility-development](utility-development.md) | `lib/utility-network.mjs` |
| Sustained outages and service restoration | [utility-development](utility-development.md) | `lib/utility-outages.mjs` |
| Discounted investment scenarios and liquidity | [utility-development](utility-development.md) | `lib/investment-scenarios.mjs` |
| Locally informed occupational choices | [utility-development](utility-development.md) | `lib/occupational-choice.mjs` |
| Persistent finite-resource apprenticeships | [utility-development](utility-development.md) | `lib/apprenticeship-contracts.mjs` |
| Revisioned local subscriptions | [utility-development](utility-development.md) | `lib/local-observation-index.mjs` |
| Atomic entity-local revisioned transactions | [utility-development](utility-development.md) | `lib/revisioned-entities.mjs` |
| Funded infrastructure project escrow | [utility-development](utility-development.md) | `lib/public-project-finance.mjs` |
| Actual service billing and arrears | [utility-development](utility-development.md) | `lib/utility-billing.mjs` |
| Observed enterprise performance | [utility-development](utility-development.md) | `lib/enterprise-performance.mjs` |
| Voluntary household labor relocation | [utility-development](utility-development.md) | `lib/labor-mobility.mjs` |

## Industrial decisions and sparse scheduling

| Goal | Documentation | Main entry |
|---|---|---|
| Industrial stage throughput and bottlenecks | [industrial-decisions](industrial-decisions.md) | `lib/industrial-throughput.mjs` |
| Counterfactual investment output | [industrial-decisions](industrial-decisions.md) | `lib/industrial-counterfactual.mjs` |
| Fuel-limited energy generation | [industrial-decisions](industrial-decisions.md) | `lib/fuel-conversion.mjs` |
| Integer energy storage losses | [industrial-decisions](industrial-decisions.md) | `lib/energy-storage.mjs` |
| Revisioned bilateral purchase negotiation | [industrial-decisions](industrial-decisions.md) | `lib/purchase-negotiation.mjs` |
| Carrier fee escrow | [industrial-decisions](industrial-decisions.md) | `lib/carrier-settlement.mjs` |
| Household skilled time allocation | [industrial-decisions](industrial-decisions.md) | `lib/household-time-budget.mjs` |
| Sparse actor wake agenda | [industrial-decisions](industrial-decisions.md) | `lib/actor-agenda.mjs` |
| Round-trip fleet capacity envelope | [industrial-decisions](industrial-decisions.md) | `lib/fleet-throughput.mjs` |
| Household wealth diagnostics | [industrial-decisions](industrial-decisions.md) | `lib/household-wealth.mjs` |
| Shared service work gating | [industrial-decisions](industrial-decisions.md) | `lib/service-work-gating.mjs` |

## Industrial logistics and capital

| Goal | Documentation | Main entry |
|---|---|---|
| Escrow-backed physical delivery | [industrial-logistics](industrial-logistics.md) | `lib/delivery-contracts.mjs` |
| Condition and technology-limited machinery | [industrial-logistics](industrial-logistics.md) | `lib/machine-capacity.mjs` |
| Local capital investment proposals | [industrial-logistics](industrial-logistics.md) | `lib/capital-expansion.mjs` |
| Incoming warehouse volume allocation | [industrial-logistics](industrial-logistics.md) | `lib/warehouse-capacity.mjs` |
| Machine/labor/material planning | [industrial-logistics](industrial-logistics.md) | `lib/industrial-work-planning.mjs` |
| Exact resource custody reconciliation | [industrial-logistics](industrial-logistics.md) | `lib/inventory-reconciliation.mjs` |
| Seeded cargo loss | [industrial-logistics](industrial-logistics.md) | `lib/delivery-risk.mjs` |
| Bounded local actor wakes | [industrial-logistics](industrial-logistics.md) | `lib/event-wake-planning.mjs` |
| Persistent warehouse commitments | [industrial-logistics](industrial-logistics.md) | `lib/storage-commitments.mjs` |
| Interrupted production and recovery | [industrial-logistics](industrial-logistics.md) | `lib/production-interruptions.mjs` |
| Completed capital commissioning | [industrial-logistics](industrial-logistics.md) | `lib/project-commissioning.mjs` |

## Local economy and production integration

| Goal | Documentation | Main entry |
|---|---|---|
| Bilateral local market clearing | [local-economy](local-economy.md) | `lib/local-market-clearing.mjs` |
| Persistent production and station occupancy | [local-economy](local-economy.md) | `lib/production-jobs.mjs` |
| Authorized business liquidation | [local-economy](local-economy.md) | `lib/business-liquidation.mjs` |
| Progressive marginal tax assessment | [local-economy](local-economy.md) | `lib/tax-assessment.mjs` |
| Voluntary housing occupancy | [local-economy](local-economy.md) | `lib/housing-allocation.mjs` |
| Weighted collective decisions | [local-economy](local-economy.md) | `lib/collective-decisions.mjs` |
| Upstream input bill forecast | [local-economy](local-economy.md) | `lib/production-input-forecast.mjs` |
| Bounded historical statistics | [local-economy](local-economy.md) | `lib/historical-aggregates.mjs` |
| Funded owner dividends | [local-economy](local-economy.md) | `lib/dividend-distribution.mjs` |
| Cashflow reconciliation | [local-economy](local-economy.md) | `lib/cashflow-history.mjs` |

## Regional history and development

| Goal | Documentation | Main entry |
|---|---|---|
| Parcel ownership and leases | [regional-history](regional-history.md) | `lib/land-tenure.mjs` |
| Authorized parcel development reservations | [regional-history](regional-history.md) | `lib/parcel-development.mjs` |
| Institution founding and dissolution | [regional-history](regional-history.md) | `lib/institution-charters.mjs` |
| Observed agreement compliance | [regional-history](regional-history.md) | `lib/agreement-compliance.mjs` |
| Priority credit network clearing | [regional-history](regional-history.md) | `lib/credit-clearing.mjs` |
| Causal historical event records | [regional-history](regional-history.md) | `lib/historical-records.mjs` |
| Resource-limited archive upkeep | [regional-history](regional-history.md) | `lib/archive-preservation.mjs` |
| Local cultural divergence | [regional-history](regional-history.md) | `lib/cultural-divergence.mjs` |
| Renewable stock regeneration and harvest | [regional-history](regional-history.md) | `lib/renewable-harvest.mjs` |
| Private opportunity estimates | [regional-history](regional-history.md) | `lib/local-opportunity-memory.mjs` |

## Generational development and institutions

| Goal | Documentation | Main entry |
|---|---|---|
| Individual life stages and identities | [generational-institutions](generational-institutions.md) | `lib/life-course.mjs` |
| Cleared estate allocation | [generational-institutions](generational-institutions.md) | `lib/estate-distribution.mjs` |
| Bilateral ownership share exchange | [generational-institutions](generational-institutions.md) | `lib/ownership-exchange.mjs` |
| Scheduled installments and arrears | [generational-institutions](generational-institutions.md) | `lib/scheduled-obligations.mjs` |
| Authorized debt and collateral resolution | [generational-institutions](generational-institutions.md) | `lib/debt-resolution.mjs` |
| Institutional cash/material reservations | [generational-institutions](generational-institutions.md) | `lib/institution-budgets.mjs` |
| Role succession | [generational-institutions](generational-institutions.md) | `lib/role-succession.mjs` |
| Recurring event windows | [generational-institutions](generational-institutions.md) | `lib/recurring-calendar.mjs` |
| Overlapping group memberships | [generational-institutions](generational-institutions.md) | `lib/plural-affiliations.mjs` |
| Knowledge decay and preservation | [generational-institutions](generational-institutions.md) | `lib/knowledge-retention.mjs` |
| Compatible technology design candidates | [generational-institutions](generational-institutions.md) | `lib/design-combinations.mjs` |
| Restricted purpose donations | [generational-institutions](generational-institutions.md) | `lib/patronage-funding.mjs` |
| Voluntary pilgrimage proposals | [generational-institutions](generational-institutions.md) | `lib/pilgrimage-planning.mjs` |
| Procedural fictional traditions | [generational-institutions](generational-institutions.md) | `lib/procedural-traditions.mjs` |
| Directed encounter relationships | [generational-institutions](generational-institutions.md) | `lib/relationship-history.mjs` |

## Technology, culture, finance and communication

| Goal | Documentation | Main entry |
|---|---|---|
| Persistent local research | [technology-culture-finance](technology-culture-finance.md) | `lib/research-progress.mjs` |
| Resource-limited seeded experiments | [technology-culture-finance](technology-culture-finance.md) | `lib/experimental-discovery.mjs` |
| Technology installation | [technology-culture-finance](technology-culture-finance.md) | `lib/technology-adoption.mjs` |
| Business expansion and distress | [technology-culture-finance](technology-culture-finance.md) | `lib/enterprise-lifecycle.mjs` |
| Joint enterprise capitalization | [technology-culture-finance](technology-culture-finance.md) | `lib/enterprise-formation.mjs` |
| Voluntary household transitions | [technology-culture-finance](technology-culture-finance.md) | `lib/household-transitions.mjs` |
| Funded bilateral credit and repayment | [technology-culture-finance](technology-culture-finance.md) | `lib/credit-contracts.mjs` |
| Explicit balance-sheet positions | [technology-culture-finance](technology-culture-finance.md) | `lib/financial-position.mjs` |
| Delayed local messages | [technology-culture-finance](technology-culture-finance.md) | `lib/local-message-network.mjs` |
| Origin-deduplicated message forwarding | [technology-culture-finance](technology-culture-finance.md) | `lib/message-inbox.mjs` |
| Private trust-weighted beliefs | [technology-culture-finance](technology-culture-finance.md) | `lib/local-belief-updates.mjs` |
| Voluntary cultural or religious affiliation | [technology-culture-finance](technology-culture-finance.md) | `lib/tradition-affiliation.mjs` |
| Resource-limited community practices | [technology-culture-finance](technology-culture-finance.md) | `lib/community-practices.mjs` |
| Tradition branching and ancestry | [technology-culture-finance](technology-culture-finance.md) | `lib/tradition-branches.mjs` |

## Decentralized development

| Goal | Documentation | Main entry |
|---|---|---|
| Preventive maintenance forecast | [decentralized-development](decentralized-development.md) | `lib/maintenance-forecast.mjs` |
| Bounded imperfect asset inspection | [decentralized-development](decentralized-development.md) | `lib/asset-inspection.mjs` |
| Replay-safe embodied material accounting | [decentralized-development](decentralized-development.md) | `lib/embodied-materials.mjs` |
| Repair versus replacement analysis | [decentralized-development](decentralized-development.md) | `lib/asset-replacement.mjs` |
| Private household purchase intentions | [decentralized-development](decentralized-development.md) | `lib/household-demand.mjs` |
| Local enterprise production planning | [decentralized-development](decentralized-development.md) | `lib/enterprise-planning.mjs` |
| Adaptive posted prices | [decentralized-development](decentralized-development.md) | `lib/local-price-adjustment.mjs` |
| Bilateral labor commitments | [decentralized-development](decentralized-development.md) | `lib/labor-market.mjs` |
| Balanced institutional transfers | [decentralized-development](decentralized-development.md) | `lib/treasury-transfers.mjs` |
| Shared service allocation | [decentralized-development](decentralized-development.md) | `lib/shared-service-flow.mjs` |
| Vehicle fleet dispatch and arrivals | [decentralized-development](decentralized-development.md) | `lib/fleet-dispatch.mjs` |
| Voluntary settlement founding | [decentralized-development](decentralized-development.md) | `lib/settlement-founding.mjs` |
| Local knowledge diffusion | [decentralized-development](decentralized-development.md) | `lib/knowledge-diffusion.mjs` |
| Exact bounded capital portfolio | [decentralized-development](decentralized-development.md) | `lib/capital-project-selection.mjs` |
| Perishable stock aging | [decentralized-development](decentralized-development.md) | `lib/stock-aging.mjs` |
| Settlement decline and recovery | [decentralized-development](decentralized-development.md) | `lib/settlement-continuity.mjs` |

## Societal lifecycle and logistics

| Goal | Documentation | Main entry |
|---|---|---|
| Usage and weather deterioration | [societal-lifecycle](societal-lifecycle.md) | `lib/asset-deterioration.mjs` |
| Atomic repairs and upgrades | [societal-lifecycle](societal-lifecycle.md) | `lib/maintenance-work.mjs` |
| Maintenance project priority | [societal-lifecycle](societal-lifecycle.md) | `lib/maintenance-priority.mjs` |
| Embodied material salvage | [societal-lifecycle](societal-lifecycle.md) | `lib/salvage-materials.mjs` |
| Inventory replenishment and reserves | [societal-lifecycle](societal-lifecycle.md) | `lib/stock-replenishment.mjs` |
| Capacity-limited material dispatch | [societal-lifecycle](societal-lifecycle.md) | `lib/supply-dispatch.mjs` |
| Delayed freight and losses | [societal-lifecycle](societal-lifecycle.md) | `lib/freight-transit.mjs` |
| Dependent service availability | [societal-lifecycle](societal-lifecycle.md) | `lib/service-dependencies.mjs` |
| Skill-compatible labor allocation | [societal-lifecycle](societal-lifecycle.md) | `lib/workforce-allocation.mjs` |
| Per-capita essential consumption | [societal-lifecycle](societal-lifecycle.md) | `lib/essential-consumption.mjs` |
| Demographic change and housing | [societal-lifecycle](societal-lifecycle.md) | `lib/settlement-demography.mjs` |
| Voluntary migration and vacancies | [societal-lifecycle](societal-lifecycle.md) | `lib/settlement-migration.mjs` |
| Staged construction projects | [societal-lifecycle](societal-lifecycle.md) | `lib/construction-projects.mjs` |
| Condition-dependent transport capacity | [societal-lifecycle](societal-lifecycle.md) | `lib/infrastructure-condition.mjs` |
| Education and skill cohorts | [societal-lifecycle](societal-lifecycle.md) | `lib/skill-cohorts.mjs` |
| Queued freight per route leg | [societal-lifecycle](societal-lifecycle.md) | `lib/freight-network.mjs` |
| Material bill and shortage forecast | [societal-lifecycle](societal-lifecycle.md) | `lib/material-bills.mjs` |

## Cross-suite independent kernels

| Goal | Documentation | Main entry |
|---|---|---|
| Conservative groundwater exchange | [cross-suite-kernels](cross-suite-kernels.md) | `lib/groundwater-exchange.mjs` |
| Native material-grouped voxel mesh and collision | [cross-suite-kernels](cross-suite-kernels.md) | `runtime/voxel_realization.gd` |
| Chunk-aware block surface extraction | [cross-suite-kernels](cross-suite-kernels.md) | `lib/voxel-surface.mjs` |
| Competing trophic biomass transfer | [cross-suite-kernels](cross-suite-kernels.md) | `lib/trophic-transfer.mjs` |
| Dirty chunk invalidation with halo | [cross-suite-kernels](cross-suite-kernels.md) | `lib/dirty-chunks.mjs` |
| Subjective value of information | [cross-suite-kernels](cross-suite-kernels.md) | `lib/information-value.mjs` |
| Continuous translating AABB collision | [cross-suite-kernels](cross-suite-kernels.md) | `lib/swept-box.mjs` |
| Opening-stock production chains | [cross-suite-kernels](cross-suite-kernels.md) | `lib/production-tick.mjs` |
| Connected seeded interior partition | [cross-suite-kernels](cross-suite-kernels.md) | `lib/interior-partition.mjs` |
| Conservative frustum bounds | [cross-suite-kernels](cross-suite-kernels.md) | `lib/visibility-bounds.mjs` |
| Weighted revision-aware LRU | [cross-suite-kernels](cross-suite-kernels.md) | `lib/revision-cache.mjs` |

## Production utilities and authoring diagnostics

| Goal | Documentation | Main entry |
|---|---|---|
| Ordered content overrides and atomic registry publication | [production utilities](production-utilities.md) | `lib/content-layers.mjs` |
| Transitive typed content change impact | [production utilities](production-utilities.md) | `lib/content-impact.mjs` |
| Dependency-aware asset residency budget | [production utilities](production-utilities.md) | `lib/asset-residency-plan.mjs` |
| Bounded frame-spike evidence and phase attribution | [production utilities](production-utilities.md) | `lib/frame-spike-recorder.mjs` |
| Context-sensitive command palette ranking | [production utilities](production-utilities.md) | `lib/command-search.mjs` |
| Co-active input binding conflict and coverage audit | [production utilities](production-utilities.md) | `lib/input-binding-audit.mjs` |

| Masked override pose layers | [production utilities](production-utilities.md) | `lib/animation-layers.mjs` |
| Loop-safe presentation marker crossings | [production utilities](production-utilities.md) | `lib/animation-markers.mjs` |
| Cinematic camera tracks and obstruction response | [production utilities](production-utilities.md) | `lib/camera-shot-track.mjs` |
| Shared particle/decal/visual effect admission | [production utilities](production-utilities.md) | `lib/effect-admission.mjs` |
| Screen-safe anchored tooltips and menus | [production utilities](production-utilities.md) | `lib/anchored-overlay-layout.mjs` |
| Priority and coalescing notifications | [production utilities](production-utilities.md) | `lib/notification-center.mjs` |
| Presentation-only audio sample variation | [production utilities](production-utilities.md) | `lib/audio-event-variants.mjs` |
| Distance, pan and obstruction mix targets | [production utilities](production-utilities.md) | `lib/spatial-audio-mix.mjs` |
| Bounded pairwise test configurations | [production utilities](production-utilities.md) | `lib/pairwise-test-plan.mjs` |
| Typed content snapshot field diffs | [production utilities](production-utilities.md) | `lib/content-snapshot-diff.mjs` |

| Relative additive local poses | [production utilities](production-utilities.md) | `lib/animation-additive.mjs` |
| Analytic action recoil and hit response | [production utilities](production-utilities.md) | `lib/action-feedback.mjs` |
| Surface-aligned decal tangent quad | [production utilities](production-utilities.md) | `lib/surface-decal.mjs` |
| Seeded directional particle descriptors | [production utilities](production-utilities.md) | `lib/particle-emission.mjs` |
| Interruptible visual channel interpolation | [production utilities](production-utilities.md) | `lib/visual-transition.mjs` |
| Scoped directional menu navigation and reachability | [production utilities](production-utilities.md) | `lib/ui-navigation-graph.mjs` |
| Adapter-based UI interaction regression scripts | [production utilities](production-utilities.md) | `lib/ui-interaction-regression.mjs` |
| Dependency-aware incremental asset builds | [production utilities](production-utilities.md) | `lib/asset-build-plan.mjs` |

| Native screen-space anchored controls | [production utilities](production-utilities.md) | `godot-lab/runtime/anchored_overlay.gd` |
| Native interruptible numeric transitions | [production utilities](production-utilities.md) | `godot-lab/runtime/visual_transition.gd` |
| Native pooled notification labels | [production utilities](production-utilities.md) | `godot-lab/runtime/notification_view.gd` |
| Native scripted InputEvent replay | [production utilities](production-utilities.md) | `godot-lab/runtime/input_replay.gd` |
| Native projected decal lifetime and priority pool | [production utilities](production-utilities.md) | `godot-lab/runtime/projected_decal_pool.gd` |
| Native bounded fading trail mesh | [production utilities](production-utilities.md) | `godot-lab/runtime/visual_trail.gd` |

| Stylized shader flash, dissolve and rim highlight | [production utilities](production-utilities.md) | `godot-lab/runtime/material_feedback.gd` |
| Inverted-hull silhouette material | [production utilities](production-utilities.md) | `godot-lab/runtime/outline_material.gd` |
| Pooled floating 3D feedback labels | [production utilities](production-utilities.md) | `godot-lab/runtime/floating_feedback.gd` |
| Segmented current/preview status indicator | [production utilities](production-utilities.md) | `godot-lab/runtime/status_indicator.gd` |

| Procedural visual weapon arcs | [production utilities](production-utilities.md) | `lib/weapon-motion.mjs` |
| Resolved-endpoint projectile animation | [production utilities](production-utilities.md) | `lib/projectile-presentation.mjs` |
| Parallel visual action cue planning | [production utilities](production-utilities.md) | `lib/action-cue-plan.mjs` |
| Hysteretic visual quality policy | [production utilities](production-utilities.md) | `lib/visual-quality-policy.mjs` |
| Priority floating label packing | [production utilities](production-utilities.md) | `lib/floating-label-layout.mjs` |
| Tangent-plane targeting ring geometry | [production utilities](production-utilities.md) | `lib/selection-ring.mjs` |
| Native parallel action cue player | [production utilities](production-utilities.md) | `godot-lab/runtime/action_cue_player.gd` |

| Lit albedo-preserving flash, rim and dissolve | [production utilities](production-utilities.md) | `godot-lab/runtime/textured_feedback.gd` |
| Native annular targeting indicator | [production utilities](production-utilities.md) | `godot-lab/runtime/selection_indicator.gd` |
| Nonoverlapping screen-space feedback controls | [production utilities](production-utilities.md) | `godot-lab/runtime/screen_feedback_layout.gd` |
| Authored character clip state controller | [production utilities](production-utilities.md) | `godot-lab/runtime/character_animation_controller.gd` |
| Spring-driven secondary visual motion | [production utilities](production-utilities.md) | `godot-lab/runtime/secondary_motion.gd` |
| Native adaptive decorative preset application | [production utilities](production-utilities.md) | `godot-lab/runtime/visual_quality_controller.gd` |
| Native weapon and projectile presentation paths | [production utilities](production-utilities.md) | `godot-lab/runtime/combat_motion.gd` |

## Adoption, validation and diagnostics

| Goal | Documentation | Main entry |
|---|---|---|
| Revisioned symbol metadata, dependency impact and bounded context | [development-index](development-index.md) | `lib/development-index.mjs`; `bin/development-index.mjs` |


Practical recipes: [agents](integration-agents.md), [navigation](integration-navigation.md), [threaded simulation](integration-runtime.md), [validation](integration-validation.md).

| Goal | Documentation | Main entry |
|---|---|---|
| Debug-only batched diagnostic overlay | [debug-overlay](debug-overlay.md) | `runtime/debug_overlay.gd` |
| Debug-only designer inspection boundary | [debug-inspector](debug-inspector.md) | `runtime/debug_inspector.gd` |
| Project-neutral scene regression | [scene-regression](scene-regression.md) | `bin/scene-regression.mjs`; `lib/scene-regression.mjs` |
| Standalone Godot adoption checks | [adoption-smoke](adoption-smoke.md) | `bin/adoption-smoke.mjs`; `godot-lab/check_ecology_adapter.gd` |
| Executable adoption profiles | [adoption-profiles](adoption-profiles.md) | `bin/adopt.mjs`; `lib/adoption-profiles.mjs` |
| Scoped context, logs, task plan | [efficient-development](efficient-development.md) | `bin/context.mjs`; `bin/workflow.mjs` |
| Local reservations and native exclusive timing | [leases-profiling](leases-profiling.md) | `lib/resource-leases.mjs`; `runtime/span_profiler.gd` |
| Parameter tuning and nested profiling | [tuning-profiling](tuning-profiling.md) | `lib/parameter-tuning.mjs`; `lib/span-profiler.mjs` |
| Algorithm crossover comparisons | [algorithm-comparison](algorithm-comparison.md) | `bin/compare-algorithms.mjs`; `examples/algorithm-comparison.mjs` |
| Repeatable benchmark runner | [benchmark-suite](benchmark-suite.md) | `bin/benchmark.mjs`; `lib/benchmark-suite.mjs` |
| Performance budgets | [regression](regression.md) | `bin/regression.mjs`; `bin/routing-gate.mjs` |
| Causal simulation diagnostics | [event-trace](event-trace.md) | `lib/event-trace.mjs` |
| Replay divergence and tool adoption locks | [replay-tool-lock](replay-tool-lock.md) | `lib/replay-diff.mjs`; `bin/tool-lock.mjs` |
| Cross-project runtime dependency and drift checks | [tool-bundle](tool-bundle.md) | `bin/tool-bundle.mjs`; `lib/tool-bundle.mjs` |

## Navigation and spatial queries

| Goal | Documentation | Main entry |
|---|---|---|
| Grid route, flow, corridors | [pathfinding](pathfinding.md) | `lib/pathfinding.mjs`; `runtime/grid_route.gd` |
| Native moving points and dependency jobs | [native-spatial-jobs](native-spatial-jobs.md) | `runtime/spatial_points.gd`; `lib/dependency-jobs.mjs` |
| Repeated routes, spatial query, timing | [optimization](optimization.md); [spatial](spatial.md) | `lib/route-service.mjs`; `lib/spatial.mjs`; `runtime/hotspot_probe.gd` |
| Layered routes, portals and incremental cost updates | [graph-routing](graph-routing.md); [native-graph](native-graph.md) | `lib/graph-route.mjs`; `runtime/graph_route.gd` |
| Native shared-goal routes | [goal-fields](goal-fields.md) | `runtime/goal_field.gd` |
| Shared native navigation | [shared-graph](shared-graph.md) | `runtime/graph_snapshot.gd`; `runtime/graph_route.gd` |
| Background routes | [background-jobs](background-jobs.md) | `runtime/route_worker.gd` |
| Physics-aware candidate traversal | [traversal-probe](traversal-probe.md) | `runtime/traversal_probe.gd` |

## Autonomous agents and decisions

| Goal | Documentation | Main entry |
|---|---|---|
| Bounded behavior trees | [behavior-tree](behavior-tree.md); [native-behavior-tree](native-behavior-tree.md) | `lib/behavior-tree.mjs`; `runtime/behavior_tree.gd` |
| Moving 3D objects and explicit behavior states | [spatial-behavior](spatial-behavior.md) | `lib/spatial-3d.mjs`; `lib/behavior-machine.mjs` |
| Group coordination and belief memory | [coordination](coordination.md); [native-advanced-sim](native-advanced-sim.md) | `lib/coordination.mjs`; `runtime/group_assignment.gd` |
| Tactical lookahead and opponent/chance models | [tactical-planning](tactical-planning.md) | `lib/adversarial.mjs`; `runtime/beam_planner.gd` |
| Native individual needs | [native-needs](native-needs.md) | `runtime/needs.gd` |
| Native individual reward learning | [native-individual-learning](native-individual-learning.md) | `runtime/individual_learning.gd` |
| Bilateral offers and explicit settlement receipts | [local-offers](local-offers.md) | `lib/local-offers.mjs` |
| Private contextual social reliability | [social-memory](social-memory.md) | `lib/social-memory.mjs`; `runtime/social_memory.gd` |
| Individual learning and exploration | [learning-memory](learning-memory.md) | `lib/individual-learning.mjs`; `lib/spatial-memory.mjs` |
| Private claim verification receipts | [claim-verification](claim-verification.md) | `lib/claim-verification.mjs` |
| Individual perception and communication | [local-perception](local-perception.md) | `lib/perception.mjs`; `runtime/local_sensor.gd` |
| Native agent persistence | [native-checkpoints](native-checkpoints.md) | `runtime/local_agent.gd` |
| Decentralized individual agents | [local-agents](local-agents.md); [native-local-agents](native-local-agents.md) | `lib/local-agent.mjs`; `runtime/local_agent.gd`; `runtime/fact_planner.gd` |
| Subjective evidence and risk-aware decisions | [uncertain-decision](uncertain-decision.md) | `lib/uncertain-decision.mjs` |
| AI utility and planning | [decision](decision.md); [native-physics-ai](native-physics-ai.md); [policy-comparison](policy-comparison.md) | `lib/decision.mjs`; `runtime/utility_ai.gd`; `lib/policy-compare.mjs` |

## Gameplay foundations

Practical recipe: [gameplay integration](integration-gameplay.md).

| Goal | Documentation | Main entry |
|---|---|---|
| Contextual guidance and ordered objectives | [objective-tracker](objective-tracker.md) | `lib/objective-tracker.mjs`; `runtime/objective_tracker.gd` |
| Progression prerequisites and bounded reward pools | [progression-rewards](progression-rewards.md) | `lib/progression.mjs`; `lib/reward-pool.mjs`; `runtime/progression.gd`; `runtime/reward_pool.gd` |
| Unique item equipment slot transactions | [equipment-slots](equipment-slots.md) | `lib/equipment-slots.mjs`; `runtime/equipment_slots.gd` |
| Inventory quantities and atomic recipes | [crafting](crafting.md) | `lib/crafting.mjs`; `runtime/recipe_book.gd` |
| Deterministic gameplay command regression | [gameplay-regression](gameplay-regression.md) | `lib/gameplay-regression.mjs` |
| Typed content registry and reference audit | [content-registry](content-registry.md) | `lib/content-registry.mjs`; `bin/content-check.mjs` |
| Native effects and ordered modifiers | [native-effect-set](native-effect-set.md) | `runtime/effect_set.gd` |
| Ordered gameplay modifiers and effect lifetimes | [effect-set](effect-set.md) | `lib/effect-set.mjs` |
| Native authoritative action transactions | [native-action-session](native-action-session.md) | `runtime/action_session.gd` |
| Authoritative action transactions and safe undo | [action-session](action-session.md) | `lib/action-session.mjs` |
| Native game save lifecycle | [native-save-lifecycle](native-save-lifecycle.md) | `runtime/save_manifest.gd`; `runtime/save_file.gd` |
| Game save manifest, migration and backup recovery | [save-lifecycle](save-lifecycle.md) | `lib/save-manifest.mjs`; `lib/save-file.mjs` |

## Simulation runtime and data

| Goal | Documentation | Main entry |
|---|---|---|
| Composed native simulation pipeline | [runtime-pipeline](runtime-pipeline.md) | `godot-lab/check_runtime_pipeline.gd` |
| Native worker crossover benchmark | [native-worker-benchmark](native-worker-benchmark.md) | `godot-lab/check_worker_benchmark.gd` |
| General background workers | [general-workers](general-workers.md) | `runtime/numeric_worker_pool.gd`; `lib/parallel-map.mjs` |
| Native ecology composition | [native-ecology-example](native-ecology-example.md) | `godot-lab/check_local_ecology.gd` |
| Standalone grouped population transitions | [population-process](population-process.md) | `lib/population-process.mjs` |
| Local resource access stress test | [local-exchange](local-exchange.md) | `examples/local-exchange.mjs` |
| Native delayed events and reservations | [native-event-leases](native-event-leases.md) | `runtime/event_agenda.gd`; `runtime/resource_leases.gd` |
| Parallel playtests | [parallel-simulation](parallel-simulation.md) | `lib/parallel-simulation.mjs` |
| Numeric deltas and presentation interpolation | [numeric-state](numeric-state.md) | `lib/numeric-patches.mjs`; `runtime/position_snapshots.gd` |
| Native packed entities and dirty tracking | [native-entities](native-entities.md) | `runtime/entity_table.gd`; `lib/change-journal.mjs` |
| Incremental state and packed entities | [state-entity](state-entity.md) | `lib/state-delta.mjs`; `lib/entity-table.mjs` |
| Versioned simulation checkpoints | [checkpoint](checkpoint.md) | `lib/checkpoint.mjs` |
| Deterministic playtests | [simulation](simulation.md) | `lib/simulation.mjs` |
| Native field crossover benchmark | [native-field-benchmark](native-field-benchmark.md) | `godot-lab/check_field_benchmark.gd` |
| Explicit field backend conversion | [field-checkpoint](field-checkpoint.md) | `runtime/field_checkpoint.gd` |
| Packed active-cell transport | [active-field](active-field.md) | `runtime/active_field.gd` |
| Native sparse environmental transport | [native-sparse-field](native-sparse-field.md) | `runtime/sparse_field.gd` |
| Large sparse environmental transport | [sparse-field](sparse-field.md) | `lib/sparse-field.mjs` |
| Native resource transactions | [native-resource-ledger](native-resource-ledger.md) | `runtime/resource_ledger.gd` |
| Resource exchange, needs, weighted budgets | [resources-budgets](resources-budgets.md) | `lib/resource-ledger.mjs`; `lib/needs.mjs`; `lib/work-budget.mjs` |
| Optional simulation detail | [simulation-detail](simulation-detail.md) | `lib/simulation-detail.mjs`; `runtime/simulation_detail.gd` |
| Native population scheduling | [native-agent-clock](native-agent-clock.md) | `runtime/agent_clock.gd`; `examples/scale-scheduler.mjs` |
| Agent cadence, local events, environmental fields | [emergent-systems](emergent-systems.md) | `lib/agent-clock.mjs`; `lib/local-signals.mjs`; `lib/scalar-field.mjs`; `runtime/scalar_field.gd` |

## Physics and materials

| Goal | Documentation | Main entry |
|---|---|---|
| Persistent collision candidates | [persistent-broadphase](persistent-broadphase.md) | `lib/persistent-broadphase.mjs` |
| Structural supports, constraints, broadphase | [advanced-physics](advanced-physics.md); [native-advanced-sim](native-advanced-sim.md) | `lib/structure.mjs`; `lib/particle-constraints.mjs`; `lib/broadphase.mjs`; `runtime/support_cascade.gd` |
| Material mobility and fatigue | [material-fatigue](material-fatigue.md) | `lib/granular-lattice.mjs`; `lib/fatigue.mjs` |
| Local steering and discrete granular transport | [local-motion-material](local-motion-material.md) | `lib/local-steering.mjs`; `lib/granular-lattice.mjs`; `runtime/local_steering.gd` |
| Granular/crowd contact proxies | [local-contacts](local-contacts.md) | `lib/local-contacts.mjs`; `examples/emergent-workload.mjs` |
| Delayed commands and frictional impulses | [event-agenda-contact](event-agenda-contact.md) | `lib/event-agenda.mjs`; `lib/contact-impulse.mjs` |
| Physical predictions and collision | [physics](physics.md); [native-physics-ai](native-physics-ai.md) | `lib/physics.mjs`; `runtime/physics_queries.gd` |

## Procedural content generation

[Generation workflow and algorithm selection](procedural-generation.md).

| Goal | Documentation | Main entry |
|---|---|---|
| Network resilience and critical links | [regional-development](regional-development.md) | `lib/network-audit.mjs` |
| Demand-driven upgrade evaluation | [regional-development](regional-development.md) | `lib/network-upgrades.mjs` |
| Road hierarchy with hysteresis | [regional-development](regional-development.md) | `lib/network-hierarchy.mjs` |
| Weighted regional territories | [regional-development](regional-development.md) | `lib/territory-field.mjs` |
| Street-front parcel subdivision | [regional-development](regional-development.md) | `lib/frontage-parcels.mjs` |
| Setback-aware building footprints | [regional-development](regional-development.md) | `lib/parcel-footprint.mjs` |
| Bounded route corner rounding | [regional-development](regional-development.md) | `lib/route-rounding.mjs` |
| Flat junction patches | [regional-development](regional-development.md) | `lib/junction-patch.mjs` |
| Conserved regional commodity trade | [regional-development](regional-development.md) | `lib/regional-trade.mjs` |
| Native route surfaces and collision | [regional-development](regional-development.md) | `godot-lab/runtime/route_surface.gd` |
| Sparse geometric network candidates | [world-networks](world-networks.md) | `lib/spatial-candidates.mjs` |
| Reuse-priced corridor growth | [world-networks](world-networks.md) | `lib/corridor-growth.mjs` |
| Capacity and congestion demand assignment | [world-networks](world-networks.md) | `lib/network-demand.mjs` |
| Road-aware connected settlement growth | [world-networks](world-networks.md) | `lib/settlement-growth.mjs` |
| River reaches and confluences | [world-networks](world-networks.md) | `lib/stream-network.mjs` |
| Bridge/tunnel crossing candidates | [world-networks](world-networks.md) | `lib/crossing-candidates.mjs` |
| Elevated route ribbon meshes | [world-networks](world-networks.md) | `lib/route-ribbon.mjs` |
| Terrain-aware infrastructure routing | [infrastructure-network](infrastructure-network.md) | `lib/terrain-network.mjs` |
| Budgeted backbone and shortcut selection | [infrastructure-network](infrastructure-network.md) | `lib/network-backbone.mjs` |
| Network centerlines, junctions and crossing audits | [infrastructure-network](infrastructure-network.md) | `lib/network-segments.mjs` |
| Exact cell-center clearance | [spatial-authoring](spatial-authoring.md) | `lib/distance-field.mjs` |
| Raster outlines and holes | [spatial-authoring](spatial-authoring.md) | `lib/cell-boundaries.mjs` |
| Categorical connected regions and shared borders | [spatial-authoring](spatial-authoring.md) | `lib/grid-regions.mjs` |
| Composed semantic ecology authoring fixture | [semantic-ecology-example](semantic-ecology-example.md) | `examples/semantic-ecology.mjs` |
| Procedural objective dependency networks | [objective-network](objective-network.md) | `lib/objective-network.mjs` |
| Constrained semantic relationship networks | [semantic-network](semantic-network.md) | `lib/semantic-network.mjs` |
| Typed 3D modular attachment assembly | [modular-attachments](modular-attachments.md) | `lib/modular-attachments.mjs`; `runtime/modular_realization.gd` |
| Typed parametric asset and data recipes | [parametric-content](parametric-content.md) | `lib/parametric-content.mjs`; `examples/parametric-mesh.mjs` |
| Exact numeric budget allocation | [budget-allocation](budget-allocation.md) | `lib/budget-allocation.mjs` |
| Exemplar pattern synthesis and organic layouts | [pattern-organic](pattern-organic.md) | `lib/pattern-synthesis.mjs`; `lib/organic-layout.mjs` |
| Offline generated content comparison gallery | [content-gallery](content-gallery.md) | `lib/content-gallery.mjs`; `bin/procedural-gallery.mjs` |
| Versioned multi-stage generation and integrated example | [generation-pipeline](generation-pipeline.md) | `lib/generation-pipeline.mjs`; `bin/procedural-example.mjs` |
| Occupancy partition and native physical layout | [occupancy-geometry](occupancy-geometry.md) | `lib/occupancy-regions.mjs`; `runtime/occupancy_geometry.gd` |
| Exact compatible supply-demand capacity matching | [capacity-matching](capacity-matching.md) | `lib/capacity-matching.mjs` |
| Habitat suitability and shared-capacity allocation | [habitat-allocation](habitat-allocation.md) | `lib/habitat-allocation.mjs`; `lib/weighted-tree.mjs` |
| Outlet-based depression filling and flat-safe escape forest | [depression-fill](depression-fill.md) | `lib/depression-fill.mjs` |
| Fast seamless geological noise | [geological-generation](geological-generation.md) | `lib/geology-noise.mjs` |
| Seeded tectonic plates and boundary stresses | [geological-generation](geological-generation.md) | `lib/tectonic-plates.mjs` |
| Geological elevation and strain evolution | [geological-generation](geological-generation.md) | `lib/geological-evolution.mjs` |
| Explicit crust parcel remapping | [geological-generation](geological-generation.md) | `lib/crust-transport.mjs` |
| Geological epoch selection and metrics | [geological-generation](geological-generation.md) | `lib/geological-epochs.mjs` |
| Stratigraphic column events | [geological-generation](geological-generation.md) | `lib/stratigraphic-column.mjs` |
| Folds, fault offsets and intrusions | [geological-generation](geological-generation.md) | `lib/structural-geology.mjs` |
| Seeded branching fractures | [geological-generation](geological-generation.md) | `lib/fracture-growth.mjs` |
| Lithology classification | [geological-generation](geological-generation.md) | `lib/lithology-rules.mjs` |
| Conditional mineral formation | [geological-generation](geological-generation.md) | `lib/mineral-formation.mjs` |
| Mineral vein allocation | [geological-generation](geological-generation.md) | `lib/mineral-veins.mjs` |
| Conserved placer transport | [geological-generation](geological-generation.md) | `lib/placer-transport.mjs` |
| Soluble rock dissolution | [geological-generation](geological-generation.md) | `lib/karst-dissolution.mjs` |
| geological-solids | [geological-generation](geological-generation.md) | `lib/geological-solids.mjs` |
| geological-voxels | [geological-generation](geological-generation.md) | `lib/geological-voxels.mjs` |
| resource-prospecting | [geological-generation](geological-generation.md) | `lib/resource-prospecting.mjs` |
| resource-depletion | [geological-generation](geological-generation.md) | `lib/resource-depletion.mjs` |
| Finite terrain drainage and watershed accumulation | [drainage](drainage.md) | `lib/drainage.mjs` |
| World fields and constrained object placement | [procedural-fields](procedural-fields.md) | `lib/procedural-fields.mjs`; `lib/content-placement.mjs` |
| Conservative thermal erosion | [thermal-erosion](thermal-erosion.md) | `lib/thermal-erosion.mjs` |
| Directed flow accumulation | [flow-accumulation](flow-accumulation.md) | `lib/flow-accumulation.mjs`; `runtime/flow_accumulation.gd` |
| Explicit floor openings and landing audits | [floor-openings](floor-openings.md) | `lib/floor-openings.mjs` |
| Stair geometry and sampled headroom audits | [stair-geometry](stair-geometry.md) | `runtime/stair_geometry.gd`; `runtime/connector_clearance.gd` |
| Straight inclined connector geometry | [ramp-geometry](ramp-geometry.md) | `runtime/ramp_geometry.gd` |
| Layered layouts and aligned connector reservations | [layered-layout](layered-layout.md) | `lib/layered-layout.mjs` |
| Room realization and stateful solvability audits | [room-realization](room-realization.md) | `lib/room-realization.mjs`; `lib/state-reachability.mjs` |
| Hierarchical content grammar and curated portfolios | [content-grammar](content-grammar.md) | `lib/content-grammar.mjs`; `lib/content-portfolio.mjs` |
| Rotated modular socket tile generation | [socket-tiles](socket-tiles.md) | `lib/socket-tiles.mjs` |
| Seed streams and finite-domain constraints | [constraint-content](constraint-content.md) | `lib/generation-seeds.mjs`; `lib/constraint-content.mjs` |

## Graphics, assets and presentation

| Goal | Documentation | Main entry |
|---|---|---|
| Generation-safe asset group handoff | [asset-handoff](asset-handoff.md) | `runtime/asset_handoff.gd` |
| Native runtime asset request coordination | [asset-requests](asset-requests.md) | `runtime/asset_requests.gd` |
| Asset generation cache | [incremental-assets](incremental-assets.md) | `bin/asset-cache.mjs` |
| Geometry, assemblies, branches | [geometry](geometry.md); [assemblies](assemblies.md); [branching](branching.md) | `bin/geometry.mjs`; `bin/assembly.mjs`; `bin/branching.mjs` |
| Mesh reduction | [simplification](simplification.md) | `bin/simplify.mjs` |
| Seeded connected scenario topology and spacing | [scenario-topology](scenario-topology.md) | `lib/scenario-topology.mjs`; `runtime/scenario_topology.gd` |
| World chunk streaming and generation seeds | [chunk-stream](chunk-stream.md) | `lib/chunk-stream.mjs` |
| Terrain and architecture | [terrain](terrain.md); [districts](districts.md) | `bin/terrain.mjs`; `bin/district.mjs` |
| Coordinated procedural material families and wear | [material-family](material-family.md) | `lib/material-family.mjs` |
| Material maps | [materials](materials.md) | `bin/textures.mjs` |
| Rendering and instancing | [performance-lab](performance-lab.md); [instancing](instancing.md) | `godot-lab/scene_probe.gd`; `runtime/static_instances.gd` |
| LOD and IK | [runtime](runtime.md) | `runtime/assembly_lod.gd`; `runtime/motion_math.gd` |
| Animation and feet | [animation](animation.md); [gait](gait.md) | `bin/animation.mjs`; `runtime/gait_planner.gd` |
| Visual effects | [effects](effects.md) | `runtime/effect_pool.gd`; `runtime/spring_motion.gd` |
| Audio crossfades and layered ducking | [audio-mix](audio-mix.md) | `runtime/audio_mix.gd` |
| Bounded audio voice admission and priorities | [audio-voices](audio-voices.md) | `runtime/audio_voices.gd` |
| Sound effects and ambience | [audio](audio.md); [ambient](ambient.md) | `bin/audio.mjs`; `bin/ambient.mjs` |
| Native input routing and scene presentation | [integration-presentation](integration-presentation.md) | `runtime/input_router.gd`; `godot-lab/check_player_presentation.gd` |
| Gesture arbitration and modal input ownership | [input-ownership](input-ownership.md) | `lib/input-ownership.mjs`; `runtime/input_ownership.gd`; `runtime/gesture_tracker.gd` |
| Native orbit camera and framing | [orbit-camera](orbit-camera.md) | `runtime/orbit_camera.gd` |
| Action presentation playback | [presentation-queue](presentation-queue.md) | `lib/presentation-queue.mjs`; `runtime/presentation_queue.gd` |
| Responsive UI | [ui-audit](ui-audit.md) | `runtime/ui_audit.gd`; `runtime/safe_layout.gd` |
| Verified asset bundles | [asset-packs](asset-packs.md) | `bin/pack.mjs` |

Continue development from the [current checkpoint](development-checkpoint.md) after verifying head and CI.

## Development assurance and final integration

| Tool | Guide | Entry point |
|---|---|---|
| Observation-driven playtesting and reproducible failures | [feature completion](feature-completion.md) | `lib/gameplay-campaign.mjs` |
| Bounded failure reduction | [feature completion](feature-completion.md) | `lib/failure-reduction.mjs` |
| Hardware-specific calibration with holdout | [feature completion](feature-completion.md) | `lib/hardware-calibration.mjs` |
| Sparse checkpointable multi-rate coordination | [feature completion](feature-completion.md) | `lib/multirate-systems.mjs` |
| Declared state ownership audit | [feature completion](feature-completion.md) | `lib/system-ownership-audit.mjs` |
| Unified adoption recommendations | [feature completion](feature-completion.md) | `lib/toolkit-adoption-advisor.mjs`, `bin/adoption-advisor.mjs` |
| Developer-only sparse action timeline and branch replay | [feature completion](feature-completion.md) | `lib/action-timeline.mjs`, `bin/playtest-campaign.mjs` |
