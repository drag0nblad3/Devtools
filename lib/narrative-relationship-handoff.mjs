import {planNarrativeConsequences} from "./narrative-consequences.mjs";
import {updateRelationships} from "./relationship-history.mjs";
import {scoreObservedMotives} from "./observed-motive-ranking.mjs";
// Explicit narrow relationship effect adapter; no automatic quest grants.
export function applyObservedRelationshipEvent({state,event,templates,known,tick,expectedRevision,authorize}){
 if(!state||!Number.isSafeInteger(state.revision)||state.revision<0||!Array.isArray(state.relationships)||!Array.isArray(state.receipts)||state.receipts.length>100000||new Set(state.receipts).size!==state.receipts.length||!Number.isSafeInteger(tick)||tick<0||typeof authorize!=="function")throw Error("invalid relationship handoff");
 if(state.revision!==expectedRevision)return {status:"stale"};
 const plan=planNarrativeConsequences({event,templates,known,alreadyApplied:state.receipts});
 if(plan.status!=="complete")return {status:plan.status};
 if(!plan.receipts.length)return {status:"unchanged"};
 if(state.revision===Number.MAX_SAFE_INTEGER||state.receipts.length+plan.receipts.length>100000)return {status:"history_limit"};
 const events=[];
 for(const [index,i] of plan.intents.entries()){
  if(i.op!=="relationship")return {status:"unsupported"};
  if(authorize(structuredClone(i))!==true)return {status:"unauthorized"};
  const a=i.args;events.push({id:JSON.stringify([i.receipt,index]),from:i.actor,to:a.to,trust:a.trust,affinity:a.affinity,weight:a.weight});
 }
 const result=updateRelationships({relationships:state.relationships,events,tick});
 if(result.receipts.some(r=>r.status!=="updated"))return {status:"rejected"};
 return {status:"committed",state:{revision:state.revision+1,relationships:result.relationships,receipts:[...state.receipts,...plan.receipts]},receipts:plan.receipts};
}
export function rankObservedOffers({state,...query}){return scoreObservedMotives({...query,relationships:state.relationships})}
