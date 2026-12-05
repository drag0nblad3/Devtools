// Bounded search for resource-positive repeatable sequences in an abstract
// monotonic resource system. No cooldowns, caps, hidden state or timing.
export function findResourceLoops({resources,actions,initial,maxDepth=8,maxStates=50000,maxChecks=1000000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(resources)||!resources.length||resources.length>64||!Array.isArray(actions)||actions.length>10000||!Array.isArray(initial)||initial.length!==resources.length||!initial.every(q)||![maxDepth,maxStates,maxChecks].every(q)||!maxStates||maxDepth>100)throw Error("invalid loop audit");
 const ids=new Set();for(const id of resources){if(!t(id)||ids.has(id))throw Error("invalid resource");ids.add(id)}ids.clear();
 for(const a of actions){if(!a||!t(a.id)||ids.has(a.id)||!Array.isArray(a.cost)||!Array.isArray(a.gain)||a.cost.length!==resources.length||a.gain.length!==resources.length||!a.cost.every(q)||!a.gain.every(q))throw Error("invalid action");ids.add(a.id)}
 const queue=[{stock:initial.slice(),path:[]}],visited=new Set([JSON.stringify(initial)]);let checks=0,truncated=false;
 for(let i=0;i<queue.length;i++){
  const x=queue[i];if(x.path.length>=maxDepth){truncated=true;continue}
  for(const a of actions){if(checks>=maxChecks)return {status:"budget",witness:null,checks,states:visited.size};checks++;if(a.cost.some((n,j)=>n>x.stock[j]))continue;
   const next=x.stock.map((n,j)=>n-a.cost[j]+a.gain[j]);if(!next.every(q))throw Error("resource overflow");const path=x.path.concat(a.id);
   if(next.every((n,j)=>n>=initial[j])&&next.some((n,j)=>n>initial[j]))return {status:"witness",witness:{actions:path,initial:initial.slice(),final:next,gain:next.map((n,j)=>n-initial[j])},checks,states:visited.size};
   const key=JSON.stringify(next);if(visited.has(key))continue;if(visited.size>=maxStates)return {status:"budget",witness:null,checks,states:visited.size};visited.add(key);queue.push({stock:next,path});
  }
 }
 return {status:truncated?"depth_limit":"no_witness",witness:null,checks,states:visited.size};
}
