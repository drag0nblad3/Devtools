import {writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {dispatchGenerators} from "../lib/fuel-conversion.mjs";
import {dispatchUtility} from "../lib/utility-network.mjs";
import {gateServiceWork} from "../lib/service-work-gating.mjs";
import {trackUtilityOutages} from "../lib/utility-outages.mjs";
import {settleUtilityBills} from "../lib/utility-billing.mjs";
import {advanceApprenticeships} from "../lib/apprenticeship-contracts.mjs";
import {settleTreasury} from "../lib/treasury-transfers.mjs";
import {clearLocalMarket} from "../lib/local-market-clearing.mjs";
import {settleProjectFinance} from "../lib/public-project-finance.mjs";
import {updateEnterprisePerformance} from "../lib/enterprise-performance.mjs";
import {distributeDividends} from "../lib/dividend-distribution.mjs";
import {evaluateInvestmentScenarios} from "../lib/investment-scenarios.mjs";
import {deteriorateAssets} from "../lib/asset-deterioration.mjs";
import {performMaintenance} from "../lib/maintenance-work.mjs";
import {consumeEssentials} from "../lib/essential-consumption.mjs";

// A deliberately small, stylized two-district industrial economy. Decisions
// use observed shortages/affordability; generation, goods and money reconcile.
export function simulateUtilityDevelopment({ticks=160,seed=17,invest=true,training=true,maintenance=true}={}){
 if(!Number.isSafeInteger(ticks)||ticks<1||ticks>1000||!Number.isSafeInteger(seed)||![invest,training,maintenance].every(x=>typeof x==="boolean"))throw Error("invalid utility example");
 let rng=seed>>>0;const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
 const people=Array.from({length:8},(_,i)=>({id:"h"+i,hours:0,skills:i<2?["industry"]:[]}));
 let trainees=people,contracts=[],outages=[],projects=[],performance=[];
 let accounts=[{id:"power",cash:180,reserve:10,goods:[{id:"fuel",quantity:18}]},{id:"mill",cash:180,reserve:10,goods:[{id:"grain",quantity:24},{id:"food",quantity:16}]},{id:"town",cash:100,reserve:20,goods:[]},{id:"builders",cash:0,goods:[]},...people.map(p=>({id:p.id,cash:30,reserve:0,goods:[{id:"food",quantity:2}]}))];
 const asset=(id,capacity)=>({id,age:0,condition:1,baseWear:.007,useWear:.008,weatherWear:0,failureThreshold:.2,operatingThreshold:.7,capacity,level:1});
 let line=asset("line",6),generationCapacity=4,pending=null,serial=0,seenShortage=0,priorUnmet=0;
 const qty=(a,g)=>a.goods.find(x=>x.id===g)?.quantity??0,account=id=>accounts.find(a=>a.id===id);
 function credit(id,g,n){const a=account(id),row=a.goods.find(x=>x.id===g);if(row)row.quantity+=n;else a.goods.push({id:g,quantity:n})}
 function cashResult(r){for(const a of r.accounts)account(a.id).cash=a.cash}
 const sumCash=()=>accounts.reduce((s,a)=>s+a.cash,0)+projects.reduce((s,p)=>s+p.escrow,0);
 const total=g=>accounts.reduce((s,a)=>s+qty(a,g),0);
 const initial={cash:sumCash(),fuel:total("fuel"),grain:total("grain"),food:total("food")},c={fuelAdded:0,fuelUsed:0,grainAdded:0,grainUsed:0,foodMade:0,foodUsed:0,generated:0,served:0,unused:0,unmetPower:0,unpaidBills:0,wages:0,taxes:0,dividends:0,trained:0,capitalPaid:0,expansions:0,repairs:0,unmetFood:0,outages:0},timeline=[];
 const program={id:"school",skill:"industry",units:3,hours:1,teacher:1,materials:[{id:"grain",quantity:1}]};
 function finance(actions){const r=settleProjectFinance({accounts,projects,actions});cashResult(r);projects=r.projects;return r.receipts}
 for(let tick=1;tick<=ticks;tick++){
  // Seasonal source additions are explicit and bounded by storage.
  const fuel=Math.min(24-qty(account("power"),"fuel"),Math.floor((tick>=45&&tick<=55?1:7)*(.85+.3*random())));
  const grain=Math.min(36-qty(account("mill"),"grain"),Math.floor(12*(.85+.3*random())));
  credit("power","fuel",fuel);credit("mill","grain",grain);c.fuelAdded+=fuel;c.grainAdded+=grain;
  line=deteriorateAssets({assets:[line],exposure:[{use:1,weather:0,shock:tick===70?.75:0}]}).assets[0];
  if(maintenance&&line.condition<.65&&qty(account("mill"),"grain")>=1){const a=account("mill"),r=performMaintenance({assets:[line],inventory:a.goods,orders:[{id:"repair",asset:"line",kind:"repair",remaining:1,labor:1,gain:.3,materials:[{id:"grain",quantity:1}]}],labor:1});line=r.assets[0];a.goods=r.inventory;c.grainUsed+=r.used;c.repairs+=r.used}
  // Investment uses sustained observed shortage and an explicit projected
  // cash-flow scenario, with construction delay and actual funded payment.
  if(pending&&tick>=pending.finish){
   const r=finance([{id:"pay"+tick,kind:"pay",project:pending.id,payee:"builders",amount:pending.cost,approved:true},{id:"close"+tick,kind:"close",project:pending.id,approved:true}]);
   if(r[0].status!=="paid"||r[1].status!=="closed_refunded")throw Error("project settlement");
   c.capitalPaid+=r[0].paid;c.expansions++;
   if(pending.kind==="generation")generationCapacity+=2;else line.capacity+=3;
   pending=null;
  }
  if(invest&&!pending&&seenShortage>=3&&c.expansions<3){
   const kind=generationCapacity*2<=line.capacity+2?"generation":"line",cost=kind==="generation"?24:18;
   const estimate=evaluateInvestmentScenarios({cash:account("town").cash,reserve:20,discount:.02,projects:[{id:kind,capital:cost,scenarios:[{id:"low",weight:1,flows:[2,2,2,2,2,2,2,2]},{id:"high",weight:3,flows:[7,7,7,7,7,7,7,7]}]}]}).ranked[0];
   if(estimate.liquid&&estimate.expected>0){const id="project"+serial++;const r=finance([{id:"fund"+tick,kind:"fund",project:id,sponsor:"town",budget:cost,approved:true}]);if(r[0].status==="funded"){pending={id,kind,cost,finish:tick+3};seenShortage=0}}
  }
  // Local apprentices enroll when the preceding period showed unfilled
  // industrial demand. Teaching competes for actual grain and time.
  trainees=trainees.map(p=>({...p,hours:3}));
  if(training){
   const actions=[];const active=contracts.filter(x=>x.state==="active");
   if(priorUnmet>0&&!active.length){const p=trainees.find(p=>!p.skills.includes("industry"));if(p)actions.push({id:"enroll"+tick,kind:"enroll",contract:"course"+serial++,person:p.id,program:"school",consents:true})}
   for(const x of active)actions.push({id:"study"+x.id,kind:"study",contract:x.id,units:1});
   const a=account("mill"),r=advanceApprenticeships({people:trainees,contracts,programs:[program],inventory:a.goods,teacherHours:1,actions});trainees=r.people;contracts=r.contracts;a.goods=r.inventory;c.grainUsed+=r.used;c.trained+=r.graduated.length;
  }
  const skilled=trainees.filter(p=>p.skills.includes("industry")),labor=skilled.reduce((s,p)=>s+p.hours,0);
  // Manual work uses two hours/batch. Powered production is more productive,
  // but depends on a finite shared utility and actual labor and materials.
  const a=account("mill"),desired=Math.max(0,Math.min(8,Math.ceil((32-qty(a,"food"))/4)));
  const powerDemand=desired*2,gen=dispatchGenerators({inventory:account("power").goods,generators:[{id:"plant",fuel:"fuel",fuelPerBatch:1,energyPerBatch:2,capacity:generationCapacity}],demand:powerDemand+2});
  account("power").goods=gen.inventory;c.fuelUsed+=gen.receipts[0].fuel;c.generated+=gen.energy;
  const linkCapacity=Math.floor(line.capacity*Math.max(0,Math.min(1,(line.condition-.2)/.5)));
  const network=dispatchUtility({nodes:["plant","hub","district"],links:[{id:"main",from:"plant",to:"hub",capacity:linkCapacity+2},{id:"branch",from:"hub",to:"district",capacity:linkCapacity}],sources:[{id:"plant",node:"plant",capacity:gen.energy}],loads:[{id:"town",node:"hub",demand:2,priority:2},{id:"mill",node:"district",demand:powerDemand,priority:1}]});
  const power=network.loads.find(l=>l.id==="mill").served,townPower=network.loads.find(l=>l.id==="town").served;
  c.served+=power+townPower;c.unused+=gen.energy-power-townPower;c.unmetPower+=network.loads.reduce((s,l)=>s+l.unmet,0);
  const observed=trackUtilityOutages({records:outages,observations:network.loads.map(l=>({id:l.id,served:l.served,demand:l.served+l.unmet})),tick,failBelow:.5,recoverAbove:.9});outages=observed.records;c.outages+=observed.events.filter(e=>e.kind==="outage").length;
  seenShortage=power<powerDemand?seenShortage+1:0;
  const bills=settleUtilityBills({accounts,tariffs:[{id:"rate",provider:"power",price:1}],deliveries:[{id:"mill"+tick,consumer:"mill",tariff:"rate",quantity:power},{id:"town"+tick,consumer:"town",tariff:"rate",quantity:townPower}]});cashResult(bills);c.unpaidBills+=bills.receipts.reduce((s,r)=>s+r.arrears,0);
  // Budgeted wages are an explicit shared resource, not free labor.
  const work=gateServiceWork({resources:[{id:"energy",quantity:power},{id:"labor",quantity:labor},{id:"grain",quantity:qty(a,"grain")},{id:"wage",quantity:Math.max(0,a.cash-(a.reserve??0))}],orders:[{id:"powered",batches:desired,priority:2,requires:[{id:"energy",quantity:2},{id:"labor",quantity:1},{id:"grain",quantity:2},{id:"wage",quantity:1}]},{id:"manual",batches:Math.max(0,desired),priority:1,requires:[{id:"labor",quantity:2},{id:"grain",quantity:2},{id:"wage",quantity:2}]}]});
  const p=work.receipts[0].batches,m=Math.min(work.receipts[1].batches,desired-p),hours=p+2*m,used=2*(p+m),made=4*p+2*m;
  credit("mill","grain",-used);credit("mill","food",made);c.grainUsed+=used;c.foodMade+=made;
  let left=hours;const wages=[];for(const person of [...skilled].sort((a,b)=>(Number(a.id.slice(1))+tick)%8-(Number(b.id.slice(1))+tick)%8)){const h=Math.min(left,person.hours);left-=h;if(h)wages.push({id:"w"+person.id,from:"mill",to:person.id,amount:h})}
  const wage=settleTreasury({accounts,obligations:wages});cashResult(wage);const paid=wage.receipts.reduce((s,r)=>s+r.paid,0);c.wages+=paid;
  const orders=[{id:"s",actor:"mill",good:"food",kind:"sell",quantity:qty(a,"food"),price:2},...people.map(p=>({id:p.id,actor:p.id,good:"food",kind:"buy",quantity:Math.max(0,4-qty(account(p.id),"food")),price:2}))];
  const market=clearLocalMarket({accounts,orders,contacts:people.map(p=>({buyer:p.id,seller:"mill"}))});accounts=market.accounts;
  const revenue=market.receipts.reduce((s,r)=>s+r.cost,0),sold=market.receipts.reduce((s,r)=>s+r.quantity,0),requested=orders.slice(1).reduce((s,o)=>s+o.quantity,0);
  priorUnmet=Math.max(0,requested-sold)+Math.max(0,desired-p-m);
  const perf=updateEnterprisePerformance({records:performance,observations:[{id:"mill",revenue,expense:paid+bills.receipts[0].paid,unfilled:priorUnmet,utilization:desired?(p+m)/desired:0}],tick});performance=perf.records;
  // Town receives an explicit levy on realized sales. Owner distributions
  // recycle working capital, including utility provider and builders' receipts.
  const tax=settleTreasury({accounts,obligations:[{id:"tax",from:"mill",to:"town",amount:Math.floor(revenue/8),partial:true}]});cashResult(tax);c.taxes+=tax.receipts[0].paid;
  const owners=people.map(p=>p.id);
  const dividends=distributeDividends({accounts,holdings:["mill","power","builders"].flatMap(firm=>owners.map(owner=>({firm,owner,shares:1}))),orders:["mill","power","builders"].map(firm=>({id:firm,firm,amount:Math.max(0,account(firm).cash-(firm==="builders"?0:60)),approved:true}))});cashResult(dividends);c.dividends+=dividends.receipts.reduce((s,r)=>s+r.paid,0);
  let coverage=0;for(const p of people){const a=account(p.id),r=consumeEssentials({population:1,inventory:a.goods,needs:[{id:"food",good:"food",perPerson:2}]});a.goods=r.inventory;c.foodUsed+=r.receipts[0].used;c.unmetFood+=r.receipts[0].unmet;coverage+=r.minimum}
  const residuals={cash:initial.cash-sumCash(),fuel:initial.fuel+c.fuelAdded-c.fuelUsed-total("fuel"),grain:initial.grain+c.grainAdded-c.grainUsed-total("grain"),food:initial.food+c.foodMade-c.foodUsed-total("food"),energy:c.generated-c.served-c.unused};
  if(Object.values(residuals).some(n=>n!==0))throw Error("accounting mismatch "+tick+":"+JSON.stringify(residuals));
  timeline.push({tick,coverage:coverage/people.length,skilled:skilled.length,powered:p,manual:m,generationCapacity,lineCapacity:line.capacity,lineCondition:line.condition,power,unmet:powerDemand-power,escrow:projects.reduce((s,p)=>s+p.escrow,0),residuals});
 }
 return {seed,ticks,invest,training,maintenance,timeline,summary:{...c,skilled:trainees.filter(p=>p.skills.includes("industry")).length,generationCapacity,lineCapacity:line.capacity,meanCoverage:timeline.reduce((s,t)=>s+t.coverage,0)/ticks,cash:sumCash(),residuals:timeline.at(-1).residuals}};
}
if(process.argv[2]&&process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const result={development:simulateUtilityDevelopment(),noInvestment:simulateUtilityDevelopment({invest:false}),noTraining:simulateUtilityDevelopment({training:false}),neglect:simulateUtilityDevelopment({maintenance:false})};writeFileSync(process.argv[2],JSON.stringify(result,null,2));console.log(JSON.stringify(Object.fromEntries(Object.entries(result).map(([k,v])=>[k,v.summary]))));}
