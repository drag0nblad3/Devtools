// Portable reference kernel; see docs/advanced-game-systems-stage2.md.
export function planHarmonicProgression({chords,transitions,start,length,roll,maxChecks=100000}){
 const str=s=>typeof s==="string"&&s.length>0&&s.length<=160,uint=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(chords)||chords.length>1024||!Array.isArray(transitions)||transitions.length>100000||!uint(length)||length<1||length>1024||typeof roll!=="function"||!uint(maxChecks))throw Error("invalid harmony request");
 const by=new Map(),outgoing=new Map();
 for(const c of chords){if(!str(c?.id)||by.has(c.id)||!Array.isArray(c.pitches)||!c.pitches.length||c.pitches.length>12||c.pitches.some(p=>!uint(p)||p>11)||new Set(c.pitches).size!==c.pitches.length)throw Error("invalid chord");by.set(c.id,c);outgoing.set(c.id,[])}
 if(!by.has(start))throw Error("unknown start chord");
 const seen=new Set();for(const t of transitions){const k=JSON.stringify([t?.from,t?.to]);if(!by.has(t?.from)||!by.has(t.to)||seen.has(k)||!uint(t.weight)||t.weight===0)throw Error("invalid transition");seen.add(k);outgoing.get(t.from).push(t)}
 for(const a of outgoing.values())a.sort((x,y)=>x.to<y.to?-1:1);
 // Backwards reachability ensures every chosen transition can finish the requested length.
 let checks=0;const reachable=[new Set(by.keys())];
 for(let n=1;n<length;n++){const prev=reachable[n-1],next=new Set();for(const [id,edges] of outgoing){if(++checks>maxChecks)return {status:"budget",chords:[],checks:maxChecks};for(const e of edges){if(++checks>maxChecks)return {status:"budget",chords:[],checks:maxChecks};if(prev.has(e.to)){next.add(id);break}}}reachable.push(next)}
 if(!reachable[length-1].has(start))return {status:"infeasible",chords:[],checks};
 let current=start;const result=[{id:start,pitches:[...by.get(start).pitches]}];
 for(let n=length-2;n>=0;n--){const choices=[];for(const e of outgoing.get(current)){if(++checks>maxChecks)return {status:"budget",chords:[],checks:maxChecks};if(reachable[n].has(e.to))choices.push(e)}const total=choices.reduce((s,e)=>s+e.weight,0);if(!Number.isSafeInteger(total)||total>4294967296)throw Error("weight overflow");let r=roll(total);if(!uint(r)||r>=total)throw Error("invalid random receipt");let i=0;while(r>=choices[i].weight)r-=choices[i++].weight;current=choices[i].to;result.push({id:current,pitches:[...by.get(current).pitches]})}
 return {status:"complete",chords:result,checks};
}
