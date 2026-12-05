import {planAdaptiveAudio} from "./adaptive-audio-plan.mjs";
import {arrangeMotifLayers} from "./motif-layer-arrangement.mjs";
import {renderNoteTimeline} from "./long-note-timeline.mjs";
import {synthEffect} from "./audio.mjs";
// Render an authored original motif arrangement with bar-aligned gain envelopes.
// Per-note gain sampled at onset, not continuous real-time automation.
export function renderAdaptiveOriginalScore({motifs,sections,roll,layers,intensity,tick,beatTicks,beatsPerBar=4,bpm,instruments,sampleRate=24000,maxSampleWork=20000000}){
 const mix=planAdaptiveAudio({layers,intensity,tick,beatTicks,beatsPerBar});
 const plan=arrangeMotifLayers({motifs,sections,roll,maxNotes:10000});
 if(plan.status!=="complete")return {status:plan.status};
 const by=new Map(mix.map(m=>[m.id,m])),notes=[];
 for(const n of plan.notes){const m=by.get(n.layer);if(!m)return {status:"unbound_layer"};const p=n.tick<m.start?0:m.end===m.start?1:Math.max(0,Math.min(1,(n.tick-m.start)/(m.end-m.start)));const gain=m.from+(m.target-m.from)*p;if(gain>0)notes.push({...n,velocity:n.velocity*gain})}
 if(!notes.length)return {status:"silent",mix,notes:[]};
 const sound=renderNoteTimeline({notes,ticksPerBeat:beatTicks,bpm,instruments,sampleRate,maxSampleWork,synthesize:synthEffect});
 if(sound.status!=="complete")return {status:sound.status};
 return {status:"complete",mix,notes,sound};
}
