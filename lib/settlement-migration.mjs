// Capacity-limited voluntary aggregate migration over explicit allowed links.
// Opening population and destination vacancy are conservative; no same-tick
// cascading migration, forced displacement or inferred preferences.
export function migrateSettlements({settlements,links,maxMoves=100000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
 if(!Array.isArray(settlements)||settlements.length>100000||!Array.isArray(links)||links.length>1000000||!qty(maxMoves))throw Error("invalid migration");
 const rows=new Map(),seen=new Set(),moves=[];
 for(const s of settlements){
  if(!s||typeof s.id!=="string"||!s.id||rows.has(s.id)||!qty(s.population)||!qty(s.housing)||!qty(s.jobs)||!qty(s.willing)||s.willing>s.population||!unit(s.attractiveness))throw Error("invalid settlement");
  rows.set(s.id,{...s,out:s.willing,in:Math.min(Math.max(0,s.housing-s.population),s.jobs),delta:0});
 }
 const candidates=[];
 for(const l of links){
  if(!l||typeof l.id!=="string"||!l.id||seen.has(l.id)||!rows.has(l.from)||!rows.has(l.to)||l.from===l.to||!qty(l.capacity)||!unit(l.friction))throw Error("invalid migration link");
  seen.add(l.id);const gain=rows.get(l.to).attractiveness-rows.get(l.from).attractiveness-l.friction;if(gain>0)candidates.push({...l,gain});
 }
 candidates.sort((a,b)=>b.gain-a.gain||(a.id<b.id?-1:a.id>b.id?1:0));
 let stop=false;
 for(const l of candidates){
  const a=rows.get(l.from),b=rows.get(l.to),count=Math.min(a.out,b.in,l.capacity);
  if(!count)continue;
  if(moves.length>=maxMoves){stop=true;break}
  a.out-=count;b.in-=count;a.delta-=count;b.delta+=count;moves.push({id:l.id,from:l.from,to:l.to,count,gain:l.gain});
 }
 return {status:stop?"budget":"complete",settlements:[...rows.values()].map(({out,in:incoming,delta,...s})=>({...s,population:s.population+delta,willing:out,jobs:s.jobs-(Math.min(Math.max(0,s.housing-s.population),s.jobs)-incoming)})),moves};
}
