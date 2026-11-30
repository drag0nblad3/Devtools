// Enumerate bounded mechanical designs from typed slots and explicit pair
// exclusions. Canonical identities and deterministic ordering, no hidden rules.
export function generateMechanicCandidates({slots,options,forbidden=[],maxCandidates=10000,maxChecks=1000000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(slots)||!slots.length||slots.length>32||!Array.isArray(options)||options.length>10000||!Array.isArray(forbidden)||forbidden.length>100000||!q(maxCandidates)||!q(maxChecks))throw Error("invalid mechanic grammar");
 const groups=new Map(),ids=new Set(),bad=new Map();
 for(const s of slots){if(!t(s)||groups.has(s))throw Error("invalid slot");groups.set(s,[])}
 for(const o of options){if(!o||!t(o.id)||ids.has(o.id)||!groups.has(o.slot)||!q(o.cost)||!Array.isArray(o.features)||o.features.length>100||!o.features.every(t))throw Error("invalid option");ids.add(o.id);groups.get(o.slot).push(o);bad.set(o.id,new Set())}
 for(const a of forbidden){if(!Array.isArray(a)||a.length!==2||!ids.has(a[0])||!ids.has(a[1])||a[0]===a[1])throw Error("invalid exclusion");bad.get(a[0]).add(a[1]);bad.get(a[1]).add(a[0])}
 for(const list of groups.values())list.sort((a,b)=>a.id<b.id?-1:1);
 const candidates=[],selected=[];let checks=0,stop=false;
 function walk(i,cost){if(stop)return;if(i===slots.length){if(candidates.length>=maxCandidates){stop=true;return}candidates.push({id:JSON.stringify(selected.map(o=>o.id)),options:selected.map(o=>o.id),cost,features:[...new Set(selected.flatMap(o=>o.features))].sort()});return}
  for(const o of groups.get(slots[i])){if(checks>=maxChecks){stop=true;return}checks++;if(selected.some(x=>bad.get(o.id).has(x.id)))continue;if(!q(cost+o.cost))throw Error("design cost overflow");selected.push(o);walk(i+1,cost+o.cost);selected.pop();if(stop)return}
 }
 walk(0,0);return {status:stop?"budget":"complete",candidates,checks};
}
