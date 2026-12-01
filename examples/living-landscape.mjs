import {climateAt} from "../lib/ecosystem-climate.mjs";
import {soilWaterStep} from "../lib/ecosystem-soil.mjs";
import {plantCompetition} from "../lib/plant-competition.mjs";
import {decomposeDetritus} from "../lib/ecosystem-decomposition.mjs";
import {disperseStock} from "../lib/ecosystem-dispersal.mjs";
import {encounterFeeding} from "../lib/ecosystem-feeding.mjs";
import {trophicStep} from "../lib/trophic-transfer.mjs";
import {pollinationStep} from "../lib/ecosystem-pollination.mjs";
import {disturbBiomass} from "../lib/ecosystem-disturbance.mjs";
import {hydraulicStep} from "../lib/hydraulic-terrain.mjs";
import {drainage} from "../lib/drainage.mjs";
import {createGeologyNoise} from "../lib/geology-noise.mjs";
import {createRegionalTerrainSampler} from "../lib/regional-terrain-sampler.mjs";
import {seedPlates,plateFields,advancePlates} from "../lib/tectonic-plates.mjs";
import {geologicalStep} from "../lib/geological-evolution.mjs";
// Finite aggregated nutrient-equivalent ecosystem. No individual or hidden
// rescue stock, birth from nothing, global animal knowledge or real calibration.
export function simulateLivingLandscape({width=12,height=8,days=730,seed=17,drought=false,disturbance=true}={}){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<2||height<2||width*height>4096||!Number.isSafeInteger(days)||days<1||days>10000||!Number.isSafeInteger(seed)||typeof drought!=="boolean"||typeof disturbance!=="boolean")throw Error("invalid living landscape");
 const n=width*height,noise=createGeologyNoise({seed,frequency:.08,octaves:3,relief:10});
 let ground=Float64Array.from({length:n},(_,i)=>noise.sample(i%width,Math.floor(i/width)).elevation);
 const initialGround=ground.reduce((a,b)=>a+b,0),bedrock=Float64Array.from(ground,v=>v-2),outlets=Array.from({length:height},(_,y)=>y*width+width-1);
 let surface=new Float64Array(n),sediment=new Float64Array(n);
 const cells=Array.from({length:n},(_,i)=>({water:8,nutrients:20,detritus:3,grass:4+(i%3),shrub:2,grassSeeds:.5,shrubSeeds:.3,grazer:1.4,predator:.3,pollinator:.2}));
 const keys=["nutrients","detritus","grass","shrub","grassSeeds","shrubSeeds","grazer","predator","pollinator"],mass=()=>cells.reduce((s,c)=>s+keys.reduce((m,k)=>m+c[k],0),0),waterMass=()=>cells.reduce((s,c)=>s+c.water,0)+surface.reduce((a,b)=>a+b,0);
 const opening=mass(),openingWater=waterMass(),history=[];let exported=0,waterInput=0,waterLoss=0,sedimentLoss=0,maxMassResidual=0,maxWaterResidual=0,maxSolidResidual=0,growth=0,consumed=0,moved=0,seeded=0,fires=0;
 const neighbors=[];for(let i=0;i<n;i++){const x=i%width,y=Math.floor(i/width);if(x+1<width)neighbors.push([i,i+1]);if(y+1<height)neighbors.push([i,i+width])}
 function relocate(key,rate,score,cap){
  const sites=cells.map((c,i)=>({stock:c[key],capacity:Math.max(c[key],cap)})),links=[];
  for(const [a,b] of neighbors){const delta=score(cells[b])-score(cells[a]);if(delta>0)links.push({from:a,to:b,request:cells[a][key]*rate*Math.min(1,delta)});else if(delta<0)links.push({from:b,to:a,request:cells[b][key]*rate*Math.min(1,-delta)})}
  const r=disperseStock({sites,links});for(let i=0;i<n;i++)cells[i][key]=r.stock[i];moved+=r.moved;
 }
 function summary(day){const total=k=>cells.reduce((s,c)=>s+c[k],0);return {day,grass:total("grass"),shrub:total("shrub"),grazer:total("grazer"),predator:total("predator"),pollinator:total("pollinator"),detritus:total("detritus"),nutrients:total("nutrients"),soilWater:total("water")}}
 for(let day=0;day<days;day++){
  const climate=climateAt({day,latitude:38,elevation:0,meanTemperature:24,annualRain:drought?145:500,rainSeasonality:.7});
  for(let i=0;i<n;i++){
   const c=cells[i],rain=climate.precipitation,soil=soilWaterStep({water:c.water,capacity:14,rain,infiltration:.8,evaporation:.35+climate.light*.3,drainage:.05});
   c.water=soil.water;surface[i]+=soil.runoff;waterInput+=rain;waterLoss+=soil.evaporated+soil.drained;
   const p=plantCompetition({plants:[{id:"grass",biomass:c.grass,seeds:c.grassSeeds,growth:(i%4<2?.12:.045),germination:.12,mortality:.018,waterPerUnit:.6,minTemp:0,maxTemp:36},{id:"shrub",biomass:c.shrub,seeds:c.shrubSeeds,growth:(i%4<2?.045:.12),germination:.04,mortality:.009,waterPerUnit:.4,minTemp:3,maxTemp:32}],nutrients:c.nutrients,water:c.water,space:18,temperature:climate.temperature,light:climate.light});
   c.grass=p.plants[0].biomass;c.grassSeeds=p.plants[0].seeds;c.shrub=p.plants[1].biomass;c.shrubSeeds=p.plants[1].seeds;c.nutrients=p.nutrients;c.water=p.water;c.detritus+=p.litter;growth+=p.grown;waterLoss+=p.waterUsed;
   // Herbivores, predators and pollinators share opening biomass. Waste is
   // recycled as detritus; food-web mortality transfers existing material.
   const food=trophicStep({biomass:[c.grass,c.shrub,c.grazer,c.predator,c.pollinator],links:[{prey:0,predator:2,request:encounterFeeding({consumer:c.grazer,prey:c.grass,maxIntake:.13,halfSaturation:2}),efficiency:.45},{prey:1,predator:4,request:encounterFeeding({consumer:c.pollinator,prey:c.shrub,maxIntake:.09,halfSaturation:1}),efficiency:.55},{prey:2,predator:3,request:encounterFeeding({consumer:c.predator,prey:c.grazer,maxIntake:.16,halfSaturation:1}),efficiency:.5}]});
   [c.grass,c.shrub,c.grazer,c.predator,c.pollinator]=food.biomass;c.detritus+=food.waste;consumed+=food.transfers.reduce((s,t)=>s+t.consumed,0);
   for(const [key,rate] of [["grazer",.025],["predator",.022],["pollinator",.024]]){const death=c[key]*rate;c[key]-=death;c.detritus+=death}
   const poll=pollinationStep({plants:[{biomass:c.grass,seedLimit:c.grass*.004,visitsRequired:1},{biomass:c.shrub,seedLimit:c.shrub*.006,visitsRequired:2}],visitors:[c.pollinator*.6],links:[{visitor:0,plant:0,request:c.grass*.04},{visitor:0,plant:1,request:c.shrub*.06}]});
   c.grass=poll.plants[0].biomass;c.shrub=poll.plants[1].biomass;c.grassSeeds+=poll.plants[0].seeds;c.shrubSeeds+=poll.plants[1].seeds;seeded+=poll.plants.reduce((s,p)=>s+p.seeds,0);
   if(disturbance&&day%180===90&&i%7===0){const d=disturbBiomass({biomass:[c.grass,c.shrub],damage:[.55,.3],ashFraction:.25,exportFraction:.04});[c.grass,c.shrub]=d.biomass;c.detritus+=d.detritus;c.nutrients+=d.ash;exported+=d.exported;fires++}
   const decay=decomposeDetritus({detritus:c.detritus,nutrients:c.nutrients,temperature:climate.temperature,moisture:c.water/14,rate:.14,leachFraction:soil.drained*.001});
   c.detritus=decay.detritus;c.nutrients=decay.nutrients;exported+=decay.leached;
  }
  relocate("grazer",.08,c=>c.grass/4,10);relocate("predator",.05,c=>c.grazer/2,6);relocate("pollinator",.06,c=>c.shrub/3,6);
  if(day%7===0){relocate("grassSeeds",.05,c=>c.nutrients/20-c.grass/18,8);relocate("shrubSeeds",.04,c=>c.nutrients/20-c.shrub/18,8)}
  const hydro=hydraulicStep({width,height,ground,water:surface,sediment,bedrock,outlets,evaporation:.1,flowRate:.2,capacity:.15,erosionRate:.025,depositionRate:.25});
  ground=hydro.ground;surface=hydro.water;sediment=hydro.sediment;waterLoss+=hydro.drainedWater+hydro.evaporated;sedimentLoss+=hydro.drainedSediment;
  const m=Math.abs(opening-mass()-exported),w=Math.abs(openingWater+waterInput-waterLoss-waterMass()),s=Math.abs(initialGround-ground.reduce((a,b)=>a+b,0)-sediment.reduce((a,b)=>a+b,0)-sedimentLoss);
  maxMassResidual=Math.max(maxMassResidual,m);maxWaterResidual=Math.max(maxWaterResidual,w);maxSolidResidual=Math.max(maxSolidResidual,s);
  if([m,w,s].some(v=>v>1e-6*Math.max(1,openingWater+waterInput+opening)))throw Error("landscape accounting");
  for(const c of cells)for(const k of [...keys,"water"])if(!Number.isFinite(c[k])||c[k]<-1e-8)throw Error("negative ecological stock");
  if(day%30===29||day===days-1)history.push(summary(day+1));
 }
 const rivers=drainage({width,height,elevation:Array.from(ground),streamThreshold:5});
 return {days,width,height,seed,drought,disturbance,opening,final:summary(days),history,growth,consumed,moved,seeded,fires,exported,maxMassResidual,maxWaterResidual,maxSolidResidual,streams:rivers.streams.length};
}
// Tectonic region -> local detail sampler, using existing kinematic model.
export function regionalGeologyFixture({seed=17,epochs=12}={}){
 if(!Number.isSafeInteger(epochs)||epochs<1||epochs>1000)throw Error("invalid epoch count");
 let domain=seedPlates({width:16,height:12,count:6,seed,wrapX:false}),fields=null;
 for(let i=0;i<epochs;i++){const plate=plateFields(domain);fields=geologicalStep({width:16,height:12,fields:plate,previous:fields});domain=advancePlates(domain)}
 const noise=createGeologyNoise({seed,relief:5}),sample=createRegionalTerrainSampler({width:16,height:12,elevation:fields.elevation,spacing:32,detail:(x,y)=>noise.sample(x,y).elevation});
 return {sample,fields,domain};
}
