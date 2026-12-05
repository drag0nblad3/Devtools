import {planDetailTransitions} from "../lib/detail-transition-policy.mjs";
import {transitionRegion} from "../lib/region-detail-transaction.mjs";
import {allocatePopulationQuantities} from "../lib/weighted-population-allocation.mjs";
import {aggregateIndividuals} from "../lib/aggregate-detail-transfer.mjs";
export function runAdvancedRegionalCycle({ticks=500,regions=12,count=40,budget=128}={}){
 if(![ticks,regions,count,budget].every(n=>Number.isSafeInteger(n)&&n>0)||ticks>5000||regions>100||count>1000||budget<regions||ticks*regions*count>5000000)throw Error("invalid workload");
 let world=Array.from({length:regions},(_,i)=>({id:"region-"+i,revision:0,changedAt:0,mode:"aggregate",totals:{food:count*7+i},roster:Array.from({length:count},(_,j)=>({id:"r"+i+"-unit-"+j,pinned:j===0,weights:{food:j+1}})),records:[{id:"r"+i+"-unit-0",values:{food:2}}]}));
 const initial=world.reduce((s,r)=>s+r.totals.food,0);let transitions=0,peakIndividuals=regions,individualTicks=0;
 for(let now=1;now<=ticks;now++){
  const focus=Math.floor(now/5)%regions;
  const rows=world.map((r,i)=>({id:r.id,count:r.roster.length,pinned:1,revision:r.revision,changedAt:r.changedAt,mode:r.mode,importance:i===focus?10:0,cooldown:2,enter:5,exit:3}));
  const plan=planDetailTransitions({regions:rows,now,individualBudget:budget,maxChanges:regions});
  if(plan.status!=="complete")throw Error("budget failure");
  const index=new Map(world.map((r,i)=>[r.id,i]));
  for(const proposal of plan.changes){const i=index.get(proposal.id),result=transitionRegion({region:world[i],proposal,now,allocate:allocatePopulationQuantities,aggregate:aggregateIndividuals});if(result.status!=="committed")throw Error("transition failure "+result.status);world[i]=result.region;transitions++}
  const actual=world.reduce((s,r)=>s+r.records.length,0);if(actual!==plan.spent||actual>budget)throw Error("budget reconciliation failed");
  peakIndividuals=Math.max(peakIndividuals,actual);individualTicks+=actual;
  for(const r of world){if(r.records.find(v=>v.id===r.roster[0].id)?.values.food!==2)throw Error("pinned identity lost");if(r.mode==="individual"&&aggregateIndividuals(r.records,["food"]).totals.food!==r.totals.food)throw Error("conservation failure")}
  if(world.reduce((s,r)=>s+r.totals.food,0)!==initial)throw Error("global conservation failure");
 }
 return {ticks,regions,count,budget,transitions,initialFood:initial,finalFood:world.reduce((s,r)=>s+r.totals.food,0),peakIndividuals,individualTicks,fullDetailTicks:ticks*regions*count};
}
