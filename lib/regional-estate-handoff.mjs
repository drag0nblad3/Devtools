import {commitRegionalLifeLedger} from "./regional-life-ledger.mjs";
import {applyRegionLifeEvent} from "./region-life-event.mjs";
import {migrateRegionMember} from "./region-member-migration.mjs";
import {distributeEstates} from "./estate-distribution.mjs";
// Optional composition: death removes living stock and credits a separate estate.
export function commitRegionalDeathEstate({state,regionId,event,expectedRevision,authorize}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
 if(!state||!state.world||!Array.isArray(state.households)||!Array.isArray(state.estates)||state.households.length>100000||state.estates.length>100000||event?.kind!=="death"||!id(event.id)||!id(event.memberId)||typeof authorize!=="function")throw Error("invalid estate handoff");
 if(state.world.revision!==expectedRevision)return {status:"stale"};
 const living=new Set(state.world.regions.flatMap(r=>r.roster.map(m=>m.id))),members=new Set(),households=new Set(),estateIds=new Set();
 for(const h of state.households){if(!id(h?.id)||households.has(h.id)||!Array.isArray(h.members)||h.members.length>10000)throw Error("invalid household");households.add(h.id);for(const m of h.members){if(!living.has(m)||members.has(m))throw Error("invalid household membership");members.add(m)}}
 for(const e of state.estates){if(!id(e?.id)||estateIds.has(e.id))throw Error("invalid estate id");estateIds.add(e.id)}
 const estateId="estate:"+event.id;if(!id(estateId)||estateIds.has(estateId)||estateIds.size>=100000)return {status:"estate_conflict"};
 const result=commitRegionalLifeLedger({world:state.world,regionId,event,expectedRevision,authorize,apply:args=>applyRegionLifeEvent({...args,migrate:migrateRegionMember})});
 if(result.status!=="committed")return {status:result.status};
 const estate={id:estateId,memberId:event.memberId,cleared:false,distributed:false,goods:Object.entries(result.receipt.quantities).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([id,quantity])=>({id,quantity}))};
 return {status:"committed",state:{...structuredClone(state),world:result.world,households:state.households.map(h=>({...structuredClone(h),members:h.members.filter(m=>m!==event.memberId)})),estates:[...structuredClone(state.estates),estate]},receipt:{...result.receipt,estate:estateId}};
}
// Existing estate distribution remains authoritative for the estate subledger.
// Caller must publish allocations and cleared status together with heir balances.
export function proposeEstateDistribution({estates,distribution}){
 return distributeEstates({estates,distributions:[distribution]});
}
