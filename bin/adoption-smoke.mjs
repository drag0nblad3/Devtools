import {mkdtempSync,writeFileSync,copyFileSync,mkdirSync,realpathSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {listProfiles,planProfile} from "../lib/adoption-profiles.mjs";
import {createPack,verifyPack} from "../lib/pack.mjs";
const fixtures={
 "player-presentation":["check_player_presentation.gd","DEVTOOLS_PLAYER_PRESENTATION_OK"],
 "gameplay-foundations":["check_gameplay_foundations.gd","DEVTOOLS_GAMEPLAY_FOUNDATIONS_OK"],
 "physical-world":["check_physical_profile.gd","DEVTOOLS_PHYSICAL_PROFILE_OK"],
 "crowd-presentation":["check_crowd_profile.gd","DEVTOOLS_CROWD_PROFILE_OK"],
 "runtime-diagnostics":["check_span_profiler.gd","DEVTOOLS_SPAN_PROFILER_OK"],
 "local-ecology":["check_ecology_adapter.gd","DEVTOOLS_ECOLOGY_ADAPTER_OK"],
 "threaded-simulation":["check_runtime_pipeline.gd","DEVTOOLS_RUNTIME_PIPELINE_OK"],
 "independent-agents":["check_local_agent.gd","DEVTOOLS_LOCAL_AGENT_OK"],
 "tactical-navigation":["check_worker.gd","DEVTOOLS_WORKER_OK"]
};
try{
 const [rootArg,profile,exe="godot",...extra]=process.argv.slice(2);
 if(!rootArg||!Object.hasOwn(fixtures,profile)||extra.length)throw Error("Usage: adoption-smoke.mjs DEVTOOLS_ROOT PROFILE [GODOT]");
 if(listProfiles().some(p=>!Object.hasOwn(fixtures,p.id)))throw Error("profile missing smoke fixture");
 const root=realpathSync(rootArg),temp=mkdtempSync(join(tmpdir(),"devtools-adoption-")),project=join(temp,"project");
 const plan=planProfile(root,profile),pack=createPack(root,plan.recipe,project);
 verifyPack(project);
 const [script,marker]=fixtures[profile];
 writeFileSync(join(project,"project.godot"),'config_version=5\n[application]\nconfig/name="DevTools adoption fixture"\n[rendering]\nrenderer/rendering_method="gl_compatibility"\n',{flag:"wx"});
 copyFileSync(join(root,"godot-lab",script),join(project,script));
 const env={...process.env};
 if(process.platform==="linux")for(const k of ["XDG_DATA_HOME","XDG_CONFIG_HOME","XDG_CACHE_HOME"]){env[k]=join(temp,k);mkdirSync(env[k])}
 const result=spawnSync(exe,["--headless","--path",project,"-s",script],{cwd:project,env,encoding:"utf8",timeout:120000,maxBuffer:16*1024*1024,windowsHide:true});
 const log=(result.stdout??"")+"\n"+(result.stderr??"");
 const logPath=join(temp,"engine.log");writeFileSync(logPath,log);
 const ok=result.status===0&&!result.error&&!result.signal&&log.includes(marker)&&!/(?:SCRIPT ERROR|Parse Error|^ERROR:)/m.test(log);
 console.log(JSON.stringify({ok,profile,files:pack.files,bytes:pack.bytes,marker,log:logPath,staging:project,failure:result.error?.message??result.signal??null},null,2));
 if(!ok){console.error(log.slice(-8000));process.exitCode=1}
}catch(e){console.error(e.message);process.exitCode=1}
