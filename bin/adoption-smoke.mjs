import {mkdtempSync,writeFileSync,copyFileSync,mkdirSync,realpathSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {listProfiles,planProfile} from "../lib/adoption-profiles.mjs";
import {createPack,verifyPack} from "../lib/pack.mjs";
const fixtures={
 "workshop-authoring":[["check_virtual_list.gd","DEVTOOLS_VIRTUAL_LIST_OK"],["check_slot_drop.gd","DEVTOOLS_SLOT_DROP_OK"],["check_property_inspector.gd","DEVTOOLS_PROPERTY_INSPECTOR_OK"],["check_workshop_editors.gd","DEVTOOLS_WORKSHOP_EDITORS_OK"],["check_heightfield_rebuild.gd","DEVTOOLS_HEIGHTFIELD_REBUILD_OK"],["check_heightfield_authority.gd","DEVTOOLS_HEIGHTFIELD_AUTHORITY_OK"],["check_heightfield_adoption.gd","DEVTOOLS_HEIGHTFIELD_ADOPTION_OK"],["check_heightfield_lod.gd","DEVTOOLS_HEIGHTFIELD_LOD_OK"],["check_procedural_heightfield.gd","DEVTOOLS_PROCEDURAL_HEIGHTFIELD_OK"]],
 "societal-development":[["check_resource_ledger.gd","DEVTOOLS_RESOURCE_LEDGER_OK"],["check_event_leases.gd","DEVTOOLS_EVENT_LEASES_OK"],["check_event_checkpoint.gd","DEVTOOLS_EVENT_CHECKPOINT_OK"]],
 "procedural-generation":[["check_scenario_topology.gd","DEVTOOLS_SCENARIO_TOPOLOGY_OK"],["check_occupancy_geometry.gd","DEVTOOLS_OCCUPANCY_GEOMETRY_OK"],["check_ramp_geometry.gd","DEVTOOLS_RAMP_GEOMETRY_OK"],["check_stair_geometry.gd","DEVTOOLS_STAIR_GEOMETRY_OK"],["check_modular_realization.gd","DEVTOOLS_MODULAR_REALIZATION_OK"],["check_flow_accumulation.gd","DEVTOOLS_FLOW_ACCUMULATION_OK"]],
 "content-progression":[["check_recipe_book.gd","DEVTOOLS_RECIPE_BOOK_OK"],["check_equipment_slots.gd","DEVTOOLS_EQUIPMENT_SLOTS_OK"],["check_progression_rewards.gd","DEVTOOLS_PROGRESSION_REWARDS_OK"],["check_objective_tracker.gd","DEVTOOLS_OBJECTIVE_TRACKER_OK"],["check_scenario_topology.gd","DEVTOOLS_SCENARIO_TOPOLOGY_OK"],["check_content_transaction.gd","DEVTOOLS_CONTENT_TRANSACTION_OK"]],
 "runtime-services":[["check_asset_requests.gd","DEVTOOLS_ASSET_REQUESTS_OK"],["check_asset_handoff.gd","DEVTOOLS_ASSET_HANDOFF_OK"],["check_audio_voices.gd","DEVTOOLS_AUDIO_VOICES_OK"],["check_audio_mix.gd","DEVTOOLS_AUDIO_MIX_OK"],["check_debug_inspector.gd","DEVTOOLS_DEBUG_INSPECTOR_OK"],["check_debug_overlay.gd","DEVTOOLS_DEBUG_OVERLAY_OK"]],
 "player-presentation":["check_player_presentation.gd","DEVTOOLS_PLAYER_PRESENTATION_OK"],
 "gameplay-foundations":["check_gameplay_foundations.gd","DEVTOOLS_GAMEPLAY_FOUNDATIONS_OK"],
 "physical-world":[["check_physical_profile.gd","DEVTOOLS_PHYSICAL_PROFILE_OK"],["check_voxel_window_worker.gd","DEVTOOLS_VOXEL_WINDOW_OK"]],
 "crowd-presentation":["check_crowd_profile.gd","DEVTOOLS_CROWD_PROFILE_OK"],
 "runtime-diagnostics":["check_span_profiler.gd","DEVTOOLS_SPAN_PROFILER_OK"],
 "local-ecology":["check_ecology_adapter.gd","DEVTOOLS_ECOLOGY_ADAPTER_OK"],
 "threaded-simulation":["check_runtime_pipeline.gd","DEVTOOLS_RUNTIME_PIPELINE_OK"],
 "independent-agents":[["check_local_agent.gd","DEVTOOLS_LOCAL_AGENT_OK"],["check_social_memory.gd","DEVTOOLS_SOCIAL_MEMORY_OK"]],
 "tactical-navigation":["check_worker.gd","DEVTOOLS_WORKER_OK"]
};
try{
 const [rootArg,profile,exe="godot",...extra]=process.argv.slice(2);
 if(!rootArg||!Object.hasOwn(fixtures,profile)||extra.length)throw Error("Usage: adoption-smoke.mjs DEVTOOLS_ROOT PROFILE [GODOT]");
 if(listProfiles().some(p=>p.roots.length&&!Object.hasOwn(fixtures,p.id)))throw Error("profile missing smoke fixture");
 const root=realpathSync(rootArg),temp=mkdtempSync(join(tmpdir(),"devtools-adoption-")),project=join(temp,"project");
 const plan=planProfile(root,profile),pack=createPack(root,plan.recipe,project);
 verifyPack(project);
 const cases=Array.isArray(fixtures[profile][0])?fixtures[profile]:[fixtures[profile]];
 writeFileSync(join(project,"project.godot"),'config_version=5\n[application]\nconfig/name="DevTools adoption fixture"\n[rendering]\nrenderer/rendering_method="gl_compatibility"\n',{flag:"wx"});
 const results=[];
 for(const [script,marker] of cases){
  copyFileSync(join(root,"godot-lab",script),join(project,script));
  const env={...process.env};
  const work=join(temp,script);mkdirSync(work);
  if(process.platform==="linux")for(const k of ["XDG_DATA_HOME","XDG_CONFIG_HOME","XDG_CACHE_HOME"]){env[k]=join(work,k);mkdirSync(env[k])}
  const result=spawnSync(exe,["--headless","--path",project,"-s",script],{cwd:project,env,encoding:"utf8",timeout:120000,maxBuffer:16*1024*1024,windowsHide:true});
  const log=(result.stdout??"")+"\n"+(result.stderr??"");
  const logPath=join(work,"engine.log");writeFileSync(logPath,log);
  const ok=result.status===0&&!result.error&&!result.signal&&log.includes(marker)&&!/(?:SCRIPT ERROR|Parse Error|^ERROR:)/m.test(log);
  results.push({ok,script,marker,log:logPath,failure:result.error?.message??result.signal??null});
  if(!ok)console.error(log.slice(-8000))
 }
 const ok=results.every(r=>r.ok);
 console.log(JSON.stringify({ok,profile,files:pack.files,bytes:pack.bytes,marker:results.length===1?results[0].marker:null,log:results.length===1?results[0].log:null,staging:project,cases:results},null,2));
 if(!ok)process.exitCode=1
}catch(e){console.error(e.message);process.exitCode=1}
