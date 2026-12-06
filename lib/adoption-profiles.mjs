import {planToolBundle} from "./tool-bundle.mjs";
import {createToolLock} from "./tool-lock.mjs";
const profiles=[
  {
    "id": "workshop-authoring",
    "description": "Optional native authoring controls and portable authoritative editor/asset validation helpers.",
    "roots": [
      "godot-lab/runtime/virtual_list_view.gd",
      "godot-lab/runtime/slot_drop_control.gd",
      "godot-lab/runtime/property_inspector_view.gd",
      "godot-lab/runtime/graph_editor_view.gd",
      "godot-lab/runtime/heightfield_brush_view.gd",
      "godot-lab/runtime/heightfield_rebuild_controller.gd",
      "godot-lab/runtime/heightfield_authority.gd",
      "godot-lab/runtime/save_file.gd"
    ],
    "reference": [
      "lib/editor-history.mjs",
      "lib/inspector-fields.mjs",
      "lib/drag-drop-transaction.mjs",
      "lib/graph-edit-transactions.mjs",
      "lib/editor-graph-layout.mjs",
      "lib/terrain-brush.mjs",
      "lib/terrain-edit-chunks.mjs",
      "lib/terrain-patch-history.mjs",
      "lib/chunk-rebuild-queue.mjs",
      "lib/heightfield-mesh-worker.mjs",
      "lib/heightfield-lod.mjs",
      "lib/adaptive-work-budget.mjs",
      "lib/procedural-terrain.mjs",
      "lib/terrain-lod-policy.mjs",
      "lib/terrain-navigation-tile.mjs",
      "lib/terrain-tile-route.mjs",
      "lib/terrain-deformation.mjs",
      "lib/geology-noise.mjs",
      "lib/chunk-stream.mjs",
      "lib/parallel-map.mjs",
      "lib/asset-release-gate.mjs",
      "lib/uv-overlap-audit.mjs",
      "lib/asset-topology-audit.mjs",
      "lib/mesh-deformation-audit.mjs",
      "lib/campaign-solvability.mjs",
      "lib/render-suite-audit.mjs"
    ],
    "checks": [
      "Treat native controls as proposals; validate and commit actual edits in consumer authority",
      "Do not release assets with missing or incompatible required evidence; test native gestures and rendered outputs"
    ]
  },
  {
    "id": "societal-development",
    "description": "Portable lifecycle, material logistics and private economic decisions; native ledger and event scheduling support (not native parity).",
    "roots": [
      "godot-lab/runtime/resource_ledger.gd",
      "godot-lab/runtime/resource_leases.gd",
      "godot-lab/runtime/event_agenda.gd"
    ],
    "reference": [
      "lib/asset-deterioration.mjs",
      "lib/maintenance-work.mjs",
      "lib/maintenance-priority.mjs",
      "lib/salvage-materials.mjs",
      "lib/construction-projects.mjs",
      "lib/stock-replenishment.mjs",
      "lib/material-bills.mjs",
      "lib/supply-dispatch.mjs",
      "lib/freight-transit.mjs",
      "lib/freight-network.mjs",
      "lib/infrastructure-condition.mjs",
      "lib/workforce-allocation.mjs",
      "lib/skill-cohorts.mjs",
      "lib/service-dependencies.mjs",
      "lib/essential-consumption.mjs",
      "lib/settlement-demography.mjs",
      "lib/settlement-migration.mjs",
      "lib/maintenance-forecast.mjs",
      "lib/asset-inspection.mjs",
      "lib/embodied-materials.mjs",
      "lib/asset-replacement.mjs",
      "lib/household-demand.mjs",
      "lib/enterprise-planning.mjs",
      "lib/local-price-adjustment.mjs",
      "lib/labor-market.mjs",
      "lib/treasury-transfers.mjs",
      "lib/shared-service-flow.mjs",
      "lib/fleet-dispatch.mjs",
      "lib/settlement-founding.mjs",
      "lib/knowledge-diffusion.mjs",
      "lib/capital-project-selection.mjs",
      "lib/stock-aging.mjs",
      "lib/settlement-continuity.mjs",
      "lib/research-progress.mjs",
      "lib/experimental-discovery.mjs",
      "lib/technology-adoption.mjs",
      "lib/enterprise-lifecycle.mjs",
      "lib/enterprise-formation.mjs",
      "lib/household-transitions.mjs",
      "lib/credit-contracts.mjs",
      "lib/financial-position.mjs",
      "lib/local-message-network.mjs",
      "lib/message-inbox.mjs",
      "lib/local-belief-updates.mjs",
      "lib/tradition-affiliation.mjs",
      "lib/community-practices.mjs",
      "lib/tradition-branches.mjs",
      "lib/life-course.mjs",
      "lib/estate-distribution.mjs",
      "lib/ownership-exchange.mjs",
      "lib/scheduled-obligations.mjs",
      "lib/debt-resolution.mjs",
      "lib/institution-budgets.mjs",
      "lib/role-succession.mjs",
      "lib/recurring-calendar.mjs",
      "lib/plural-affiliations.mjs",
      "lib/knowledge-retention.mjs",
      "lib/design-combinations.mjs",
      "lib/patronage-funding.mjs",
      "lib/pilgrimage-planning.mjs",
      "lib/procedural-traditions.mjs",
      "lib/relationship-history.mjs",
      "lib/land-tenure.mjs",
      "lib/parcel-development.mjs",
      "lib/institution-charters.mjs",
      "lib/agreement-compliance.mjs",
      "lib/credit-clearing.mjs",
      "lib/historical-records.mjs",
      "lib/archive-preservation.mjs",
      "lib/cultural-divergence.mjs",
      "lib/renewable-harvest.mjs",
      "lib/local-opportunity-memory.mjs",
      "lib/local-market-clearing.mjs",
      "lib/production-jobs.mjs",
      "lib/business-liquidation.mjs",
      "lib/tax-assessment.mjs",
      "lib/housing-allocation.mjs",
      "lib/collective-decisions.mjs",
      "lib/production-input-forecast.mjs",
      "lib/historical-aggregates.mjs",
      "lib/dividend-distribution.mjs",
      "lib/cashflow-history.mjs",
      "lib/delivery-contracts.mjs",
      "lib/machine-capacity.mjs",
      "lib/capital-expansion.mjs",
      "lib/warehouse-capacity.mjs",
      "lib/industrial-work-planning.mjs",
      "lib/inventory-reconciliation.mjs",
      "lib/delivery-risk.mjs",
      "lib/event-wake-planning.mjs",
      "lib/storage-commitments.mjs",
      "lib/production-interruptions.mjs",
      "lib/project-commissioning.mjs",
      "lib/industrial-throughput.mjs",
      "lib/industrial-counterfactual.mjs",
      "lib/fuel-conversion.mjs",
      "lib/energy-storage.mjs",
      "lib/purchase-negotiation.mjs",
      "lib/carrier-settlement.mjs",
      "lib/household-time-budget.mjs",
      "lib/actor-agenda.mjs",
      "lib/fleet-throughput.mjs",
      "lib/household-wealth.mjs",
      "lib/service-work-gating.mjs",
      "lib/utility-network.mjs",
      "lib/utility-outages.mjs",
      "lib/investment-scenarios.mjs",
      "lib/occupational-choice.mjs",
      "lib/apprenticeship-contracts.mjs",
      "lib/local-observation-index.mjs",
      "lib/revisioned-entities.mjs",
      "lib/public-project-finance.mjs",
      "lib/utility-billing.mjs",
      "lib/enterprise-performance.mjs",
      "lib/labor-mobility.mjs",
      "lib/production-tick.mjs",
      "lib/regional-trade.mjs"
    ],
    "checks": [
      "Keep local observations and intentions separate from authoritative stock, cash and work receipts",
      "Verify conservation across production, freight, maintenance, salvage and population transfers; native roots are supporting services only"
    ]
  },
  {
    "id": "procedural-generation",
    "description": "Portable constrained, hierarchical, spatial and parametric generation; native topology and occupancy geometry.",
    "roots": [
      "godot-lab/runtime/scenario_topology.gd",
      "godot-lab/runtime/occupancy_geometry.gd",
      "godot-lab/runtime/ramp_geometry.gd",
      "godot-lab/runtime/stair_geometry.gd",
      "godot-lab/runtime/connector_clearance.gd",
      "godot-lab/runtime/modular_realization.gd",
      "godot-lab/runtime/flow_accumulation.gd",
      "godot-lab/runtime/route_surface.gd",
      "godot-lab/runtime/voxel_realization.gd"
    ],
    "reference": [
      "lib/generation-seeds.mjs",
      "lib/constraint-content.mjs",
      "lib/socket-tiles.mjs",
      "lib/content-grammar.mjs",
      "lib/content-portfolio.mjs",
      "lib/room-realization.mjs",
      "lib/layered-layout.mjs",
      "lib/state-reachability.mjs",
      "lib/procedural-fields.mjs",
      "lib/content-placement.mjs",
      "lib/occupancy-regions.mjs",
      "lib/generation-pipeline.mjs",
      "lib/pattern-synthesis.mjs",
      "lib/organic-layout.mjs",
      "lib/budget-allocation.mjs",
      "lib/parametric-content.mjs",
      "lib/modular-attachments.mjs",
      "lib/semantic-network.mjs",
      "lib/objective-network.mjs",
      "lib/habitat-allocation.mjs",
      "lib/weighted-tree.mjs",
      "lib/floor-openings.mjs",
      "lib/material-family.mjs",
      "lib/content-gallery.mjs",
      "lib/capacity-matching.mjs",
      "lib/drainage.mjs",
      "lib/depression-fill.mjs",
      "lib/flow-accumulation.mjs",
      "lib/thermal-erosion.mjs",
      "lib/distance-field.mjs",
      "lib/cell-boundaries.mjs",
      "lib/grid-regions.mjs",
      "lib/terrain-network.mjs",
      "lib/network-backbone.mjs",
      "lib/network-segments.mjs",
      "lib/spatial-candidates.mjs",
      "lib/corridor-growth.mjs",
      "lib/network-demand.mjs",
      "lib/settlement-growth.mjs",
      "lib/stream-network.mjs",
      "lib/crossing-candidates.mjs",
      "lib/route-ribbon.mjs",
      "lib/network-audit.mjs",
      "lib/network-upgrades.mjs",
      "lib/network-hierarchy.mjs",
      "lib/territory-field.mjs",
      "lib/frontage-parcels.mjs",
      "lib/parcel-footprint.mjs",
      "lib/route-rounding.mjs",
      "lib/junction-patch.mjs",
      "lib/regional-trade.mjs",
      "lib/geology-noise.mjs",
      "lib/tectonic-plates.mjs",
      "lib/geological-evolution.mjs",
      "lib/crust-transport.mjs",
      "lib/geological-epochs.mjs",
      "lib/stratigraphic-column.mjs",
      "lib/structural-geology.mjs",
      "lib/fracture-growth.mjs",
      "lib/lithology-rules.mjs",
      "lib/mineral-formation.mjs",
      "lib/mineral-veins.mjs",
      "lib/placer-transport.mjs",
      "lib/karst-dissolution.mjs",
      "lib/geological-solids.mjs",
      "lib/geological-voxels.mjs",
      "lib/resource-prospecting.mjs",
      "lib/resource-depletion.mjs"
    ],
    "checks": [
      "Distinguish feasible generation, search budget exhaustion and consumer gameplay validity",
      "Retain explicit seed/version/provenance and independently validate physical geometry"
    ]
  },
  {
    "id": "content-progression",
    "description": "Ledger-backed recipes, unique-item loadouts, prerequisites, rewards, objectives and scenario topology.",
    "roots": [
      "godot-lab/runtime/action_session.gd",
      "godot-lab/runtime/recipe_book.gd",
      "godot-lab/runtime/equipment_slots.gd",
      "godot-lab/runtime/progression.gd",
      "godot-lab/runtime/reward_pool.gd",
      "godot-lab/runtime/objective_tracker.gd",
      "godot-lab/runtime/scenario_topology.gd"
    ],
    "reference": [
      "lib/crafting.mjs",
      "lib/equipment-slots.mjs",
      "lib/progression.mjs",
      "lib/reward-pool.mjs",
      "lib/objective-tracker.mjs",
      "lib/scenario-topology.mjs"
    ],
    "checks": [
      "Consumer validates ownership, costs and reward grants in authoritative transactions",
      "Validate generated topology against realized geometry and game rules"
    ]
  },
  {
    "id": "runtime-services",
    "description": "Native background asset coordination, audio voice arbitration and explicit debug inspection.",
    "roots": [
      "godot-lab/runtime/asset_requests.gd",
      "godot-lab/runtime/asset_handoff.gd",
      "godot-lab/runtime/audio_voices.gd",
      "godot-lab/runtime/audio_mix.gd",
      "godot-lab/runtime/debug_inspector.gd",
      "godot-lab/runtime/debug_overlay.gd",
      "godot-lab/runtime/effect_pool.gd",
      "godot-lab/runtime/projected_decal_pool.gd",
      "godot-lab/runtime/visual_trail.gd",
      "godot-lab/runtime/material_feedback.gd",
      "godot-lab/runtime/outline_material.gd",
      "godot-lab/runtime/floating_feedback.gd",
      "godot-lab/runtime/textured_feedback.gd",
      "godot-lab/runtime/visual_quality_controller.gd"
    ],
    "reference": [
      "lib/audio-event-variants.mjs",
      "lib/spatial-audio-mix.mjs",
      "lib/effect-admission.mjs",
      "lib/particle-emission.mjs",
      "lib/surface-decal.mjs"
    ],
    "checks": [
      "Measure loading stalls and actual retained memory on target devices",
      "Keep playback presentation-only and debug providers opt-in and read-only"
    ]
  },
  {
    "id": "player-presentation",
    "description": "Modal ownership, normalized gestures, bounded camera and visual playback.",
    "roots": [
      "godot-lab/runtime/input_router.gd",
      "godot-lab/runtime/orbit_camera.gd",
      "godot-lab/runtime/presentation_queue.gd",
      "godot-lab/runtime/safe_layout.gd",
      "godot-lab/runtime/anchored_overlay.gd",
      "godot-lab/runtime/visual_transition.gd",
      "godot-lab/runtime/notification_view.gd",
      "godot-lab/runtime/input_replay.gd",
      "godot-lab/runtime/status_indicator.gd",
      "godot-lab/runtime/action_cue_player.gd",
      "godot-lab/runtime/selection_indicator.gd",
      "godot-lab/runtime/screen_feedback_layout.gd",
      "godot-lab/runtime/character_animation_controller.gd",
      "godot-lab/runtime/secondary_motion.gd",
      "godot-lab/runtime/combat_motion.gd"
    ],
    "reference": [
      "lib/input-ownership.mjs",
      "lib/presentation-queue.mjs",
      "lib/command-search.mjs",
      "lib/input-binding-audit.mjs",
      "lib/animation-layers.mjs",
      "lib/animation-markers.mjs",
      "lib/camera-shot-track.mjs",
      "lib/anchored-overlay-layout.mjs",
      "lib/notification-center.mjs",
      "lib/animation-additive.mjs",
      "lib/action-feedback.mjs",
      "lib/visual-transition.mjs",
      "lib/ui-navigation-graph.mjs",
      "lib/ui-interaction-regression.mjs",
      "lib/weapon-motion.mjs",
      "lib/projectile-presentation.mjs",
      "lib/action-cue-plan.mjs",
      "lib/floating-label-layout.mjs",
      "lib/selection-ring.mjs"
    ],
    "checks": [
      "Prevent pointer release leaking across modal boundaries",
      "Never advance authoritative game rules through camera or animation"
    ]
  },
  {
    "id": "gameplay-foundations",
    "description": "Versioned saves, validated action transactions and generic effect scopes.",
    "roots": [
      "godot-lab/runtime/save_manifest.gd",
      "godot-lab/runtime/save_file.gd",
      "godot-lab/runtime/action_session.gd",
      "godot-lab/runtime/effect_set.gd"
    ],
    "reference": [
      "lib/save-manifest.mjs",
      "lib/save-file.mjs",
      "lib/action-session.mjs",
      "lib/effect-set.mjs",
      "lib/content-registry.mjs",
      "lib/gameplay-regression.mjs",
      "lib/content-layers.mjs",
      "lib/content-impact.mjs",
      "lib/content-snapshot-diff.mjs",
      "lib/pairwise-test-plan.mjs"
    ],
    "checks": [
      "Consumer owns rule legality and hidden-information disclosures",
      "Validate restore before publication and preserve incompatible saves"
    ]
  },
  {
    "id": "tactical-navigation",
    "description": "Layered directed routes, shared graph snapshots and background route planning.",
    "roots": [
      "godot-lab/runtime/graph_snapshot.gd",
      "godot-lab/runtime/graph_route.gd",
      "godot-lab/runtime/route_worker.gd",
      "godot-lab/runtime/traversal_probe.gd",
      "godot-lab/runtime/goal_field.gd"
    ],
    "reference": [
      "lib/graph-route.mjs",
      "lib/pathfinding.mjs"
    ],
    "checks": [
      "Compare route costs and legality against existing rules",
      "Verify explicit floor links and stale-turn rejection"
    ]
  },
  {
    "id": "physical-world",
    "description": "Native structural cascade, real physics queries and moving point neighbors.",
    "roots": [
      "godot-lab/runtime/support_cascade.gd",
      "godot-lab/runtime/physics_queries.gd",
      "godot-lab/runtime/spatial_points.gd",
      "godot-lab/runtime/span_profiler.gd",
      "godot-lab/runtime/voxel_window_worker.gd",
      "godot-lab/runtime/voxel_window_stage.gd",
      "godot-lab/runtime/numeric_worker_pool.gd"
    ],
    "reference": [
      "lib/structure.mjs",
      "lib/persistent-broadphase.mjs",
      "lib/fatigue.mjs"
    ],
    "checks": [
      "Keep damage and collision authority in the game",
      "Verify collapse parity and navigation revision changes"
    ]
  },
  {
    "id": "independent-agents",
    "description": "Private local knowledge, bounded decisions, individual learning and needs.",
    "roots": [
      "godot-lab/runtime/local_agent.gd",
      "godot-lab/runtime/agent_clock.gd",
      "godot-lab/runtime/local_sensor.gd",
      "godot-lab/runtime/individual_learning.gd",
      "godot-lab/runtime/social_memory.gd",
      "godot-lab/runtime/needs.gd",
      "godot-lab/runtime/behavior_tree.gd"
    ],
    "reference": [
      "lib/local-agent.mjs",
      "lib/individual-learning.mjs",
      "lib/social-memory.mjs",
      "lib/claim-verification.mjs",
      "lib/local-offers.mjs",
      "lib/behavior-tree.mjs"
    ],
    "checks": [
      "No global knowledge or automatic action success",
      "Test observation, receipt and checkpoint parity"
    ]
  },
  {
    "id": "local-ecology",
    "description": "Sparse environmental transport, local resource access and independent agents.",
    "roots": [
      "godot-lab/runtime/local_agent.gd",
      "godot-lab/runtime/agent_clock.gd",
      "godot-lab/runtime/needs.gd",
      "godot-lab/runtime/individual_learning.gd",
      "godot-lab/runtime/sparse_field.gd",
      "godot-lab/runtime/resource_ledger.gd",
      "godot-lab/runtime/resource_leases.gd",
      "godot-lab/runtime/event_agenda.gd"
    ],
    "reference": [
      "lib/sparse-field.mjs",
      "lib/resource-ledger.mjs",
      "lib/population-process.mjs",
      "lib/resource-leases.mjs",
      "lib/hydraulic-terrain.mjs",
      "lib/terrain-support.mjs",
      "lib/voxel-region.mjs",
      "lib/regional-terrain-sampler.mjs",
      "lib/terrain-infrastructure-impact.mjs",
      "lib/region-records.mjs",
      "lib/region-save.mjs",
      "lib/environment-feature-worker.mjs",
      "lib/ecosystem-climate.mjs",
      "lib/ecosystem-soil.mjs",
      "lib/plant-competition.mjs",
      "lib/ecosystem-decomposition.mjs",
      "lib/ecosystem-dispersal.mjs",
      "lib/ecosystem-disease.mjs",
      "lib/ecosystem-life-cycle.mjs",
      "lib/ecosystem-disturbance.mjs",
      "lib/ecosystem-pollination.mjs",
      "lib/ecosystem-feeding.mjs",
      "lib/trophic-transfer.mjs",
      "lib/drainage.mjs",
      "lib/tectonic-plates.mjs",
      "lib/geological-evolution.mjs",
      "lib/parallel-map.mjs",
      "lib/ecosystem-diet.mjs",
      "lib/ecosystem-canopy.mjs",
      "lib/ecosystem-soil-profile.mjs",
      "lib/ecosystem-metabolism.mjs",
      "lib/ecosystem-reproduction.mjs",
      "lib/ecosystem-disturbance-spread.mjs",
      "lib/ecosystem-mutualism.mjs",
      "lib/ecosystem-contact.mjs",
      "lib/ecosystem-cohort-detail.mjs",
      "lib/ecosystem-habitat-feedback.mjs",
      "lib/ecosystem-traits.mjs",
      "lib/ecosystem-local-foraging.mjs",
      "lib/ecosystem-parasite-load.mjs",
      "lib/voxel-window-worker.mjs",
      "lib/region-commit-plan.mjs",
      "lib/region-generation-store.mjs",
      "lib/ecosystem-aquatic.mjs",
      "lib/ecosystem-forest.mjs",
      "lib/ecosystem-exchange.mjs",
      "lib/ecosystem-biomes.mjs",
      "lib/ecosystem-open-habitat.mjs",
      "lib/ecosystem-biome-step.mjs",
      "lib/ecosystem-biome-network.mjs",
      "lib/ecosystem-terrain-layout.mjs",
      "lib/ecosystem-terrain-profile.mjs",
      "lib/ecosystem-biome-transition.mjs",
      "lib/ecosystem-land-use.mjs",
      "lib/ecosystem-agriculture.mjs",
      "lib/ecosystem-flood-exposure.mjs",
      "lib/ecosystem-farm-conversion.mjs",
      "lib/ecosystem-region-clock.mjs"
    ],
    "checks": [
      "Verify conservation and natural failure",
      "No central assignment; explicit local observations",
      "Separate physical, nutrient and water ledgers; preserve extinction and drought outcomes"
    ]
  },
  {
    "id": "threaded-simulation",
    "description": "Packed state, pure numeric workers and stable-ID presentation snapshots.",
    "roots": [
      "godot-lab/runtime/entity_table.gd",
      "godot-lab/runtime/numeric_worker_pool.gd",
      "godot-lab/runtime/position_snapshots.gd",
      "godot-lab/runtime/agent_clock.gd",
      "godot-lab/runtime/span_profiler.gd"
    ],
    "reference": [
      "lib/entity-table.mjs",
      "lib/numeric-patches.mjs",
      "lib/parallel-map.mjs"
    ],
    "checks": [
      "Compare against serial oracle",
      "Reject stale results and publish completed revisions"
    ]
  },
  {
    "id": "crowd-presentation",
    "description": "Optional staggered refresh, moving points, local steering and instancing.",
    "roots": [
      "godot-lab/runtime/spatial_points.gd",
      "godot-lab/runtime/local_steering.gd",
      "godot-lab/runtime/simulation_detail.gd",
      "godot-lab/runtime/static_instances.gd",
      "godot-lab/runtime/position_snapshots.gd"
    ],
    "reference": [
      "lib/local-steering.mjs",
      "lib/simulation-detail.mjs"
    ],
    "checks": [
      "Never skip mandatory rules by camera distance",
      "Measure target device frame time and visual parity"
    ]
  },
  {
    "id": "runtime-diagnostics",
    "description": "Native flat and nested timing; portable replay and causal diagnostics.",
    "roots": [
      "godot-lab/runtime/hotspot_probe.gd",
      "godot-lab/runtime/span_profiler.gd"
    ],
    "reference": [
      "lib/replay-diff.mjs",
      "lib/event-trace.mjs",
      "lib/span-profiler.mjs",
      "lib/frame-spike-recorder.mjs",
      "lib/asset-residency-plan.mjs",
      "lib/asset-build-plan.mjs",
      "lib/visual-quality-policy.mjs"
    ],
    "checks": [
      "Use matching seeds and workload",
      "Keep wall clock outside authoritative state"
    ]
  },
  {
    "id": "development-assurance",
    "description": "Read-only development analysis, deterministic game testing, measured hardware tuning and logical system coordination.",
    "roots": [],
    "reference": [
      "lib/gameplay-campaign.mjs",
      "lib/playtest-batch-report.mjs",
      "lib/strategy-tournament.mjs",
      "lib/playtest-matchups.mjs",
      "lib/parameter-tuning.mjs",
      "lib/hardware-calibration.mjs",
      "lib/multirate-systems.mjs",
      "lib/system-ownership-audit.mjs",
      "lib/replay-diff.mjs",
      "lib/development-index.mjs",
      "lib/action-timeline.mjs"
    ],
    "checks": [
      "Use actual consumer observations and legal actions; preserve failing seeds",
      "Tune only matching hardware and validate holdout output",
      "Declare system ownership and preserve logical cadence; no implicit installation"
    ]
  }
];
export function listProfiles(){return structuredClone(profiles)}
export function profileRoots(id,mode="native"){
 const profile=profiles.find(p=>p.id===id);
 if(!profile||!["native","reference","both"].includes(mode))throw Error("unknown profile or mode");
 return mode==="native"?profile.roots.slice():mode==="reference"?profile.reference.slice():[...profile.roots,...profile.reference]
}
export function planProfile(root,id,{mode="native",destination=null,revision=null}={}){
 const roots=profileRoots(id,mode),profile=profiles.find(p=>p.id===id),plan=planToolBundle(root,roots,{name:id.replaceAll("-","_"),destination});
 return {profile:id,mode,description:profile.description,checks:profile.checks.slice(),...plan,lock:revision===null?null:createToolLock(root,roots,revision)}
}
