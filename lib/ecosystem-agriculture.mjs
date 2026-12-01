import {plantCompetition} from "./plant-competition.mjs";
import {soilWaterStep} from "./ecosystem-soil.mjs";
import {decomposeDetritus} from "./ecosystem-decomposition.mjs";
// Managed land is an optional aggregate patch, not an extra stock layered
// on top of the same wild biomass. All material pools share one unit.
// Explicit imported seed, feed, livestock and nutrients are boundary inputs.
const keys=["crop","seed","pasture","pastureSeed","livestock","feed","litter","nutrients"];
const qty=v=>Number.isFinite(v)&&v>=0&&v<=1e12,rate=v=>qty(v)&&v<=1,sum=s=>keys.reduce((a,k)=>a+s[k],0);
export function farmStep({stock,water,capacity=25,space=60,temperature=20,light=1,rain=4,irrigation=0,evaporation=1,inputs={},labor=0,sow=0,harvest=0,slaughter=0,seedReserve=1,livestockReserve=0,hoursPerUnit=1,grazing=.2,assimilation=.35,maintenance=.025,seedAllocation=.025,loss=.03,abandoned=false,productivity=1,infiltration=1,disturbance=0}){
 if(!stock||Object.keys(stock).length!==keys.length||!keys.every(k=>qty(stock[k]))||![water,capacity,space,rain,irrigation,evaporation,labor,sow,harvest,slaughter,seedReserve,livestockReserve,hoursPerUnit].every(qty)||hoursPerUnit===0||water>capacity||!Number.isFinite(temperature)||![light,grazing,assimilation,maintenance,seedAllocation,loss,productivity,infiltration,disturbance].every(rate)||typeof abandoned!=="boolean"||!inputs||Object.entries(inputs).some(([k,v])=>!["seed","pastureSeed","feed","livestock","nutrients"].includes(k)||!qty(v)))throw Error("invalid farm step");
 const s={...stock},before=sum(s),imported=Object.values(inputs).reduce((a,v)=>a+v,0);for(const [k,v] of Object.entries(inputs))s[k]+=v;
 let hours=labor;
 for(const k of ["crop","pasture"]){const killed=s[k]*disturbance;s[k]-=killed;s.litter+=killed}
 const planted=abandoned?0:Math.min(sow,Math.max(0,s.seed-seedReserve),Math.max(0,space-s.crop-s.pasture),hours/hoursPerUnit);s.seed-=planted;s.crop+=planted;hours-=planted*hoursPerUnit;
 const soil=soilWaterStep({water,capacity,rain:rain+irrigation,infiltration,evaporation,drainage:.15,demands:[]});
 const p=plantCompetition({plants:[{id:"crop",biomass:s.crop,seeds:0,growth:.24*productivity,germination:0,mortality:abandoned?.08:loss,waterPerUnit:.8,minTemp:5,maxTemp:38},{id:"pasture",biomass:s.pasture,seeds:s.pastureSeed,growth:.16*productivity,germination:.12,mortality:.025,waterPerUnit:.4,minTemp:-5,maxTemp:42}],nutrients:s.nutrients,water:soil.water,light,temperature,space});
 s.crop=p.plants[0].biomass;s.pasture=p.plants[1].biomass;s.pastureSeed=p.plants[1].seeds;s.nutrients=p.nutrients;s.litter+=p.litter;
 const seed=s.crop*seedAllocation*light,pastureSeed=s.pasture*.025*light;s.crop-=seed;s.seed+=seed;s.pasture-=pastureSeed;s.pastureSeed+=pastureSeed;
 // Feed demand is limited by existing animals; no automatic restocking.
 const demand=s.livestock*grazing,fromFeed=Math.min(s.feed,demand),fromPasture=Math.min(s.pasture,demand-fromFeed),consumed=fromFeed+fromPasture;
 s.feed-=fromFeed;s.pasture-=fromPasture;s.livestock+=consumed*assimilation;s.litter+=consumed*(1-assimilation);
 const shortage=demand?1-consumed/demand:0,death=s.livestock*Math.min(1,maintenance+.15*shortage);s.livestock-=death;s.litter+=death;
 const cropTaken=abandoned?0:Math.min(harvest,s.crop,hours/hoursPerUnit);s.crop-=cropTaken;hours-=cropTaken*hoursPerUnit;
 const animalsTaken=abandoned?0:Math.min(slaughter,Math.max(0,s.livestock-livestockReserve),hours/hoursPerUnit);s.livestock-=animalsTaken;hours-=animalsTaken*hoursPerUnit;
 const d=decomposeDetritus({detritus:s.litter,nutrients:s.nutrients,temperature,moisture:capacity?Math.min(1,p.water/capacity):0,rate:.08});s.litter=d.detritus;s.nutrients=d.nutrients;
 if(Object.values(s).some(v=>!qty(v)))throw Error("farm stock overflow");
 const exported=cropTaken+animalsTaken;
 return {stock:s,water:p.water,planted,consumed,death,harvest:{crop:cropTaken,livestock:animalsTaken},hoursLeft:Math.max(0,hours),imported,exported,runoff:soil.runoff+soil.drained,materialResidual:before+imported-exported-sum(s),waterResidual:water+rain+irrigation-p.water-soil.runoff-soil.drained-soil.evaporated-p.waterUsed};
}
