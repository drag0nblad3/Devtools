import {benchmarkCase} from "../lib/benchmark-suite.mjs";
import {fingerprint} from "../lib/state-fingerprint.mjs";
import {auditWearableDeformation} from "../lib/wearable-deformation-audit.mjs";
import {realizeContactFrame} from "../lib/contact-ik-realization.mjs";
import {runMigrationCycle} from "./advanced-migrating-regions.mjs";
import {renderAdaptiveOriginalScore} from "../lib/adaptive-original-score.mjs";
import {createHash} from "node:crypto";
import {cpus,platform,arch} from "node:os";
import {pathToFileURL} from "node:url";
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
export function consolidatedBenchmarkCases(){
 const engine="Node "+process.version,configuration="portable offline reference; no GPU";
 return [
 {case:"wearable-deformation",workload:"24 rings x 48 segments; 2 segment bones; rigid translated pose",engine,configuration,run:()=>{
  const rings=Array.from({length:24},(_,i)=>({y:i/23,radiusX:.4+.03*Math.cos(i),radiusZ:.3}));
  const pose=I.slice();pose[12]=.2;
  const x=auditWearableDeformation({bodyRings:rings,ease:.04,segments:48,bones:[{id:"a",start:[0,0,0],end:[0,.5,0]},{id:"b",start:[0,.5,0],end:[0,1,0]}],joints:[{id:"a",pose:I,inverseBind:I},{id:"b",pose,inverseBind:I}]});
  if(x.status!=="complete")throw Error("wearable workload");
  return {hash:fingerprint({positions:x.positions,metrics:x.metrics}),metrics:{vertices:x.metrics.vertices,checks:x.metrics.checks,maxStretch:x.metrics.maxStretch}};
 }},
 {case:"contact-ik",workload:"200 static frame evaluations, one chain, four support patch points",engine,configuration,run:()=>{
  const chains=[{limb:"leg",origin:[0,1,0],restJoint:[0,.4,0],restEnd:[0,-.2,0],pole:[0,.5,1],support:true}],targets=[{limb:"leg",position:[0,0,0],locked:true}],supportContacts=[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5]];
  const frames=Array.from({length:200},(_,i)=>realizeContactFrame({targets,chains,center:[.4+(i%20)*.01,1,0],supportContacts,minimumMargin:.05,maxCorrection:.25}));
  if(frames.some(x=>x.status!=="complete"))throw Error("contact workload");
  return {hash:fingerprint(frames),metrics:{frames:frames.length,corrected:frames.filter(f=>f.shift[0]!==0).length}};
 }},
 {case:"mixed-detail-migration",workload:"200 alternating regional migrations, promotions and demotions",engine,configuration,run:()=>{
  const x=runMigrationCycle(200);return {hash:fingerprint(x),metrics:{transfers:x.transfers,totalStock:x.total}};
 }},
 {case:"adaptive-score",workload:"16 ticks of original motifs, bar-aligned gain, 8 kHz PCM",engine,configuration,run:()=>{
  const x=renderAdaptiveOriginalScore({motifs:[{id:"pulse",length:4,notes:[{tick:0,duration:4,pitch:60,velocity:.5}]}],sections:[{length:16,layers:[{id:"pulse",choices:["pulse"],transpose:0,gain:1}]}],roll:()=>0,layers:[{id:"pulse",low:0,high:1,gain:1,current:0,fadeTicks:0}],intensity:1,tick:1,beatTicks:1,bpm:120,instruments:{pulse:{wave:"sine",gain:.25,attack:.05,release:.1}},sampleRate:8000});
  if(x.status!=="complete")throw Error("score workload");
  const hash=createHash("sha256").update(Buffer.from(x.sound.samples.buffer,x.sound.samples.byteOffset,x.sound.samples.byteLength)).digest("hex");
  return {hash,metrics:{frames:x.sound.frames,notes:x.notes.length,work:x.sound.work,peak:x.sound.peak}};
 }}
 ];
}
export function runConsolidatedBenchmarks({repeats=5,warmup=1,hardware=platform()+" "+arch()+" "+(cpus()[0]?.model??"unknown"),clock}={}){
 return consolidatedBenchmarkCases().map(spec=>benchmarkCase(spec,{repeats,warmup,hardware,...(clock===undefined?{}:{clock})}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify({schema:1,results:runConsolidatedBenchmarks()},null,2));
