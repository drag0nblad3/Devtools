import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {deteriorateAssets} from '../lib/asset-deterioration.mjs';
import {conditionInfrastructure} from '../lib/infrastructure-condition.mjs';
import {salvageAssets} from '../lib/salvage-materials.mjs';
import {performMaintenance} from '../lib/maintenance-work.mjs';
import {dispatchSupplies} from '../lib/supply-dispatch.mjs';
import {advanceFreightNetwork} from '../lib/freight-network.mjs';
import {consumeEssentials} from '../lib/essential-consumption.mjs';
import {evolveSettlement} from '../lib/settlement-demography.mjs';
import {advanceConstruction} from '../lib/construction-projects.mjs';
import {forecastMaterialBills} from '../lib/material-bills.mjs';

// Illustrative deterministic scenario, not a calibrated social model.
// Both policies face the same opening stock, weather, and shock schedule.
export function runLifecycleExample({maintenance=true,days=24}={}){
 if(typeof maintenance!=="boolean"||!Number.isInteger(days)||days<1||days>1000)throw Error("invalid demo");
 let assets=[{id:'road',condition:1,age:0,baseWear:.025,useWear:.02,weatherWear:.01,failureThreshold:.25,operatingThreshold:.8,capacity:32,level:1}];
 const nominal={id:'road-link',from:'farm',to:'town',assets:['road'],capacity:32,ticks:1,cost:1,failureThreshold:.25,fullThreshold:.8,maxPenalty:2};
 let salvageable=[{id:'shed',condition:1,materials:[{id:'stone',quantity:6,recovery:1}]}];
 let locations=[{id:'farm',goods:[{id:'food',quantity:1000,reserve:20},{id:'stone',quantity:100}]},{id:'town',goods:[{id:'food',quantity:50},{id:'stone',quantity:0}]}],shipments=[];
 let state={population:10,housing:14},projects=[{id:'housing',stage:0,progress:0,stages:[{batches:2,labor:2,materials:[{id:'stone',quantity:3}]}]}],lastLoad=0;
 const rates={birth:.08,death:.01,shortageDeath:.15,unsafeDeath:.02},history=[];
 let repaired=0,salvaged=0,built=0,consumed=0,materialUsed=0,imports=0,births=0,deaths=0;
 function edge(){return conditionInfrastructure({edges:[nominal],conditions:assets}).edges[0]}
 function stock(){return locations.find(l=>l.id==='town').goods}
 function quantity(id){return stock().find(g=>g.id===id)?.quantity??0}
 function setStock(goods){locations=locations.map(l=>l.id==='town'?{...l,goods}:l)}
 function inbound(id){return shipments.filter(s=>s.to==='town'&&s.good===id).reduce((n,s)=>n+s.quantity,0)}
 for(let day=1;day<=days;day++){
  assets=deteriorateAssets({assets,exposure:[{use:lastLoad/nominal.capacity,weather:1,shock:day===8?.85:0}]}).assets;
  const beforeRepair=assets[0].condition;
  const freight=advanceFreightNetwork({locations,edges:[edge()],shipments});
  locations=freight.locations;shipments=freight.shipments;lastLoad=freight.loads[0].load;
  imports+=freight.receipts.filter(r=>r.status==='delivered').reduce((n,r)=>n+r.quantity,0);
  let labor=6,repairBatches=0,salvageToday=0;
  if(maintenance&&beforeRepair<.25&&quantity('stone')<2&&salvageable.length){
   const result=salvageAssets({assets:salvageable,requests:[{id:'salvage-'+day,asset:'shed',efficiency:1}]});salvageable=result.assets;salvageToday=result.recovered[0].quantity;salvaged+=salvageToday;
   const inv=stock().map(g=>({...g})),g=inv.find(g=>g.id==='stone');if(g)g.quantity+=salvageToday;else inv.push({id:'stone',quantity:salvageToday});setStock(inv);
  }
  if(maintenance&&beforeRepair<.7){
   const work=performMaintenance({assets,inventory:stock(),orders:[{id:'fix',asset:'road',kind:'repair',remaining:3,labor:2,gain:.25,materials:[{id:'stone',quantity:2}]}],labor});
   assets=work.assets;setStock(work.inventory);labor=work.laborLeft;repairBatches=work.used;repaired+=work.used;materialUsed+=work.used*2;
  }
  const essential=consumeEssentials({population:state.population,inventory:stock(),needs:[{id:'food',good:'food',perPerson:1}]});
  setStock(essential.inventory);consumed+=essential.receipts[0].used;
  const construction=advanceConstruction({projects,inventory:stock(),labor});projects=construction.projects;setStock(construction.inventory);materialUsed+=construction.used*3;
  if(construction.completed.includes('housing')){state={...state,housing:state.housing+6};built++}
  const population=evolveSettlement({state,conditions:{essentials:essential.minimum,health:1,safety:1,employment:1},rates});
  state=population.state;births+=population.births;deaths+=population.deaths;
  // Forecast maintenance reserve and the next construction stage, then net
  // against opening and inbound stock. Food gets first freight priority.
  const jobs=[];
  if(maintenance)jobs.push({id:'repair-reserve',priority:10,batches:3,materials:[{id:'stone',quantity:2}]});
  if(projects[0].stage<projects[0].stages.length){const p=projects[0],s=p.stages[p.stage];jobs.push({id:'housing',batches:s.batches-p.progress,materials:s.materials})}
  const bills=forecastMaterialBills({jobs,inventory:stock(),inbound:[{id:'stone',quantity:inbound('stone')}]});
  const requests=[];
  function request(good,count,priority){
   for(let i=0;count>0;i++){const amount=Math.min(count,4);requests.push({id:good+'-'+String(i).padStart(6,'0'),to:'town',good,quantity:amount,priority});count-=amount}
  }
  request('food',Math.max(0,state.population*5-quantity('food')-inbound('food')),10);
  request('stone',bills.materials.find(g=>g.id==='stone')?.shortage??0,5);
  const dispatch=dispatchSupplies({locations,edges:[edge()],requests,dispatchId:'day-'+day});locations=dispatch.locations;shipments.push(...dispatch.shipments);
  history.push({day,condition:assets[0].condition,beforeRepair,capacity:edge().capacity,food:quantity('food'),stone:quantity('stone'),foodCoverage:essential.minimum,population:state.population,housing:state.housing,repairBatches,salvageToday,queued:shipments.length});
 }
 const total=(good)=>locations.flatMap(l=>l.goods).filter(g=>g.id===good).reduce((n,g)=>n+g.quantity,0)+shipments.filter(s=>s.good===good).reduce((n,s)=>n+s.quantity,0);
 return {maintenance,days,history,summary:{population:state.population,housing:state.housing,roadCondition:assets[0].condition,closedDays:history.filter(h=>h.capacity===0).length,shortageDays:history.filter(h=>h.foodCoverage<1).length,repaired,salvaged,built,consumed,materialUsed,imports,births,deaths,foodResidual:1050-total('food')-consumed,stoneResidual:100+salvaged-total('stone')-materialUsed}};
}
const out=process.argv[2];
if(out&&process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const result={reactive:runLifecycleExample(),neglect:runLifecycleExample({maintenance:false})};writeFileSync(out,JSON.stringify(result,null,2));console.log(JSON.stringify({reactive:result.reactive.summary,neglect:result.neglect.summary,output:out}));}
