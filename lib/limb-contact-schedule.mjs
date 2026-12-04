// Portable reference kernel; see docs/advanced-game-systems-stage2.md.
export function scheduleLimbContacts({frames,limbs,minimumSupport,maxChecks=200000}){
 const str=s=>typeof s==="string"&&s.length>0&&s.length<=160, uint=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(frames)||frames.length>1000||!Array.isArray(limbs)||!limbs.length||limbs.length>16||!uint(minimumSupport)||minimumSupport>limbs.length||!uint(maxChecks))throw Error("invalid contact schedule");
 const ids=new Set();for(const l of limbs){if(!str(l?.id)||ids.has(l.id)||typeof l.support!=="boolean")throw Error("invalid limb");ids.add(l.id)}
 let previous=-1,checks=0;const output=[];
 for(const f of frames){if(!uint(f?.tick)||f.tick<=previous||!Array.isArray(f.options)||f.options.length>10000)throw Error("invalid frame");previous=f.tick;
  const by=new Map(limbs.map(l=>[l.id,[]])),seen=new Set();
  for(const o of f.options){if(!ids.has(o?.limb)||o.anchor!==null&&!str(o.anchor)||!Number.isFinite(o.cost)||o.cost<0)throw Error("invalid contact option");const k=JSON.stringify([o.limb,o.anchor]);if(seen.has(k))throw Error("duplicate option");seen.add(k);by.get(o.limb).push(o)}
  for(const opts of by.values())opts.sort((a,b)=>a.cost-b.cost||(String(a.anchor)<String(b.anchor)?-1:1));
  const ordered=[...limbs].sort((a,b)=>a.id<b.id?-1:1),used=new Set(),path=[];let best=null,exhausted=false;
  function search(i,cost,support){if(++checks>maxChecks){exhausted=true;return}if(best&&cost>=best.cost||support+ordered.length-i<minimumSupport)return;if(i===ordered.length){if(support>=minimumSupport)best={cost,contacts:path.map(o=>({...o}))};return}
   const l=ordered[i];for(const o of by.get(l.id)){if(o.anchor!==null&&used.has(o.anchor))continue;if(o.anchor!==null)used.add(o.anchor);path.push({limb:l.id,anchor:o.anchor});search(i+1,cost+o.cost,support+(l.support&&o.anchor!==null?1:0));path.pop();if(o.anchor!==null)used.delete(o.anchor);if(exhausted)return}
  }
  search(0,0,0);if(exhausted)return {status:"budget",frames:[],checks:maxChecks};if(!best)return {status:"infeasible",tick:f.tick,frames:[],checks};output.push({tick:f.tick,...best})
 }
 return {status:"complete",frames:output,checks};
}
