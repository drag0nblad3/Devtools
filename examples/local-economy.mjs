import {writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {planHouseholdDemand} from "../lib/household-demand.mjs";
import {matchLaborMarket} from "../lib/labor-market.mjs";
import {settleTreasury} from "../lib/treasury-transfers.mjs";
import {clearLocalMarket} from "../lib/local-market-clearing.mjs";
import {advanceProductionJobs} from "../lib/production-jobs.mjs";
import {adjustLocalPrices} from "../lib/local-price-adjustment.mjs";
import {assessTaxes} from "../lib/tax-assessment.mjs";
import {consumeEssentials} from "../lib/essential-consumption.mjs";
import {distributeDividends} from "../lib/dividend-distribution.mjs";
import {accumulateHistory} from "../lib/historical-aggregates.mjs";

// Small deterministic household/firm economy. Two districts have separate
// posted prices and observed contacts. Labor and grain constrain delayed output.
// Cash conservation is exact; recipe conversion and consumption are explicit.
export function simulateLocalEconomy({weeks=260,connected=true,dividends=true,seed=17}={}){
 if(!Number.isSafeInteger(weeks)||weeks<1||weeks>2000||typeof connected!=="boolean"||typeof dividends!=="boolean"||!Number.isSafeInteger(seed))throw Error("invalid local economy");
 let rng=seed>>>0;const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
 let accounts=[],districts=[],households=[];
 for(let d=0;d<2;d++){
  const id="d"+d,mill=id+"-mill",treasury=id+"-town";
  accounts.push({id:mill,cash:300,reserve:10,goods:[{id:"grain",quantity:20},{id:"food",quantity:20}]},{id:treasury,cash:100,goods:[]});
  districts.push({id,mill,treasury,jobs:[],price:{id:"food",price:3,min:2,max:12,requested:0,sold:0,stock:20,target:12},serial:0,priorDemand:12});
  for(let i=0;i<6;i++){const h=id+"-h"+i;households.push({id:h,district:id,people:2,reserve:4,price:3});accounts.push({id:h,cash:30,goods:[{id:"food",quantity:4}]})}
 }
 const account=id=>accounts.find(a=>a.id===id),quantity=(a,id)=>a.goods.find(g=>g.id===id)?.quantity??0;
 const goods=(id)=>accounts.reduce((s,a)=>s+quantity(a,id),0);
 const initial={cash:accounts.reduce((s,a)=>s+a.cash,0),grain:goods("grain"),food:goods("food")};
 const sums={grainHarvest:0,grainUsed:0,foodProduced:0,foodConsumed:0,wages:0,taxes:0,aid:0,dividends:0,traded:0,unmet:0,starts:0};
 let buckets=[],timeline=[];
 function applyCash(result){for(const a of result.accounts)account(a.id).cash=a.cash}
 for(let week=1;week<=weeks;week++){
  // Explicit exogenous renewable grain source; constrained local harvest shock.
  for(const d of districts){const a=account(d.mill),harvest=Math.min(Math.max(0,24-quantity(a,"grain")),Math.floor((week>=40&&week<60&&d.id==="d0"?1:12)*(.8+.4*random())));a.goods.find(g=>g.id==="grain").quantity+=harvest;sums.grainHarvest+=harvest;
   // Complete earlier jobs before new labor decisions. Stations finishing
   // this tick remain unavailable until the next dispatch tick.
   const old=d.jobs;const done=advanceProductionJobs({inventory:a.goods,jobs:old,orders:[],stations:[{id:"mill",hours:6}],tick:week});a.goods=done.inventory;d.jobs=done.jobs;
   for(const j of old)if(done.completed.includes(j.id))sums.foodProduced+=j.outputs[0].quantity;
   d.finished=done.completed.length>0;
  }
  const offers=[],employers=[],workers=households.map(h=>({id:h.id,hours:2,minWage:2,skills:["mill"]}));
  for(const d of districts){
   const a=account(d.mill),canStart=!d.jobs.length&&!d.finished&&quantity(a,"grain")>=8&&quantity(a,"food")<Math.max(16,d.priorDemand*2);
   employers.push({id:d.mill,budget:Math.max(0,a.cash-(a.reserve??0)),hours:canStart?6:0});
   for(const h of households.filter(h=>h.district===d.id))offers.push({id:d.mill+":"+h.id,worker:h.id,employer:d.mill,hours:2,wage:3,requires:["mill"],preference:(week+Number(h.id.at(-1)))%6});
  }
  const labor=matchLaborMarket({workers,employers,offers});const pay=[];
  for(const d of districts){
   const contracts=labor.contracts.filter(c=>c.employer===d.mill),hours=contracts.reduce((s,c)=>s+c.hours,0);
   if(hours<6)continue;
   const a=account(d.mill),result=advanceProductionJobs({inventory:a.goods,jobs:d.jobs,orders:[{id:d.id+"-"+d.serial++,station:"mill",duration:1,hours:6,inputs:[{id:"grain",quantity:8}],outputs:[{id:"food",quantity:24}]}],stations:[{id:"mill",hours}],tick:week});
   a.goods=result.inventory;d.jobs=result.jobs;
   if(result.starts){sums.starts++;sums.grainUsed+=8;for(const c of contracts)pay.push({id:c.id,from:c.employer,to:c.worker,amount:c.payment,priority:10})}
  }
  const wages=settleTreasury({accounts,obligations:pay});applyCash(wages);sums.wages+=wages.receipts.reduce((s,r)=>s+r.paid,0);
  const income=new Map();for(const r of wages.receipts)income.set(r.to,(income.get(r.to)??0)+r.paid);
  const taxes=assessTaxes({bases:households.map(h=>({id:h.id,income:income.get(h.id)??0})),brackets:[{upTo:3,rateBps:0},{upTo:null,rateBps:5000}]});
  const tax=settleTreasury({accounts,obligations:taxes.map(t=>({id:t.id,from:t.id,to:districts.find(d=>d.id===households.find(h=>h.id===t.id).district).treasury,amount:t.assessed,partial:true}))});applyCash(tax);sums.taxes+=tax.receipts.reduce((s,r)=>s+r.paid,0);
  // Institutions provide bounded aid from existing funds, not cash creation.
  const aid=settleTreasury({accounts,obligations:households.filter(h=>account(h.id).cash<8).map(h=>({id:h.id,from:districts.find(d=>d.id===h.district).treasury,to:h.id,amount:8-account(h.id).cash,partial:true}))});applyCash(aid);sums.aid+=aid.receipts.reduce((s,r)=>s+r.paid,0);
  const orders=[],contacts=[];
  for(const d of districts)orders.push({id:d.mill,actor:d.mill,good:"food",kind:"sell",quantity:quantity(account(d.mill),"food"),price:d.price.price});
  for(const h of households){
   const a=account(h.id),local=districts.find(d=>d.id===h.district);
   // Household sees its local posted quote only, plus neighboring quotes
   // when connected. It does not inspect actual remote inventory.
   const visible=connected?districts:[local],best=Math.min(...visible.map(d=>d.price.price));
   const plan=planHouseholdDemand({cash:a.cash,reserve:h.reserve,inventory:a.goods,needs:[{id:"food",good:"food",target:4,priority:1,maxPrice:best+2}],prices:[{id:"food",price:best}]});
   for(const o of plan.orders)orders.push({id:h.id,actor:h.id,good:"food",kind:"buy",quantity:o.quantity,price:o.maxPrice});
   for(const d of visible)contacts.push({buyer:h.id,seller:d.mill});
  }
  const market=clearLocalMarket({accounts,orders,contacts});accounts=market.accounts;sums.traded+=market.receipts.reduce((s,r)=>s+r.quantity,0);
  // Explicit equal local household ownership; firms distribute only excess
  // cash beyond working capital, keeping wage funding available.
  if(dividends){const holdings=households.map(h=>({firm:districts.find(d=>d.id===h.district).mill,owner:h.id,shares:1})),orders=districts.map(d=>{const count=holdings.filter(h=>h.firm===d.mill).length;return {id:d.mill,firm:d.mill,amount:Math.floor(Math.max(0,account(d.mill).cash-80)/count)*count,approved:true}});const result=distributeDividends({accounts,holdings,orders});applyCash(result);sums.dividends+=result.receipts.reduce((s,r)=>s+r.paid,0)}
  for(const d of districts){
   const localOrders=orders.filter(o=>o.kind==="buy"&&households.find(h=>h.id===o.actor).district===d.id);
   const requested=localOrders.reduce((s,o)=>s+o.quantity,0),sold=market.receipts.filter(r=>localOrders.some(o=>o.id===r.buy)).reduce((s,r)=>s+r.quantity,0);
   d.priorDemand=requested;d.price=adjustLocalPrices({goods:[{...d.price,requested,sold,stock:quantity(account(d.mill),"food")}],response:.2})[0];
  }
  let coverage=0;
  for(const h of households){const a=account(h.id),r=consumeEssentials({population:h.people,inventory:a.goods,needs:[{id:"meal",good:"food",perPerson:1}]});a.goods=r.inventory;sums.foodConsumed+=r.receipts[0].used;sums.unmet+=r.receipts[0].unmet;coverage+=r.minimum}
  const sample={week,coverage:coverage/households.length,cash:accounts.reduce((s,a)=>s+a.cash,0),prices:districts.map(d=>d.price.price),food:goods("food"),grain:goods("grain"),jobs:districts.reduce((s,d)=>s+d.jobs.length,0)};
  timeline.push(sample);buckets=accumulateHistory({buckets,width:13,samples:[{id:"coverage",tick:week,value:sample.coverage},{id:"food",tick:week,value:sample.food}]}).buckets;
 }
 const cash=accounts.reduce((s,a)=>s+a.cash,0);
 return {seed,weeks,connected,dividends,timeline,buckets,summary:{...sums,cash,food:goods("food"),grain:goods("grain"),cashResidual:initial.cash-cash,grainResidual:initial.grain+sums.grainHarvest-sums.grainUsed-goods("grain"),foodResidual:initial.food+sums.foodProduced-sums.foodConsumed-goods("food"),meanCoverage:timeline.reduce((s,t)=>s+t.coverage,0)/weeks}};
}
if(process.argv[2]&&process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const result={connected:simulateLocalEconomy(),isolated:simulateLocalEconomy({connected:false}),retainedProfits:simulateLocalEconomy({dividends:false})};writeFileSync(process.argv[2],JSON.stringify(result,null,2));console.log(JSON.stringify({connected:result.connected.summary,isolated:result.isolated.summary,retainedProfits:result.retainedProfits.summary}));}
