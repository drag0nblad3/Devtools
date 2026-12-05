import {aquaticHabitatStep} from "../lib/ecosystem-aquatic.mjs";
import {forestPatchStep} from "../lib/ecosystem-forest.mjs";
import {ecosystemExchange} from "../lib/ecosystem-exchange.mjs";
import {soilWaterStep} from "../lib/ecosystem-soil.mjs";
import {dietStep} from "../lib/ecosystem-diet.mjs";
import {habitatFeedback} from "../lib/ecosystem-habitat-feedback.mjs";
// Six patches, one weekly update. No individual organisms or dense grids.
// Depth, temperature and rainfall are supplied scenario forcing, not a
// hydraulic water-volume simulation. All nutrient-equivalent stocks conserve.
export function simulateRegionalEcology({weeks=260,disturbance=false,enrichment=0,drought=false,outflow=0}={}){
 if(!Number.isSafeInteger(weeks)||weeks<1||weeks>10000||typeof disturbance!=="boolean"||typeof drought!=="boolean"||!Number.isFinite(enrichment)||enrichment<0||enrichment>1000||!Number.isFinite(outflow)||outflow<0||outflow>1)throw Error("invalid regional ecology");
 const forest=()=>({seeds:4,young:4,saplings:5,mature:25,litter:6,nutrients:35,insects:2,birds:1});
 const aquatic=()=>({nutrients:8,algae:2,plants:4,invertebrates:3,fish:4,predators:1,detritus:4,oxygen:8});
 let habitats=[{id:"upland",stocks:forest()},{id:"riparian",stocks:forest()},{id:"regrowth",stocks:{...forest(),young:2,saplings:0,mature:0,nutrients:60}},{id:"stream",stocks:aquatic()},{id:"wetland",stocks:{...aquatic(),plants:12}},{id:"lake",stocks:aquatic()}];
 const land=["upland","riparian","regrowth"],water=["stream","wetland","lake"],soil=new Map(land.map(id=>[id,12])),sum=()=>habitats.reduce((a,h)=>a+Object.entries(h.stocks).reduce((b,[k,v])=>b+(k==="oxygen"?0:v),0),0);
 const initial=sum(),history=[];let added=0,exported=0,maxResidual=0,lowOxygenWeeks=0,exchanged=0,forestKilled=0,minLakeOxygen=Infinity,totalGrowth=0;
 for(let week=0;week<weeks;week++){
  const phase=2*Math.PI*(week%52)/52,temperature=16-12*Math.cos(phase),light=.65-.25*Math.cos(phase),rain=(drought?1.4:5)*(1+.35*Math.cos(phase)),by=new Map(habitats.map(h=>[h.id,h.stocks])),runoff=new Map(),covers=new Map();
  for(const id of land){
   const s=by.get(id),feedback=habitatFeedback({leafArea:(s.mature+s.saplings*.4)/30,rootMass:(s.mature+s.saplings)/30,litter:s.litter/20,waterDepth:0});
   const bucket=soilWaterStep({water:soil.get(id),capacity:25,rain,infiltration:.9*feedback.infiltrationMultiplier,evaporation:1.1*feedback.evaporationMultiplier,drainage:.2});
   const forest=forestPatchStep({stock:s,water:bucket.water,light,temperature,space:90,disturbance:disturbance&&week===52&&id==="riparian"?.85:0});
   soil.set(id,forest.water);runoff.set(id,bucket.runoff+bucket.drained);covers.set(id,forest.cover);forestKilled+=forest.killed;totalGrowth+=forest.growth;
   Object.assign(s,forest.stock);
   const food=dietStep({biomass:[s.young,s.insects,s.birds],consumers:[{id:1,maxIntake:.12,halfSaturation:2},{id:2,maxIntake:.13,halfSaturation:1}],links:[{prey:0,predator:1,efficiency:.45},{prey:1,predator:2,efficiency:.5}]});
   [s.young,s.insects,s.birds]=food.biomass;s.litter+=food.waste;
   for(const k of ["insects","birds"]){const dead=s[k]*.025;s[k]-=dead;s.litter+=dead}
  }
  // External loading is recorded once, not generated from nowhere.
  by.get("stream").nutrients+=enrichment;added+=enrichment;
  const links=[],add=(from,source,to,destination,request)=>links.push({from,source,to,destination,request});
  for(const id of land){const s=by.get(id),cover=covers.get(id),target=id==="regrowth"?"wetland":"stream";
   add(id,"nutrients",target,"nutrients",s.nutrients*Math.min(.15,runoff.get(id)*.012*(1-.8*cover)));
   add(id,"litter",target,"detritus",s.litter*.012*(1+runoff.get(id)*.1));
  }
  for(const [a,b] of [["upland","riparian"],["riparian","regrowth"]]){add(a,"seeds",b,"seeds",by.get(a).seeds*.04);add(b,"seeds",a,"seeds",by.get(b).seeds*.04)}
  for(const [a,b,flow] of [["stream","wetland",.12],["wetland","lake",.06]]){
   for(const k of ["nutrients","detritus","algae"])add(a,k,b,k,by.get(a)[k]*flow);
   add(a,"fish",b,"fish",by.get(a).fish*.025);add(b,"fish",a,"fish",by.get(b).fish*.015);
  }
  // Aquatic insect emergence feeds land insects/birds; land detritus returns
  // through litter transport. No spontaneous population or unseen resources.
  add("stream","invertebrates","riparian","insects",by.get("stream").invertebrates*.05);
  add("wetland","invertebrates","regrowth","insects",by.get("wetland").invertebrates*.04);
  const result=ecosystemExchange({habitats,links});habitats=result.habitats;exchanged+=result.transfers.reduce((s,r)=>s+r.amount,0);
  for(const h of habitats)if(water.includes(h.id)){
   const depth=drought?(h.id==="wetland"&&week%52>20&&week%52<36?0:1):h.id==="lake"?5:2;
   const shade=h.id==="stream"?1-.7*covers.get("riparian"):1;
   const r=aquaticHabitatStep({stock:h.stocks,depth,light:light*shade,temperature,oxygenCapacity:depth?Math.max(2,12-temperature*.15):0,reaeration:h.id==="stream"?.6:.18,producerCapacity:h.id==="lake"?80:40});
   h.stocks=r.stock;
   if(h.id==="lake"){minLakeOxygen=Math.min(minLakeOxygen,r.stock.oxygen);if(r.stock.oxygen<2)lowOxygenWeeks++}
   if(Math.abs(r.oxygen.residual)>1e-7)throw Error("oxygen accounting");
  }
  // An optional downstream boundary exports real dissolved/suspended stocks.
  const lake=habitats.find(h=>h.id==="lake").stocks;
  for(const k of ["nutrients","detritus","algae"]){const loss=lake[k]*outflow;lake[k]-=loss;exported+=loss}
  const residual=Math.abs(initial+added-exported-sum());maxResidual=Math.max(maxResidual,residual);if(residual>1e-6*Math.max(1,initial+added))throw Error("regional stock accounting");
  if(week%52===51||week===weeks-1){const stocks=Object.fromEntries(habitats.map(h=>[h.id,{...h.stocks}]));history.push({week:week+1,forestCover:Object.fromEntries(covers),lakeOxygen:stocks.lake.oxygen,lakeFish:stocks.lake.fish,regrowthMature:stocks.regrowth.mature})}
 }
 return {weeks,initial,added,exported,finalTotal:sum(),maxResidual,exchanged,lowOxygenWeeks,minLakeOxygen,forestKilled,totalGrowth,history,habitats};
}
