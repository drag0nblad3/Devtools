// Portable reference kernel; see docs/advanced-game-systems-stage4.md.
export function scheduleSynthNotes({notes,ticksPerBeat,bpm,instruments,maxSeconds=10}){
 const u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(notes)||notes.length>10000||!u(ticksPerBeat)||ticksPerBeat<1||!Number.isFinite(bpm)||bpm<20||bpm>400||!instruments||typeof instruments!=="object"||Array.isArray(instruments)||!Number.isFinite(maxSeconds)||maxSeconds<.02||maxSeconds>10)throw Error("invalid note schedule");
 const seconds=60/bpm/ticksPerBeat,layers=[];let end=0;
 for(const n of notes){if(typeof n?.layer!=="string"||!Object.hasOwn(instruments,n.layer)||!u(n.tick)||!u(n.duration)||n.duration===0||!u(n.tick+n.duration)||!u(n.pitch)||n.pitch>127||!Number.isFinite(n.velocity)||n.velocity<0||n.velocity>1)throw Error("invalid note");const i=instruments[n.layer];
  if(!i||!["sine","triangle","square","saw"].includes(i.wave)||!Number.isFinite(i.gain)||i.gain<0||i.gain>1||![i.attack,i.release].every(v=>Number.isFinite(v)&&v>=0&&v<=1)||i.attack+i.release>1)throw Error("invalid instrument");
  const start=n.tick*seconds,duration=n.duration*seconds;
  if(duration<.002||start+duration>maxSeconds+1e-9)return {status:"duration_limit",layers:[]};
  if(layers.length>=16)return {status:"layer_limit",layers:[]};
  end=Math.max(end,start+duration);layers.push({wave:i.wave,start,duration,gain:i.gain*n.velocity,frequency:440*2**((n.pitch-69)/12),attack:duration*i.attack,release:duration*i.release});
 }
 if(!layers.length)return {status:"empty",layers:[]};
 return {status:"complete",duration:Math.max(.02,end),layers};
}
