import {initialBiomePatch,stepBiomePatch,biomeStockTotal} from "../lib/ecosystem-biome-step.mjs";
import {establishFarm,abandonFarm} from "../lib/ecosystem-farm-conversion.mjs";
import {farmStep} from "../lib/ecosystem-agriculture.mjs";
import {floodExposure,soilConditionStep} from "../lib/ecosystem-flood-exposure.mjs";
import {ecosystemExchange} from "../lib/ecosystem-exchange.mjs";
import {ecologicalBiome} from "../lib/ecosystem-biomes.mjs";
// Small managed floodplain: one wild seed source, one managed field, one
// freshwater wetland. No double simulation of the field footprint.
export function simulateManagedEcology({weeks=208,abandonAt=104,flooding=true,restore=false}={}){
 if(!Number.isSafeInteger(weeks)||weeks<1||weeks>10000||!Number.isSafeInteger(abandonAt)||abandonAt<0||![flooding,restore].every(v=>typeof v==="boolean"))throw Error("invalid managed ecology");
 let source=initialBiomePatch({id:"source",biome:"temperate-grassland"}),wetland=initialBiomePatch({id:"wetland",biome:"freshwater-marsh"}),wild=initialBiomePatch({id:"field",biome:"temperate-grassland"}),farm=null;
 const initial=biomeStockTotal(source.stock)+biomeStockTotal(wetland.stock)+biomeStockTotal(wild.stock);
 farm=establishFarm({patch:wild}).farm;wild=null;
 let condition=1,imported=0,exported=0,floodWeeks=0,transfer=0,maximumResidual=0,maximumWaterResidual=0,maximumOxygenResidual=0,harvest=0,animalHarvest=0,abandonment=null;const history=[];
 const total=()=>biomeStockTotal(source.stock)+biomeStockTotal(wetland.stock)+(farm?Object.values(farm.stock).reduce((a,v)=>a+v,0):biomeStockTotal(wild.stock));
 for(let w=0;w<weeks;w++){
  const phase=(w%52)/52,cycle=Math.cos(2*Math.PI*phase),temperature=14-12*cycle,light=.65-.25*cycle,rain=4*(1+.3*cycle),high=flooding&&w%52>=10&&w%52<15;
  const exposure=floodExposure({width:3,height:1,elevation:[3,1,0],waterSources:[{cell:2,level:high?2.2:.5,salinity:0}],damageDepth:3}).cells[1];floodWeeks+=Number(exposure.depth>0);
  if(w===abandonAt&&farm){const a=abandonFarm({farm,feralFraction:.05});wild=a.patch;farm=null;abandonment={week:w,converted:a.converted,waterReleased:a.waterReleased};}
  const current=farm?.stock??wild.stock,cover=Math.min(1,(farm?current.crop+current.pasture:current.herbs+current.shrubs)/35);
  const soil=soilConditionStep({condition,erosion:exposure.damage,compaction:farm?.stock.livestock?Math.min(1,farm.stock.livestock/15):0,cover,restoration:restore&&!farm?.stock? .7:0});condition=soil.condition;
  let runoff=0;
  if(farm){
   const inputs=w===0?{seed:5,pastureSeed:2,livestock:3}:w%52===8?{seed:1,nutrients:1.5}:{};
   const f=farmStep({stock:farm.stock,water:farm.water,temperature,light,rain,inputs,labor:4,sow:w%52>=8&&w%52<17?1:0,harvest:w%52>=30&&w%52<44?2:0,slaughter:w%13===0?.3:0,livestockReserve:1,productivity:soil.productivityMultiplier,infiltration:soil.infiltrationMultiplier,disturbance:exposure.damage*.3});
   farm={...farm,stock:f.stock,water:f.water};imported+=f.imported;exported+=f.exported;harvest+=f.harvest.crop;animalHarvest+=f.harvest.livestock;runoff=f.runoff;maximumWaterResidual=Math.max(maximumWaterResidual,Math.abs(f.waterResidual));
  }else{
   const profile=ecologicalBiome(wild.biome);profile.vegetation.herbGrowth*=soil.productivityMultiplier;profile.vegetation.shrubGrowth*=soil.productivityMultiplier;
   const a=stepBiomePatch({patch:wild,profile,phase,disturbance:exposure.damage*.25});wild=a.patch;runoff=a.metrics.runoff;maximumWaterResidual=Math.max(maximumWaterResidual,Math.abs(a.metrics.waterResidual));
  }
  const a=stepBiomePatch({patch:source,phase}),b=stepBiomePatch({patch:wetland,phase,forcing:{depthMultiplier:high?2:1}});source=a.patch;wetland=b.patch;
  maximumWaterResidual=Math.max(maximumWaterResidual,Math.abs(a.metrics.waterResidual));maximumOxygenResidual=Math.max(maximumOxygenResidual,Math.abs(b.metrics.oxygenResidual));
  const field=farm??wild,links=[{from:"field",source:"nutrients",to:"wetland",destination:"nutrients",request:field.stock.nutrients*.02*Math.min(1,runoff/5)},{from:"field",source:"litter",to:"wetland",destination:"detritus",request:field.stock.litter*.01}];
  if(!farm)links.push({from:"source",source:"herbSeeds",to:"field",destination:"herbSeeds",request:source.stock.herbSeeds*.04},{from:"source",source:"shrubSeeds",to:"field",destination:"shrubSeeds",request:source.stock.shrubSeeds*.02});
  const ex=ecosystemExchange({habitats:[{id:"field",stocks:field.stock},{id:"source",stocks:source.stock},{id:"wetland",stocks:wetland.stock}],links});field.stock=ex.habitats[0].stocks;source.stock=ex.habitats[1].stocks;wetland.stock=ex.habitats[2].stocks;transfer+=ex.transfers.reduce((a,t)=>a+t.amount,0);
  maximumResidual=Math.max(maximumResidual,Math.abs(initial+imported-exported-total()));
  if(w%52===51||w===weeks-1)history.push({week:w+1,condition,managed:!!farm,vegetation:farm?farm.stock.crop+farm.stock.pasture:wild.stock.herbs+wild.stock.shrubs,wetlandOxygen:wetland.stock.oxygen,exported});
 }
 return {weeks,initial,final:total(),imported,exported,harvest,animalHarvest,condition,floodWeeks,transfer,maximumResidual,maximumWaterResidual,maximumOxygenResidual,abandonment,history,farm,wild};
}
