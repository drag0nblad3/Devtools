import {migrateRegionMember} from "../lib/region-member-migration.mjs";
import {transitionRegion} from "../lib/region-detail-transaction.mjs";
import {allocatePopulationQuantities} from "../lib/weighted-population-allocation.mjs";
import {aggregateIndividuals} from "../lib/aggregate-detail-transfer.mjs";
export function runMigrationCycle(ticks=200){
 if(!Number.isSafeInteger(ticks)||ticks<1||ticks>1000)throw Error("invalid ticks");
 const allocate=allocatePopulationQuantities,aggregate=aggregateIndividuals;
 let a={id:"a",mode:"aggregate",revision:0,changedAt:0,totals:{food:30},roster:[{id:"hero",pinned:true,weights:{food:1}},{id:"a-local",pinned:false,weights:{food:1}}],records:[{id:"hero",values:{food:5}}]};
 let b={id:"b",mode:"aggregate",revision:0,changedAt:0,totals:{food:20},roster:[{id:"b-local",pinned:false,weights:{food:1}}],records:[]};
 let transfers=0;
 for(let now=1;now<=ticks;now++){
  const target=now%2===1?b:a,source=now%2===1?a:b;
  const promote=transitionRegion({region:target,proposal:{id:target.id,from:"aggregate",to:"individual",expectedRevision:target.revision,delta:1},now,allocate,aggregate});
  if(promote.status!=="committed")throw Error("promote");
  const move=migrateRegionMember({from:source,to:promote.region,memberId:"hero",fromRevision:source.revision,toRevision:promote.region.revision,authorize:()=>true});
  if(move.status!=="committed")throw Error("move "+move.status);
  const demote=transitionRegion({region:move.to,proposal:{id:target.id,from:"individual",to:"aggregate",expectedRevision:move.to.revision,delta:-1},now,allocate,aggregate});
  if(demote.status!=="committed")throw Error("demote");
  if(now%2===1){a=move.from;b=demote.region}else{b=move.from;a=demote.region}
  const members=[...a.roster,...b.roster],records=[...a.records,...b.records];
  if(a.totals.food+b.totals.food!==50||members.length!==3||new Set(members.map(m=>m.id)).size!==3||records.length!==1||records[0].id!=="hero"||records[0].values.food!==5)throw Error("conservation");
  transfers++;
 }
 return {ticks,transfers,a,b,total:a.totals.food+b.totals.food};
}
