import {solveContactWrench,contactFrictionRays} from "../lib/contact-wrench-support.mjs";
import {benchmarkCase} from "../lib/benchmark-suite.mjs";
import {fingerprint} from "../lib/state-fingerprint.mjs";
import {cpus,platform,arch} from "node:os";
import {pathToFileURL} from "node:url";
export function runLoadCrowd({characters=64,frames=60,warm=true}={}){
 if(!Number.isSafeInteger(characters)||characters<1||characters>256||!Number.isSafeInteger(frames)||frames<1||frames>300)throw Error("invalid crowd");
 const directions=contactFrictionRays({normal:[0,1,0],friction:.6});
 const contacts=[{id:"left",position:[-.4,0,0],maxForce:100,directions},{id:"right",position:[.4,0,0],maxForce:100,directions}];
 const seeds=Array.from({length:characters},()=>[]);let checks=0,iterations=0,peakError=0,peakTorqueError=0;
 for(let f=0;f<frames;f++)for(let c=0;c<characters;c++){
  const result=solveContactWrench({center:[.015*Math.sin(f*.08+c),.7,0],contacts,force:[.2*Math.sin(f*.08+c),19.6,0],tolerance:.025,warmStart:warm?seeds[c]:[]});
  if(result.status!=="complete")throw Error("crowd unresolved");
  seeds[c]=result.contacts;checks+=result.checks;iterations+=result.iterations;peakError=Math.max(peakError,result.forceError);peakTorqueError=Math.max(peakTorqueError,result.torqueError);
 }
 return {characters,frames,solves:characters*frames,checks,iterations,peakError,peakTorqueError};
}
export function benchmarkLocomotionCrowd({characters=64,frames=60,repeats=5}={}){
 const hardware=platform()+" "+arch()+" "+(cpus()[0]?.model??"unknown");
 return [false,true].map(warm=>benchmarkCase({case:warm?"warm":"cold",workload:characters+" characters x "+frames+" frames",engine:"Node "+process.version,configuration:"portable wrench solver, tolerance .025",run:()=>{const x=runLoadCrowd({characters,frames,warm});return {hash:fingerprint(x),metrics:x}}},{hardware,repeats,warmup:1}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify({schema:1,results:benchmarkLocomotionCrowd()},null,2));
