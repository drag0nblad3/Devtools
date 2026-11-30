// Enumerate bounded candidate technology designs from known components.
// Explicit compatibility constraints; no hidden discovery or guaranteed utility.
export function enumerateDesigns({slots,components,forbidden=[],maxChecks=1000000,maxDesigns=100000}){
 const tag=v=>typeof v==="string"&&v.length>0,qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(slots)||!slots.length||slots.length>32||!Array.isArray(components)||components.length>100000||!Array.isArray(forbidden)||forbidden.length>100000||!qty(maxChecks)||!qty(maxDesigns))throw Error("invalid design space");
 const bySlot=new Map(),ids=new Set(),blocked=new Map();
 for(const s of slots){if(!tag(s)||bySlot.has(s))throw Error("invalid slot");bySlot.set(s,[])}
 for(const c of components){if(!c||!tag(c.id)||ids.has(c.id)||!bySlot.has(c.slot)||typeof c.known!=="boolean"||!Number.isFinite(c.value)||Math.abs(c.value)>1e12)throw Error("invalid component");ids.add(c.id);blocked.set(c.id,new Set());if(c.known)bySlot.get(c.slot).push(c)}
 for(const pair of forbidden){if(!Array.isArray(pair)||pair.length!==2||pair[0]===pair[1]||!pair.every(id=>ids.has(id)))throw Error("invalid incompatibility");blocked.get(pair[0]).add(pair[1]);blocked.get(pair[1]).add(pair[0])}
 for(const list of bySlot.values())list.sort((a,b)=>a.id<b.id?-1:1);
 const designs=[],chosen=[];let checks=0,stopped=false;
 function visit(depth,value){
  if(stopped)return;
  if(depth===slots.length){if(designs.length>=maxDesigns){stopped=true;return}designs.push({id:JSON.stringify(chosen),components:chosen.slice(),value});return}
  for(const c of bySlot.get(slots[depth])){if(checks>=maxChecks){stopped=true;return}checks++;if(chosen.some(id=>blocked.get(c.id).has(id)))continue;chosen.push(c.id);visit(depth+1,value+c.value);chosen.pop();if(stopped)return}
 }
 visit(0,0);return {status:stopped?"budget":"complete",designs,checks};
}
