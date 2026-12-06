import {runPlaytestCampaign} from "../lib/gameplay-campaign.mjs";
import {MultirateSystems} from "../lib/multirate-systems.mjs";
import {calibrateHardware} from "../lib/hardware-calibration.mjs";
import {runWorkshopDesign} from "./workshop-design.mjs";
import {fingerprint} from "../lib/state-fingerprint.mjs";
import {auditSystemOwnership} from "../lib/system-ownership-audit.mjs";
import {cpus,platform,arch} from "node:os";
import {pathToFileURL} from "node:url";
export function runAssuranceExample(){
 // Original fixture has an intentionally injected resource exploit.
 const adapter={id:"assurance-fixture",version:1,validate:(s,c)=>({legal:c!=="spend"||s.credits>0}),invariant:s=>s.credits>=0&&s.credits<=5,apply:(s,c,rng)=>({state:{turn:s.turn+1,credits:c==="charge"?s.credits+1:c==="spend"?s.credits-1:c==="exploit"?s.credits+6:s.credits,noise:rng.int(100)},events:[],revealed:false,reversible:false})};
 const scenario={create:()=>({turn:0,credits:1,noise:0}),done:s=>s.turn>=12,commands:s=>["wait","charge",...(s.credits>0?["spend"]:[]),"exploit"],observe:s=>({credits:s.credits}),progress:s=>s.credits};
 const policies=[{id:"balanced",choose:({observation,options})=>options.indexOf(observation.credits>=3?"spend":"charge")},{id:"stress",choose:({step,options})=>options.indexOf(step===5?"exploit":"wait")}];
 const campaign=runPlaytestCampaign({adapter,scenario,policies,seeds:Array.from({length:24},(_,i)=>i+1),maxSteps:20,restoreEvery:3,classify:c=>c});
 const balance=runWorkshopDesign({trainCount:8,holdoutCount:8});
 const ownership=auditSystemOwnership({resources:[{id:"weather",kind:"owned"},{id:"stock",kind:"owned"}],systems:[{id:"weather",reads:[],writes:["weather"],depends:[]},{id:"stock",reads:["weather"],writes:["stock"],depends:["weather"]}]});
 const definitions=()=>[{id:"weather",version:1,period:25,initial:0,step:({state})=>state+1},{id:"stock",version:1,period:5,requires:[{id:"weather",maxAge:24}],initial:0,step:({state,dependencies})=>state+dependencies.weather.state}];
 const system=new MultirateSystems(definitions()),partial=system.advance(500,{maxJobs:27}),restored=new MultirateSystems(definitions(),{checkpoint:system.checkpoint()});const finish=restored.advance(500);
 const direct=new MultirateSystems(definitions());direct.advance(500);
 if(fingerprint(restored.checkpoint())!==fingerprint(direct.checkpoint()))throw Error("checkpoint divergence");
 return {campaign:{runs:campaign.runs,counts:campaign.counts,coverage:campaign.coverage,failures:campaign.failures.map(f=>({count:f.count,reproducible:f.reproducible,originalCommands:f.report.trace.length+1,reduced:f.reduction?.commands??null}))},balance,ownership:ownership.ok,coordinator:{jobs:partial.jobs+finish.jobs,fullScanChecks:501*2,stock:restored.view("stock").state,restoredParity:true}};
}
export function runAssuranceCalibration(){
 const candidates=[32,128,512].map(n=>({id:"batch-"+n,settings:{batch:n}}));
 const hardware=platform()+" "+arch()+" "+(cpus()[0]?.model??"unknown");
 const makeCase=(candidate,workload)=>({case:"multirate-cadence",workload:workload.id,engine:"Node "+process.version,configuration:candidate.id,run:()=>{
  const definitions=Array.from({length:workload.systems},(_,i)=>({id:"system-"+i,version:1,period:3+i%13,initial:0,step:({state})=>state+1}));
  const coordinator=new MultirateSystems(definitions);let jobs=0,result;
  do{result=coordinator.advance(workload.until,{maxJobs:candidate.settings.batch});jobs+=result.jobs}while(result.status==="budget");
  if(result.status!=="complete")throw Error("coordinator halted");
  return {hash:fingerprint(coordinator.checkpoint()),metrics:{jobs,systems:workload.systems}};
 }});
 return calibrateHardware({candidates,baselineId:"batch-32",train:[{id:"train",systems:16,until:300}],holdout:[{id:"holdout",systems:24,until:375}],makeCase,hardware,repeats:5,warmup:1,minImprovement:.05,maxP95Ratio:1.25});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify({schema:1,example:runAssuranceExample(),calibration:runAssuranceCalibration()},null,2));
