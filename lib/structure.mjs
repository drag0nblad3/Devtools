// Directed support network. This is a gameplay approximation, not structural engineering.
export function structuralCascade(nodes,links,{removed=[],maxRounds=100}={}){
 if(!Array.isArray(nodes)||!nodes.length||nodes.length>20000||!Array.isArray(links)||links.length>200000||!Array.isArray(removed)||!Number.isInteger(maxRounds)||maxRounds<1||maxRounds>1000)throw Error("invalid structure");
 const by=new Map(),out=new Map(),incoming=new Map();
 for(const n of nodes){
  if(typeof n.id!=="string"||!n.id||by.has(n.id)||!Number.isFinite(n.mass)||n.mass<0||typeof n.anchor!=="boolean")throw Error("invalid node");
  by.set(n.id,{...n});out.set(n.id,[]);incoming.set(n.id,0);
 }
 const ids=new Set();
 for(const e of links){
  if(typeof e.id!=="string"||!e.id||ids.has(e.id)||!by.has(e.from)||!by.has(e.to)||e.from===e.to||by.get(e.from).anchor||!Number.isFinite(e.capacity)||e.capacity<=0||!Number.isFinite(e.share??1)||(e.share??1)<=0)throw Error("invalid support");
  ids.add(e.id);out.get(e.from).push({...e,share:e.share??1});incoming.set(e.to,incoming.get(e.to)+1);
 }
 // Topological order, source/load-bearing components first, foundations last.
 const queue=[...by.keys()].filter(k=>incoming.get(k)===0),order=[];
 for(let i=0;i<queue.length;i++){const k=queue[i];order.push(k);for(const e of out.get(k)){const n=incoming.get(e.to)-1;incoming.set(e.to,n);if(!n)queue.push(e.to)}}
 if(order.length!==nodes.length)throw Error("support links must form a DAG");
 const destroyed=new Set(removed),broken=new Set(),rounds=[];
 if([...destroyed].some(k=>!by.has(k)))throw Error("unknown removed node");
 let loads={},forces={},supported=new Set();
 for(let round=0;round<maxRounds;round++){
  supported=new Set();
  for(let i=order.length-1;i>=0;i--){const k=order[i];if(destroyed.has(k))continue;
   if(by.get(k).anchor||out.get(k).some(e=>!broken.has(e.id)&&supported.has(e.to)))supported.add(k);
  }
  const falling=order.filter(k=>!destroyed.has(k)&&!supported.has(k));
  const loadMap=new Map(order.filter(k=>supported.has(k)).map(k=>[k,by.get(k).mass])),forceMap=new Map(),failed=[];
  for(const k of order){
   if(!supported.has(k)||by.get(k).anchor)continue;
   const supports=out.get(k).filter(e=>!broken.has(e.id)&&supported.has(e.to));
   const total=supports.reduce((s,e)=>s+e.share,0);
   for(const e of supports){const force=loadMap.get(k)*(e.share/total);forceMap.set(e.id,force);loadMap.set(e.to,loadMap.get(e.to)+force);if(force>e.capacity+1e-9)failed.push(e.id);}
  }
  loads=Object.fromEntries(loadMap);forces=Object.fromEntries(forceMap);
  if(!falling.length&&!failed.length)return {status:"stable",destroyed:[...destroyed],broken:[...broken],supported:[...supported],loads,forces,rounds};
  for(const k of falling)destroyed.add(k);
  for(const k of failed)broken.add(k);
  rounds.push({falling,failed});
 }
 return {status:"budget",destroyed:[...destroyed],broken:[...broken],rounds};
}
