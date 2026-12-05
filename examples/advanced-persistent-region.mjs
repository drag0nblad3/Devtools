import {SimulationSession} from "../lib/checkpoint.mjs";
import {transitionRegion} from "../lib/region-detail-transaction.mjs";
import {allocatePopulationQuantities} from "../lib/weighted-population-allocation.mjs";
import {aggregateIndividuals} from "../lib/aggregate-detail-transfer.mjs";
import {updateRegionStock} from "../lib/region-stock-update.mjs";
const allocate=allocatePopulationQuantities,aggregate=aggregateIndividuals;
export function createRegionalAdapter(ticks=250){
 if(!Number.isSafeInteger(ticks)||ticks<1||ticks>5000)throw Error("invalid horizon");
 return {id:"advanced-persistent-region",version:1,create:()=>({horizon:ticks,tick:0,produced:0,consumed:0,transitions:0,region:{id:"settlement",mode:"aggregate",revision:0,changedAt:0,totals:{food:100},roster:Array.from({length:20},(_,i)=>({id:"unit-"+i,pinned:i===0,weights:{food:i+1}})),records:[{id:"unit-0",values:{food:5}}]}}),
 done:s=>s.tick>=s.horizon,
 invariant:s=>{
  if(s.horizon!==ticks||!Number.isSafeInteger(s.tick)||s.tick<0||s.tick>ticks||!Number.isSafeInteger(s.produced)||s.produced<0||!Number.isSafeInteger(s.consumed)||s.consumed<0||!Number.isSafeInteger(s.transitions)||s.transitions<0||s.region.totals.food!==100+s.produced-s.consumed)return false;
  const r=s.region,ids=new Set(r.roster.map(x=>x.id));if(ids.size!==20||r.roster.filter(x=>x.pinned).length!==1||r.roster[0].id!=="unit-0"||!r.roster[0].pinned||r.records.some(x=>!ids.has(x.id))||new Set(r.records.map(x=>x.id)).size!==r.records.length)return false;
  const p=r.records.find(x=>x.id==="unit-0");if(p?.values.food!==5)return false;
  return r.mode==="aggregate"?r.records.length===1&&r.totals.food>=5:r.mode==="individual"&&r.records.length===20&&aggregate(r.records,["food"]).totals.food===r.totals.food;
 },
 step:(s,rng)=>{
  const now=s.tick+1,produced=1+rng.int(5),consumed=Math.min(2,s.region.totals.food-5+produced);
  const update=updateRegionStock({region:s.region,key:"food",delta:produced-consumed,expectedRevision:s.region.revision,allocate,aggregate});
  if(update.status!=="committed")throw Error("stock "+update.status);
  s.region=update.region;s.produced+=produced;s.consumed+=consumed;s.tick=now;
  if(now%10===0){const r=s.region,to=r.mode==="aggregate"?"individual":"aggregate",result=transitionRegion({region:r,proposal:{id:r.id,from:r.mode,to,expectedRevision:r.revision,delta:to==="individual"?19:-19},now,allocate,aggregate});if(result.status!=="committed")throw Error("transition "+result.status);s.region=result.region;s.transitions++}
  return s;
 }};
}
export function runPersistentRegion({ticks=250,seed=17,split=100}={}){
 if(!Number.isSafeInteger(split)||split<1||split>ticks)throw Error("invalid split");
 const adapter=createRegionalAdapter(ticks),first=new SimulationSession(adapter,seed);
 first.advance(split);const checkpoint=first.checkpoint(),restored=new SimulationSession(adapter,seed,checkpoint);
 if(split<ticks)restored.advance(ticks-split);
 const direct=new SimulationSession(adapter,seed);direct.advance(ticks);
 return {restored:restored.view(),direct:direct.view(),checkpoint};
}
