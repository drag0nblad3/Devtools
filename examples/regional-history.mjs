import {writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {harvestRenewables} from "../lib/renewable-harvest.mjs";
import {consumeEssentials} from "../lib/essential-consumption.mjs";
import {evolveSettlement} from "../lib/settlement-demography.mjs";
import {migrateSettlements} from "../lib/settlement-migration.mjs";
import {settleRegionalTrade} from "../lib/regional-trade.mjs";
import {deteriorateAssets} from "../lib/asset-deterioration.mjs";
import {performMaintenance} from "../lib/maintenance-work.mjs";
import {conditionInfrastructure} from "../lib/infrastructure-condition.mjs";
import {advanceResearch} from "../lib/research-progress.mjs";
import {diffuseKnowledge} from "../lib/knowledge-diffusion.mjs";
import {adoptTechnology} from "../lib/technology-adoption.mjs";
import {advanceConstruction} from "../lib/construction-projects.mjs";
import {appendHistory} from "../lib/historical-records.mjs";
import {evolveCulture} from "../lib/cultural-divergence.mjs";

// Annual aggregate example, not an individual-level or calibrated economy.
// Production uses local renewable stocks, labor and observed food shortages.
export function simulateRegionalHistory({seed=17,years=150,connected=true}={}){
 if(!Number.isSafeInteger(seed)||!Number.isInteger(years)||years<1||years>1000||typeof connected!=="boolean")throw Error("invalid example");
 let rng=seed>>>0;const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
 const make=(id,population,housing,foodCapacity,woodCapacity)=>({id,state:{population,housing},cash:2000,inventory:[{id:"food",quantity:population*2},{id:"wood",quantity:15}],stocks:[{id:"food",stock:foodCapacity,capacity:foodCapacity,growth:.65},{id:"wood",stock:woodCapacity,capacity:woodCapacity,growth:.35}],knowledge:[],equipment:{id:id+"-farm",tech:[]},research:0,project:null,serial:0,coverage:1,attractiveness:.8});
 let towns=[make("valley",45,65,550,180),make("ridge",30,45,330,280),make("coast",25,40,430,130)];
 const road=id=>({id,age:0,condition:1,baseWear:.012,useWear:.02,weatherWear:.008,failureThreshold:.2,operatingThreshold:.75,capacity:70,level:1});
 let roads=[road("valley-ridge"),road("ridge-coast")],culture=towns.map((t,i)=>({id:t.id,traits:[{id:"festival",frequency:i===0?.8:.2}]})),history=[],timeline=[];
 const nominal=[{id:"valley-ridge",from:"valley",to:"ridge"},{id:"ridge-coast",from:"ridge",to:"coast"}].map(e=>({...e,assets:[e.id],capacity:70,ticks:1,cost:1,failureThreshold:.2,fullThreshold:.75,maxPenalty:2}));
 const sums={births:0,deaths:0,foodGrowth:0,woodGrowth:0,foodConsumed:0,woodConsumed:0,migrants:0,tradeUnits:0,research:0,adoptions:0,homes:0,repairs:0};
 const totalGood=id=>towns.reduce((n,t)=>n+t.stocks.find(s=>s.id===id).stock+(t.inventory.find(g=>g.id===id)?.quantity??0),0);
 const initial={population:100,food:totalGood("food"),wood:totalGood("wood"),cash:6000};
 const rates={birth:.035,death:.018,shortageDeath:.12,unsafeDeath:.02};
 function qty(t,id){return t.inventory.find(g=>g.id===id)?.quantity??0}
 function credit(t,id,n){const g=t.inventory.find(g=>g.id===id);if(g)g.quantity+=n;else t.inventory.push({id,quantity:n})}
 function record(year,kind,actor,summary){const id=JSON.stringify([year,kind,actor,history.length]);history=appendHistory({records:history,events:[{id,tick:year,kind,actors:[actor],causes:[],summary}]}).records}
 for(let year=1;year<=years;year++){
  const weather=towns.map(()=>.55+random()*.9),shock=year===35?.75:0;
  roads=deteriorateAssets({assets:roads,exposure:roads.map(()=>({use:.5,weather:1,shock}))}).assets;
  for(let i=0;i<towns.length;i++){
   const t=towns[i],pop=t.state.population;let labor=pop*8;
   const dry=year>=35&&year<=39&&i===1?.22:1;
   const harvest=harvestRenewables({stocks:t.stocks.map(s=>({...s,growth:(s.id==="food"?.65:.35)*weather[i]*(s.id==="food"?dry:1)})),requests:[{id:"food",stock:"food",quantity:Math.max(0,pop*4-qty(t,"food")),hours:t.equipment.tech.includes("irrigation")?1:2,reserve:10,priority:10},{id:"wood",stock:"wood",quantity:Math.max(0,Math.ceil(pop/2)+20-qty(t,"wood")),hours:2,reserve:10}],hours:labor});
   t.stocks=harvest.stocks;labor=harvest.hoursLeft;
   for(const s of harvest.stocks)sums[s.id+"Growth"]+=s.regenerated;
   for(const h of harvest.receipts)credit(t,h.stock,h.quantity);
   if(!t.knowledge.some(k=>k.id==="irrigation")&&t.coverage<.98&&labor>=4&&qty(t,"wood")>=2){
    const result=advanceResearch({known:[],projects:[{id:"r",tech:"irrigation",units:5,progress:t.research,hours:4,requires:[],materials:[{id:"wood",quantity:2}]}],inventory:t.inventory,hours:labor,maxUnits:1});
    t.inventory=result.inventory;labor=result.hoursLeft;t.research=result.projects[0].progress;sums.woodConsumed+=result.used*2;
    if(result.completed.length){t.knowledge.push({id:"irrigation",level:1});sums.research++;record(year,"discovery",t.id,"Irrigation technique discovered")}
   }
   if(!t.equipment.tech.includes("irrigation")&&t.knowledge.some(k=>k.id==="irrigation"&&k.level>=.7)){
    const result=adoptTechnology({known:["irrigation"],assets:[t.equipment],orders:[{id:"install",asset:t.equipment.id,tech:"irrigation",hours:8,materials:[{id:"wood",quantity:8}]}],inventory:t.inventory,hours:labor});
    t.inventory=result.inventory;labor=result.hoursLeft;t.equipment=result.assets[0];
    if(result.receipts[0].status==="installed"){sums.woodConsumed+=8;sums.adoptions++;record(year,"adoption",t.id,"Installed irrigation")}
   }
   // Each road belongs to its western settlement; only its resources repair it.
   if(connected&&i<roads.length&&roads[i].condition<.65){
    const repair=performMaintenance({assets:[roads[i]],inventory:t.inventory,orders:[{id:"repair",asset:roads[i].id,kind:"repair",remaining:2,labor:3,gain:.25,materials:[{id:"wood",quantity:3}]}],labor});
    roads[i]=repair.assets[0];t.inventory=repair.inventory;labor=repair.laborLeft;sums.repairs+=repair.used;sums.woodConsumed+=repair.used*3;
   }
   if(!t.project&&pop>=t.state.housing*.9&&pop>0&&t.coverage>=.95)t.project={id:t.id+"-home-"+t.serial++,stage:0,progress:0,stages:[{batches:2,labor:4,materials:[{id:"wood",quantity:4}]}]};
   if(t.project){
    const result=advanceConstruction({projects:[t.project],inventory:t.inventory,labor});t.inventory=result.inventory;labor=result.laborLeft;t.project=result.projects[0];sums.woodConsumed+=result.used*4;
    if(result.completed.length){t.state.housing+=6;t.project=null;sums.homes++;record(year,"construction",t.id,"Added six housing slots")}
   }
   t.laborLeft=labor;
  }
  const edges=conditionInfrastructure({edges:nominal,conditions:roads}).edges,links=[];
  if(connected)for(const e of edges)for(const [seller,buyer] of [[e.from,e.to],[e.to,e.from]])links.push({seller,buyer,carrier:seller,good:"food",freight:0,capacity:Math.floor(e.capacity/2)});
  const trade=settleRegionalTrade({accounts:towns.map(t=>({id:t.id,cash:t.cash,goods:[{id:"food",stock:qty(t,"food"),reserve:t.state.population*3,target:t.state.population*3,ask:2,bid:3}]})),links});
  for(const a of trade.accounts){const t=towns.find(t=>t.id===a.id);t.cash=a.cash;t.inventory.find(g=>g.id==="food").quantity=a.goods[0].stock}
  sums.tradeUnits+=trade.trades.reduce((n,t)=>n+t.quantity,0);
  for(const t of towns){
   const essential=consumeEssentials({population:t.state.population,inventory:t.inventory,needs:[{id:"food",good:"food",perPerson:3}]});
   t.inventory=essential.inventory;sums.foodConsumed+=essential.receipts[0].used;t.coverage=essential.minimum;
   const d=evolveSettlement({state:t.state,conditions:{essentials:t.coverage,health:.95,safety:1,employment:.85},rates});t.state=d.state;t.attractiveness=d.attractiveness;sums.births+=d.births;sums.deaths+=d.deaths;
  }
  if(connected){
   const m=migrateSettlements({settlements:towns.map(t=>({id:t.id,population:t.state.population,housing:t.state.housing,jobs:Math.max(0,t.state.housing-t.state.population),willing:t.coverage<.9?Math.floor(t.state.population*.04):0,attractiveness:t.attractiveness})),links:edges.flatMap(e=>[[e.from,e.to],[e.to,e.from]].map(([from,to])=>({id:from+":"+to,from,to,capacity:Math.floor(e.capacity/10),friction:.02})))});
   for(const t of towns)t.state.population=m.settlements.find(s=>s.id===t.id).population;sums.migrants+=m.moves.reduce((n,x)=>n+x.count,0);
   const contacts=edges.filter(e=>e.capacity>0).flatMap(e=>[[e.from,e.to],[e.to,e.from]].map(([from,to])=>({id:from+":"+to,from,to,topic:"irrigation",effort:1,rate:.2})));
   const k=diffuseKnowledge({agents:towns.map(t=>({id:t.id,effort:t.state.population>0?2:0,knowledge:t.knowledge})),contacts});
   for(const t of towns)t.knowledge=k.agents.find(a=>a.id===t.id).knowledge;
  }
  const culturalContacts=connected?edges.filter(e=>e.capacity>0).flatMap(e=>[[e.from,e.to],[e.to,e.from]].map(([from,to])=>({id:from+":"+to,from,to,trait:"festival",weight:.025}))):[];
  culture=evolveCulture({communities:culture,contacts:culturalContacts,innovations:towns.map((t,i)=>({id:t.id,community:t.id,trait:"festival",target:i===0?.9:i===1?.1:.5,weight:.015}))}).communities;
  timeline.push({year,population:towns.reduce((n,t)=>n+t.state.population,0),towns:towns.map(t=>({id:t.id,population:t.state.population,housing:t.state.housing,coverage:t.coverage,technology:t.equipment.tech.length,cash:t.cash})),roads:roads.map(a=>a.condition),culture:culture.map(c=>c.traits[0].frequency)});
 }
 const population=towns.reduce((n,t)=>n+t.state.population,0),cash=towns.reduce((n,t)=>n+t.cash,0);
 return {seed,years,connected,timeline,history,summary:{population,cash,...sums,foodResidual:initial.food+sums.foodGrowth-sums.foodConsumed-totalGood("food"),woodResidual:initial.wood+sums.woodGrowth-sums.woodConsumed-totalGood("wood"),populationResidual:initial.population+sums.births-sums.deaths-population,cashResidual:initial.cash-cash,finalCulture:culture.map(c=>({id:c.id,frequency:c.traits[0].frequency}))}};
}
if(process.argv[2]&&process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const result={connected:simulateRegionalHistory(),isolated:simulateRegionalHistory({connected:false})};writeFileSync(process.argv[2],JSON.stringify(result,null,2));console.log(JSON.stringify({connected:result.connected.summary,isolated:result.isolated.summary}));}
