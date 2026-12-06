import {planToolBundle} from "./tool-bundle.mjs";
import {createToolLock} from "./tool-lock.mjs";
// Separate catalog avoids overlap with the existing general adoption profiles.
const profiles=[
  {
    "id": "compiled-mechanics",
    "reference": [
      "lib/declarative-rule-program.mjs",
      "lib/rule-source-partition.mjs",
      "lib/event-rule-program.mjs",
      "lib/owned-rule-intents.mjs",
      "lib/rule-intent-batch.mjs",
      "lib/action-session.mjs",
      "lib/effect-set.mjs"
    ],
    "native": [
      "godot-lab/runtime/action_session.gd",
      "godot-lab/runtime/effect_set.gd"
    ]
  },
  {
    "id": "regional-simulation",
    "reference": [
      "lib/aggregate-detail-transfer.mjs",
      "lib/weighted-population-allocation.mjs",
      "lib/detail-transition-policy.mjs",
      "lib/region-detail-transaction.mjs",
      "lib/region-stock-update.mjs",
      "lib/region-member-migration.mjs",
      "lib/region-life-event.mjs",
      "lib/regional-life-ledger.mjs",
      "lib/checkpoint.mjs",
      "lib/regional-estate-handoff.mjs",
      "lib/household-transitions.mjs",
      "lib/estate-distribution.mjs",
      "lib/regional-estate-settlement.mjs",
      "lib/regional-loan-estate.mjs"
    ],
    "native": [
      "godot-lab/runtime/simulation_detail.gd"
    ]
  },
  {
    "id": "emergent-narrative",
    "reference": [
      "lib/observed-story-threads.mjs",
      "lib/story-objective-proposals.mjs",
      "lib/observed-objective-lifecycle.mjs",
      "lib/objective-route-feasibility.mjs",
      "lib/narrative-offer-selection.mjs",
      "lib/narrative-consequences.mjs",
      "lib/observed-motive-ranking.mjs",
      "lib/relationship-history.mjs",
      "lib/narrative-relationship-handoff.mjs",
      "lib/quest-objectives.mjs"
    ],
    "native": []
  },
  {
    "id": "character-realization",
    "reference": [
      "lib/constrained-character-traits.mjs",
      "lib/character-equipment-fit.mjs",
      "lib/wearable-layer-plan.mjs",
      "lib/character-socket-placement.mjs",
      "lib/joint-influence-weights.mjs",
      "lib/wearable-shell-geometry.mjs",
      "lib/wearable-deformation-audit.mjs",
      "lib/creature-body-plan.mjs",
      "lib/limb-mesh.mjs",
      "lib/skeleton-rest.mjs",
      "lib/skinned-gltf.mjs",
      "lib/garment-self-contact.mjs",
      "lib/guarded-garment-pose.mjs"
    ],
    "native": [
      "godot-lab/runtime/advanced_skin_surface.gd",
      "godot-lab/runtime/advanced_socket_view.gd"
    ]
  },
  {
    "id": "contact-animation",
    "reference": [
      "lib/contact-sequence-plan.mjs",
      "lib/limb-contact-schedule.mjs",
      "lib/continuous-contact-plan.mjs",
      "lib/pose-clearance-audit.mjs",
      "lib/contact-anchor-options.mjs",
      "lib/contact-pose-candidates.mjs",
      "lib/contact-motion-samples.mjs",
      "lib/contact-ik-realization.mjs",
      "lib/foothold-selection.mjs",
      "lib/support-step-admission.mjs",
      "lib/gait-cycle.mjs",
      "lib/contact-wrench-support.mjs",
      "lib/dynamic-contact-support.mjs",
      "lib/contact-step-controller.mjs",
      "lib/joint-contact-limits.mjs",
      "lib/hinge-torque-control.mjs",
      "lib/locomotion-recovery.mjs",
      "lib/articulated-contact-step.mjs",
      "lib/articulated-motion-frame.mjs",
      "lib/recovery-pose-sequence.mjs",
      "lib/link-inverse-dynamics.mjs",
      "lib/swept-limb-bounds.mjs",
      "lib/recovery-candidate-search.mjs",
      "lib/locomotion-work-budget.mjs",
      "lib/recovery-support-realization.mjs"
    ],
    "native": [
      "godot-lab/runtime/advanced_terrain_contacts.gd",
      "godot-lab/runtime/gait_planner.gd",
      "godot-lab/runtime/advanced_climb_motor.gd",
      "godot-lab/runtime/advanced_contact_loads.gd",
      "godot-lab/runtime/advanced_hinge_drive.gd",
      "godot-lab/runtime/advanced_recovery_drive.gd",
      "godot-lab/runtime/advanced_limb_sweep.gd",
      "godot-lab/runtime/advanced_joint_batch.gd",
      "godot-lab/runtime/advanced_compliant_grip.gd"
    ]
  },
  {
    "id": "game-interface",
    "reference": [
      "lib/interface-row-reconcile.mjs",
      "lib/inventory-grid-placement.mjs",
      "lib/inventory-placement-commit.mjs",
      "lib/character-sheet-rows.mjs"
    ],
    "native": [
      "godot-lab/runtime/advanced_sheet_view.gd",
      "godot-lab/runtime/advanced_inventory_grid_view.gd"
    ]
  },
  {
    "id": "visual-style",
    "reference": [
      "lib/visual-family-tokens.mjs",
      "lib/style-part-assignment.mjs",
      "lib/material-palette-recipes.mjs",
      "lib/styled-asset-manifest.mjs"
    ],
    "native": []
  },
  {
    "id": "adaptive-rendering",
    "reference": [
      "lib/render-detail-budget.mjs",
      "lib/quality-budget-feedback.mjs",
      "lib/impostor-view-selection.mjs",
      "lib/detail-change-queue.mjs"
    ],
    "native": [
      "godot-lab/runtime/advanced_impostor_selector.gd"
    ]
  },
  {
    "id": "procedural-score",
    "reference": [
      "lib/motif-layer-arrangement.mjs",
      "lib/harmonic-progression-plan.mjs",
      "lib/chord-voice-leading.mjs",
      "lib/note-synth-schedule.mjs",
      "lib/event-music-cue.mjs",
      "lib/long-note-timeline.mjs",
      "lib/audio.mjs",
      "lib/random.mjs",
      "lib/adaptive-original-score.mjs",
      "lib/wav.mjs",
      "lib/sample-cue-mixer.mjs"
    ],
    "native": [
      "godot-lab/runtime/advanced_music_players.gd",
      "godot-lab/runtime/audio_mix.gd",
      "godot-lab/runtime/advanced_music_transport.gd",
      "godot-lab/runtime/advanced_sample_music.gd"
    ]
  }
];
export function listAdvancedProfiles(){return structuredClone(profiles)}
export function planAdvancedProfile(root,id,{mode="reference",destination=null,revision=null}={}){
 const p=profiles.find(x=>x.id===id);
 if(!p||!["reference","native","both"].includes(mode))throw Error("unknown advanced profile or mode");
 const roots=mode==="reference"?p.reference:mode==="native"?p.native:[...p.reference,...p.native];
 if(!roots.length)throw Error("profile has no roots for requested mode");
 const plan=planToolBundle(root,roots,{name:"advanced_"+id.replaceAll("-","_"),destination});
 return {profile:id,mode,...plan,lock:revision===null?null:createToolLock(root,roots,revision)};
}
