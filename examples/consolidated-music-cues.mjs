import {renderAdaptiveOriginalScore} from "../lib/adaptive-original-score.mjs";
import {pcm16Wav} from "../lib/wav.mjs";
import {mkdirSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
export function createOriginalCues(){
 const motifs=[{id:"bass",length:4,notes:[{tick:0,duration:2,pitch:48,velocity:.5},{tick:2,duration:2,pitch:55,velocity:.4}]},{id:"pulse",length:4,notes:[{tick:0,duration:1,pitch:60,velocity:.5},{tick:1,duration:1,pitch:64,velocity:.4},{tick:2,duration:1,pitch:67,velocity:.5},{tick:3,duration:1,pitch:64,velocity:.4}]}];
 const sections=[{length:4,layers:[{id:"bass",choices:["bass"],transpose:0,gain:1},{id:"pulse",choices:["pulse"],transpose:0,gain:1}]}];
 const instruments={bass:{wave:"triangle",gain:.25,attack:.05,release:.15},pulse:{wave:"sine",gain:.2,attack:.05,release:.2}};
 const layers=[{id:"bass",low:0,high:0,gain:1,current:1,fadeTicks:0},{id:"pulse",low:0,high:1,gain:1,current:0,fadeTicks:0}];
 return Object.fromEntries([["calm",0],["active",1]].map(([id,intensity])=>{
  const r=renderAdaptiveOriginalScore({motifs,sections,roll:()=>0,layers,intensity,tick:0,beatTicks:1,beatsPerBar:4,bpm:120,instruments,sampleRate:8000});
  if(r.status!=="complete"||r.sound.frames!==16000)throw Error("cue synthesis failed");
  return [id,pcm16Wav(r.sound.samples,r.sound.sampleRate)];
 }));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv.length!==3)throw Error("usage: node examples/consolidated-music-cues.mjs output-directory");
 mkdirSync(process.argv[2],{recursive:true});for(const [id,wav] of Object.entries(createOriginalCues()))writeFileSync(join(process.argv[2],id+".wav"),wav);
}
