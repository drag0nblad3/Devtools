// Portable reference kernel; see docs/advanced-game-systems.md.
export function arrangeMotifLayers({motifs,sections,roll,maxNotes=100000}){
 const uint=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(motifs)||motifs.length>1024||!Array.isArray(sections)||sections.length>1024||typeof roll!=="function"||!uint(maxNotes))throw Error("invalid music arrangement");
 const byId=new Map();
 for(const m of motifs){if(typeof m?.id!=="string"||!m.id||byId.has(m.id)||!uint(m.length)||m.length<1||!Array.isArray(m.notes)||m.notes.length>4096)throw Error("invalid motif");
  for(const n of m.notes)if(!uint(n?.tick)||!uint(n.duration)||n.duration<1||n.tick+n.duration>m.length||!uint(n.pitch)||n.pitch>127||!Number.isFinite(n.velocity)||n.velocity<0||n.velocity>1)throw Error("invalid motif note");byId.set(m.id,m)}
 let tick=0;const notes=[],plan=[];
 for(const s of sections){if(!uint(s?.length)||s.length<1||!uint(tick+s.length)||!Array.isArray(s.layers)||s.layers.length>64)throw Error("invalid section");const seen=new Set();
  for(const l of s.layers){if(typeof l?.id!=="string"||!l.id||seen.has(l.id)||!Array.isArray(l.choices)||!l.choices.length||l.choices.length>1024||!Number.isInteger(l.transpose)||Math.abs(l.transpose)>127||!Number.isFinite(l.gain)||l.gain<0||l.gain>1)throw Error("invalid layer");seen.add(l.id);
   const choices=l.choices.map(id=>{const m=byId.get(id);if(!m||s.length%m.length!==0||m.notes.some(n=>n.pitch+l.transpose<0||n.pitch+l.transpose>127))throw Error("incompatible motif");return m});const j=roll(choices.length);if(!uint(j)||j>=choices.length)throw Error("invalid random receipt");const m=choices[j],repeat=s.length/m.length;
   if(m.notes.length&&repeat>Math.floor((maxNotes-notes.length)/m.notes.length))return {status:"budget",notes:[],plan:[]};
   plan.push({sectionStart:tick,layer:l.id,motif:m.id});if(m.notes.length)for(let r=0;r<repeat;r++)for(const n of m.notes)notes.push({layer:l.id,tick:tick+r*m.length+n.tick,duration:n.duration,pitch:n.pitch+l.transpose,velocity:n.velocity*l.gain});
  }tick+=s.length;
 }
 notes.sort((a,b)=>a.tick-b.tick||(a.layer<b.layer?-1:a.layer>b.layer?1:0)||a.pitch-b.pitch);return {status:"complete",length:tick,notes,plan};
}
