import {writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {advanceDeliveryContracts} from "../lib/delivery-contracts.mjs";
import {dispatchFleet} from "../lib/fleet-dispatch.mjs";
import {assessCargoLoss} from "../lib/delivery-risk.mjs";
import {deteriorateAssets} from "../lib/asset-deterioration.mjs";
import {performMaintenance} from "../lib/maintenance-work.mjs";
import {deriveMachineCapacity} from "../lib/machine-capacity.mjs";
import {advanceProductionJobs} from "../lib/production-jobs.mjs";
import {interruptProduction} from "../lib/production-interruptions.mjs";
import {planCapitalExpansion} from "../lib/capital-expansion.mjs";
import {advanceConstruction} from "../lib/construction-projects.mjs";
import {settleTreasury} from "../lib/treasury-transfers.mjs";
import {commissionProjects} from "../lib/project-commissioning.mjs";

// Three local industrial businesses, fixed trading contacts, no teleporting
// cargo. Illustrative integer prices, fixed labor budgets and recipe ratios.
export function simulateIndustrialChain({ticks=160,seed=17,maintenance=true,expansion=true}={}){
 if(!Number.isSafeInteger(ticks)||ticks<1||ticks>1000||!Number.isSafeInteger(seed)||typeof maintenance!=="boolean"||typeof expansion!=="boolean")throw Error("invalid industrial example");
 let accounts=[
  {id:"mine",cash:180,reserve:10,goods:[{id:"ore",quantity:8},{id:"tool",quantity:8}]},
  {id:"smelt",cash:180,reserve:10,goods:[{id:"ore",quantity:4},{id:"metal",quantity:4}]},
  {id:"works",cash:180,reserve:10,goods:[{id:"metal",quantity:3},{id:"tool",quantity:4}]},
  {id:"builders",cash:0,reserve:0,goods:[]}
 ];
 const lane=[{id:"ore",from:"mine",to:"smelt",good:"ore",price:3,target:12},{id:"metal",from:"smelt",to:"works",good:"metal",price:4,target:9},{id:"tool",from:"works",to:"mine",good:"tool",price:6,target:8}];
 let vehicles=lane.map(l=>({id:l.id+"-cart",at:l.from,capacity:6,availableAt:0,tags:[l.id]})),contracts=[],shipments=[];
 const asset=(id,owner,baseWear,useWear)=>({id,owner,condition:1,age:0,baseWear,useWear,weatherWear:0,failureThreshold:.15,operatingThreshold:.65,capacity:6,level:1});
 let machines=[asset("mine-rig","mine",.009,.009),asset("furnace","smelt",.008,.008),asset("forge","works",.008,.008)];
 let roads=lane.map(l=>asset(l.id+"-road","mine",.004,.005)),jobs={smelt:[],works:[]},commissioned=[],project=null,serial=0;
 const goods=["ore","metal","tool"],totals=()=>Object.fromEntries(goods.map(g=>[g,accounts.reduce((n,a)=>n+(a.goods.find(x=>x.id===g)?.quantity??0),0)]));
 const initial=totals(),initialCash=accounts.reduce((n,a)=>n+a.cash,0),source={ore:0,metal:0,tool:0},sink={ore:0,metal:0,tool:0},timeline=[];
 const counters={started:0,completed:0,cancelled:0,dispatches:0,delivered:0,lost:0,repairBatches:0,roadClosedTicks:0,expansions:0,capitalPaid:0,toolsUsed:0};
 const account=id=>accounts.find(a=>a.id===id),qty=(id,g)=>account(id).goods.find(x=>x.id===g)?.quantity??0;
 function credit(id,g,n){const a=account(id),row=a.goods.find(x=>x.id===g);if(row)row.quantity+=n;else a.goods.push({id:g,quantity:n})}
 function apply(actions){const result=advanceDeliveryContracts({accounts,contracts,shipments,actions});accounts=result.accounts;contracts=result.contracts;shipments=result.shipments;return result.receipts}
 function repairAsset(a,good){if(!maintenance||a.condition>=.72||qty(a.owner,good)<1)return a;const p=account(a.owner),r=performMaintenance({assets:[a],inventory:p.goods,orders:[{id:"repair",asset:a.id,kind:"repair",remaining:1,labor:1,gain:.28,materials:[{id:good,quantity:1}]}],labor:1});p.goods=r.inventory;sink[good]+=r.used;counters.repairBatches+=r.used;return r.assets[0]}
 function condition(id){return machines.find(a=>a.id===id)?.condition??0}
 for(let tick=1;tick<=ticks;tick++){
  // Shock damages one physical route, not the goods already in transit.
  roads=deteriorateAssets({assets:roads,exposure:roads.map((a,i)=>({use:vehicles[i].trip?1:0,weather:0,shock:tick===45&&i===0?.87:0}))}).assets;
  machines=deteriorateAssets({assets:machines,exposure:machines.map(a=>({use:a.owner==="mine"?1:jobs[a.owner].some(j=>j.station===a.id)?1:0,weather:0,shock:tick===85&&a.id==="furnace"?.85:0}))}).assets;
  machines=machines.map(a=>repairAsset(a,a.owner==="mine"?"tool":a.owner==="smelt"?"ore":"metal"));
  roads=roads.map(a=>repairAsset(a,"tool"));counters.roadClosedTicks+=roads.filter(a=>a.condition<=a.failureThreshold).length;
  // Harvest is a declared source, bounded by rig capacity and stock target.
  const rig=deriveMachineCapacity({machines:[{id:"mine-rig",hours:6,condition:condition("mine-rig"),failure:.15,full:.65,tech:[]}],requirements:[]}).stations[0];
  const mined=Math.min(rig.hours,Math.max(0,20-qty("mine","ore")));credit("mine","ore",mined);source.ore+=mined;
  // Tools are consumed by an explicit ongoing mine operating requirement.
  if(tick%5===0&&qty("mine","tool")){credit("mine","tool",-1);sink.tool++;counters.toolsUsed++}
  for(const id of ["smelt","works"]){
   const a=account(id),input=id==="smelt"?"ore":"metal",output=id==="smelt"?"metal":"tool",inputN=id==="smelt"?4:3,outputN=id==="smelt"?3:2;
   const failed=jobs[id].filter(j=>condition(j.station)<=.15);
   if(failed.length){const r=interruptProduction({jobs:jobs[id],inventory:a.goods,orders:failed.map(j=>({id:"cancel:"+j.id,job:j.id,recovery:.5,approved:true}))});jobs[id]=r.jobs;a.goods=r.inventory;for(const receipt of r.receipts){for(const g of receipt.recovered)source[g.id]+=g.quantity;counters.cancelled++}}
   const own=machines.filter(m=>m.owner===id),stations=deriveMachineCapacity({machines:own.map(m=>({id:m.id,hours:6,condition:m.condition,failure:.15,full:.65,tech:[]})),requirements:[]}).stations;
   const old=jobs[id],orders=stations.filter(s=>s.hours>=4&&qty(id,output)<12).map(s=>({id:"job:"+serial++,station:s.id,duration:2,hours:4,inputs:[{id:input,quantity:inputN}],outputs:[{id:output,quantity:outputN}]}));
   const result=advanceProductionJobs({inventory:a.goods,jobs:old,orders,stations,tick});a.goods=result.inventory;jobs[id]=result.jobs;
   for(const j of old)if(result.completed.includes(j.id)){source[output]+=outputN;counters.completed++}
   sink[input]+=result.starts*inputN;counters.started+=result.starts;
  }
  // A local workshop can commission a second forge only after real capital
  // materials and a completed project. No asset appears on an intention.
  if(expansion&&!commissioned.length&&!project&&tick>=20){
   const a=account("works"),intent=planCapitalExpansion({cash:a.cash,reserve:80,proposals:[{id:"forge2",cost:18,expectedNet:3,utilization:jobs.works.length?1:0,threshold:.8,unfilled:Math.max(0,8-qty("mine","tool")),maxPayback:10,known:true}]});
   if(intent.selected.length&&qty("works","metal")>=2){
    const payment=settleTreasury({accounts,obligations:[{id:"capital:forge2",from:"works",to:"builders",amount:18}]});
    if(payment.receipts[0].paid===18){for(const row of payment.accounts)account(row.id).cash=row.cash;counters.capitalPaid+=18;project={id:"forge2",stage:0,progress:0,stages:[{batches:2,labor:2,materials:[{id:"metal",quantity:1}]}]}}
   }
  }
  if(project){const a=account("works"),r=advanceConstruction({projects:[project],inventory:a.goods,labor:2});project=r.projects[0];a.goods=r.inventory;sink.metal+=r.used;
   if(r.completed.length){const c=commissionProjects({assets:machines,commissioned,projects:[project],requests:[{id:"commission",project:project.id,asset:asset("forge2","works",.008,.008),approved:true}]});machines=c.assets;commissioned=c.commissioned;counters.expansions+=c.created;project=null}
  }
  // Offer quantities are based on posted opening stock, visible unmet target
  // and current route capacity. Each vehicle must return before another load.
  const proposed=[],transport=[];
  for(let i=0;i<lane.length;i++){const l=lane[i],v=vehicles[i],road=roads[i];if(v.trip||v.availableAt>tick||road.condition<=road.failureThreshold)continue;
   const duration=Math.max(1,Math.ceil(2/Math.max(.3,road.condition)));
   if(v.at===l.to){transport.push({id:"return:"+serial++,from:l.to,to:l.from,load:1,duration,requires:[l.id]});continue}
   if(v.at!==l.from)continue;
   const q=Math.min(v.capacity,Math.floor(road.condition*6),qty(l.from,l.good),Math.max(0,l.target-qty(l.to,l.good)),Math.floor(Math.max(0,account(l.to).cash-account(l.to).reserve)/l.price));
   if(!q)continue;const id="shipment:"+serial++;proposed.push({id,l,q});transport.push({id,from:l.from,to:l.to,load:q,duration,requires:[l.id]});
  }
  const fleet=dispatchFleet({vehicles,jobs:transport,tick});vehicles=fleet.vehicles;
  const arrivals=fleet.arrivals.filter(a=>a.job.startsWith("shipment:"));
  const loss=assessCargoLoss({shipments:arrivals.map(a=>({id:a.job,quantity:a.load,risk:.025,protection:0})),seed,journeyId:"arrive:"+tick});
  const arrivalActions=loss.receipts.map(r=>({id:"resolve:"+r.id,kind:"resolve",shipment:r.id,delivered:r.delivered,lost:r.lost}));
  if(arrivalActions.length){const receipts=apply(arrivalActions);if(receipts.some(r=>r.status!=="committed"))throw Error("unexpected arrival rejection");for(const r of loss.receipts){const s=shipments.find(s=>s.id===r.id),c=contracts.find(c=>c.id===s.contract);sink[c.good]+=r.lost;counters.delivered+=r.delivered;counters.lost+=r.lost}}
  const dispatchActions=[];
  for(const p of proposed){if(!fleet.receipts.some(r=>r.id===p.id&&r.status==="dispatched"))continue;const contract="contract:"+p.id;dispatchActions.push({id:"open:"+p.id,kind:"open",contract,buyer:p.l.to,seller:p.l.from,good:p.l.good,quantity:p.q,price:p.l.price,accepted:true},{id:"send:"+p.id,kind:"dispatch",contract,shipment:p.id,quantity:p.q});counters.dispatches++}
  if(dispatchActions.length&&apply(dispatchActions).some(r=>r.status!=="committed"))throw Error("unexpected dispatch rejection");
  const escrow=contracts.reduce((n,c)=>n+c.escrow,0),cash=accounts.reduce((n,a)=>n+a.cash,0)+escrow;
  const stock=totals(),inTransit=Object.fromEntries(goods.map(g=>[g,contracts.filter(c=>c.good===g).reduce((n,c)=>n+c.inTransit,0)]));
  const residuals=Object.fromEntries(goods.map(g=>[g,initial[g]+source[g]-sink[g]-stock[g]-inTransit[g]]));
  if(cash!==initialCash||Object.values(residuals).some(n=>n!==0))throw Error("accounting discrepancy at "+tick);
  timeline.push({tick,cash,escrow,stock,inTransit,residuals,roadConditions:roads.map(a=>a.condition),machineConditions:machines.map(a=>a.condition),completed:counters.completed,delivered:counters.delivered,toolsUsed:counters.toolsUsed});
 }
 return {seed,ticks,maintenance,expansion,timeline,summary:{...counters,cash:timeline.at(-1).cash,escrow:timeline.at(-1).escrow,stock:totals(),residuals:timeline.at(-1).residuals,cashResidual:initialCash-timeline.at(-1).cash,finalRoads:roads.map(a=>a.condition),finalMachines:machines.map(a=>a.condition)}};
}
if(process.argv[2]&&process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const result={maintained:simulateIndustrialChain(),neglected:simulateIndustrialChain({maintenance:false})};writeFileSync(process.argv[2],JSON.stringify(result,null,2));console.log(JSON.stringify({maintained:result.maintained.summary,neglected:result.neglected.summary}));}
