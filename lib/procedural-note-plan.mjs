// Original seeded note-event generation from caller-supplied scale and
// rhythm durations. Produces data only, not a recognizable existing composition.
export function generateNotePlan({scale,roots,beats,seed=1,stepsPerBeat=4,maxNotes=4096}){
 const q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(scale)||!scale.length||scale.length>24||!scale.every(n=>q(n)&&n<=24)||new Set(scale).size!==scale.length||!Array.isArray(roots)||!roots.length||roots.length>1000||!roots.every(n=>q(n)&&n<=127)||!q(beats)||beats>10000||!q(stepsPerBeat)||!stepsPerBeat||stepsPerBeat>32||!q(maxNotes)||!Number.isSafeInteger(seed))throw Error("invalid note plan");
 let state=seed>>>0;const pick=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n)},notes=[];let cursor=0;
 while(cursor<beats*stepsPerBeat){if(notes.length>=maxNotes)return {status:"budget",notes,steps:cursor};const root=roots[Math.floor(cursor/stepsPerBeat)%roots.length],pitch=root+scale[pick(scale.length)],duration=Math.min(1+pick(stepsPerBeat),beats*stepsPerBeat-cursor);if(pitch>127)throw Error("pitch out of range");notes.push({start:cursor,duration,pitch,velocity:72+pick(25)});cursor+=duration}
 return {status:"complete",notes,steps:cursor};
}
