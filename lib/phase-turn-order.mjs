// Explicit phase and initiative order; phase transitions are authoritative
// only after the consumer confirms completion. No automatic game actions.
export function advanceTurnOrder({actors,phases,state,commands,maxAdvances=100000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(actors)||!actors.length||actors.length>100000||!Array.isArray(phases)||!phases.length||phases.length>1000||!Array.isArray(commands)||commands.length>100000||!q(maxAdvances))throw Error("invalid turn order");
 const ids=new Set(),phaseIds=new Set(),seen=new Set();
 for(const a of actors){if(!a||!t(a.id)||ids.has(a.id)||!Number.isFinite(a.initiative)||typeof a.active!=="boolean")throw Error("invalid actor");ids.add(a.id)}
 for(const p of phases){if(!t(p)||phaseIds.has(p))throw Error("invalid phase");phaseIds.add(p)}
 // Round roster is frozen by caller; inactive actors are skipped. Reorder
 // initiative only between rounds with a new roster, not within this call.
 const order=[...actors].sort((a,b)=>b.initiative-a.initiative||(a.id<b.id?-1:1)),roster=order.filter(a=>a.active).map(a=>a.id),positions=new Map(roster.map((id,i)=>[id,i]));
 if(!state||!q(state.round)||!phaseIds.has(state.phase)||state.actor!==null&&!ids.has(state.actor)||!q(state.revision))throw Error("invalid cursor");
 let cursor={...state},receipts=[],used=0;
 for(const c of commands){
  if(!c||!t(c.id)||seen.has(c.id)||!q(c.expectedRevision)||typeof c.approved!=="boolean")throw Error("invalid advance");seen.add(c.id);let status;
  if(c.expectedRevision!==cursor.revision)status="stale";else if(!c.approved)status="blocked";else if(!roster.length)status="no_actors";else if(used>=maxAdvances)status="budget";else{
   let i=positions.get(cursor.actor),p=phases.indexOf(cursor.phase);
   if(i===undefined){const previous=order.findIndex(a=>a.id===cursor.actor);const next=order.slice(previous+1).find(a=>a.active);i=next?positions.get(next.id):0;if(!next&&cursor.actor!==null)cursor.round++;p=0}
   else if(p+1<phases.length)p++;else{p=0;i++;if(i===roster.length){i=0;cursor.round++}}
   if(!q(cursor.round)||!q(cursor.revision+1))throw Error("cursor overflow");cursor={round:cursor.round,actor:roster[i],phase:phases[p],revision:cursor.revision+1};used++;status="advanced"
  }
  receipts.push({id:c.id,status,state:{...cursor}})
 }
 return {state:cursor,receipts,used};
}
