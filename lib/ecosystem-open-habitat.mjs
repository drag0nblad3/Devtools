import {plantCompetition} from "./plant-competition.mjs";
// Two vegetation guilds and seed pools, mineral nutrients and litter.
// Same mass convention as forestPatchStep; animals use the common adapter.
const keys=["herbs","shrubs","herbSeeds","shrubSeeds","litter","nutrients"];
const qty=v=>Number.isFinite(v)&&v>=0&&v<=1e12,ratio=v=>qty(v)&&v<=1;
export function openHabitatStep({stock,water,light=1,temperature=20,space=65,herbGrowth=.18,shrubGrowth=.08,waterScale=1,minTemp=-25,maxTemp=40,dormancy=0,disturbance=0,fireSensitivity=.5,litterDecay=.06}){
 if(!stock||!keys.every(k=>qty(stock[k]))||![water,space,waterScale].every(qty)||![light,herbGrowth,shrubGrowth,dormancy,disturbance,fireSensitivity,litterDecay].every(ratio)||![temperature,minTemp,maxTemp].every(Number.isFinite)||minTemp>=maxTemp)throw Error("invalid open habitat");
 const s=Object.fromEntries(keys.map(k=>[k,stock[k]])),before=keys.reduce((n,k)=>n+s[k],0),active=1-dormancy;
 const deadHerbs=s.herbs*disturbance,deadShrubs=s.shrubs*disturbance*fireSensitivity,killed=deadHerbs+deadShrubs;
 s.herbs-=deadHerbs;s.shrubs-=deadShrubs;s.litter+=killed;
 const shade=-Math.expm1(-s.shrubs/Math.max(1,space*.4));
 const p=plantCompetition({plants:[{id:"herbs",biomass:s.herbs,seeds:s.herbSeeds,growth:herbGrowth*active*(1-.55*shade),germination:.2*active,mortality:.035,waterPerUnit:.5*waterScale,minTemp,maxTemp},{id:"shrubs",biomass:s.shrubs,seeds:s.shrubSeeds,growth:shrubGrowth*active,germination:.08*active,mortality:.012,waterPerUnit:.35*waterScale,minTemp,maxTemp}],nutrients:s.nutrients,water,space,temperature,light});
 s.herbs=p.plants[0].biomass;s.shrubs=p.plants[1].biomass;s.herbSeeds=p.plants[0].seeds;s.shrubSeeds=p.plants[1].seeds;s.nutrients=p.nutrients;s.litter+=p.litter;
 const herbSeeds=s.herbs*.02*active*light,shrubSeeds=s.shrubs*.012*active*light;s.herbs-=herbSeeds;s.shrubs-=shrubSeeds;s.herbSeeds+=herbSeeds;s.shrubSeeds+=shrubSeeds;
 const decay=s.litter*litterDecay*Math.min(1,p.water/Math.max(1,space*.05))*Math.max(0,Math.min(1,temperature/20));s.litter-=decay;s.nutrients+=decay;
 const cover=-Math.expm1(-(s.herbs+s.shrubs)/Math.max(1,space*.5));
 return {stock:s,water:p.water,waterUsed:p.waterUsed,growth:p.grown,killed,cover,residual:before-keys.reduce((n,k)=>n+s[k],0)};
}
