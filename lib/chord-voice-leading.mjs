// Portable reference kernel; see docs/advanced-game-systems-stage3.md.
export function voiceChordSequence({chords,ranges,initial=null,maxChecks=500000}){
 const uint=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(chords)||!chords.length||chords.length>256||!Array.isArray(ranges)||!ranges.length||ranges.length>6||!uint(maxChecks)||initial!==null&&(!Array.isArray(initial)||initial.length!==ranges.length))throw Error("invalid voicing request");
 for(const [i,r] of ranges.entries()){if(!uint(r?.min)||!uint(r.max)||r.min>r.max||r.max>127||r.max-r.min>36||initial!==null&&(!uint(initial[i])||initial[i]<r.min||initial[i]>r.max||i>0&&initial[i]<=initial[i-1]))throw Error("invalid voice range")}
 const frames=[];let checks=0,layer=[];
 for(const c of chords){if(!Array.isArray(c)||!c.length||c.length>ranges.length||c.some(p=>!uint(p)||p>11)||new Set(c).size!==c.length)throw Error("invalid pitch classes");
  const valid=[],path=[],pcs=new Set(c);let exhausted=false;
  function build(i){if(++checks>maxChecks){exhausted=true;return}if(i===ranges.length){if(c.every(pc=>path.some(p=>p%12===pc)))valid.push([...path]);return}const r=ranges[i];for(let p=Math.max(r.min,i?path[i-1]+1:0);p<=r.max;p++){if(++checks>maxChecks){exhausted=true;return}if(!pcs.has(p%12))continue;path.push(p);build(i+1);path.pop();if(exhausted)return}}
  build(0);if(exhausted)return {status:"budget",voicings:[],checks:maxChecks};
  if(!valid.length)return {status:"infeasible",voicings:[],checks};
  const next=[];
  for(const pitches of valid){
   if(!frames.length){next.push({pitches,cost:initial?initial.reduce((s,p,i)=>s+Math.abs(p-pitches[i]),0):0,parent:-1});continue}
   let best=null;
   for(let j=0;j<layer.length;j++){if(++checks>maxChecks)return {status:"budget",voicings:[],checks:maxChecks};const prev=layer[j],cost=prev.cost+prev.pitches.reduce((s,p,i)=>s+Math.abs(p-pitches[i]),0);if(!best||cost<best.cost)best={pitches,cost,parent:j}}
   next.push(best);
  }
  frames.push(next);layer=next;
 }
 let j=0;for(let i=1;i<layer.length;i++)if(layer[i].cost<layer[j].cost)j=i;const cost=layer[j].cost,out=[];
 for(let i=frames.length-1;i>=0;i--){const p=frames[i][j];out.push(p.pitches);j=p.parent}
 return {status:"complete",cost,voicings:out.reverse(),checks};
}
