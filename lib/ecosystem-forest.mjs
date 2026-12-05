import {plantCompetition} from "./plant-competition.mjs";
// A forest patch has three age/size biomass classes, seed bank, litter and
// mineral stock. No tree entities. Rates are fractions per simulation tick.
const keys=["seeds","young","saplings","mature","litter","nutrients"];
const qty=v=>Number.isFinite(v)&&v>=0&&v<=1e12,ratio=v=>qty(v)&&v<=1;
export function forestPatchStep({stock,water,light=1,temperature=20,space=100,growth=.12,youngMaturation=.12,saplingMaturation=.025,seedRate=.015,disturbance=0,litterDecay=.06,minTemp=0,maxTemp=38,waterScale=1,dormancy=0}){
 if(!stock||!keys.every(k=>qty(stock[k]))||!qty(water)||!qty(space)||!Number.isFinite(temperature)||![minTemp,maxTemp].every(Number.isFinite)||minTemp>=maxTemp||!qty(waterScale)||![light,growth,youngMaturation,saplingMaturation,seedRate,disturbance,litterDecay,dormancy].every(ratio))throw Error("invalid forest patch");
 const s=Object.fromEntries(keys.map(k=>[k,stock[k]])),before=keys.reduce((a,k)=>a+s[k],0);
 const openingCover=-Math.expm1(-s.mature/Math.max(1,space*.4));
 let killed=0;for(const k of ["young","saplings","mature"]){const dead=s[k]*disturbance*(k==="mature"?.8:1);s[k]-=dead;s.litter+=dead;killed+=dead}
 const active=1-dormancy;
 const p=plantCompetition({plants:[{id:"young",biomass:s.young,seeds:s.seeds,growth:growth*active*(1-.75*openingCover),germination:.15*active*(1-.8*openingCover),mortality:.04,waterPerUnit:.7*waterScale,minTemp,maxTemp},{id:"saplings",biomass:s.saplings,growth:growth*active*.75*(1-.45*openingCover),mortality:.018,waterPerUnit:.5*waterScale,minTemp,maxTemp},{id:"mature",biomass:s.mature,growth:growth*active*.35,mortality:.004,waterPerUnit:.3*waterScale,minTemp:minTemp-5,maxTemp:maxTemp+2}],nutrients:s.nutrients,water,space,temperature,light});
 [s.young,s.saplings,s.mature]=p.plants.map(x=>x.biomass);s.seeds=p.plants[0].seeds;s.litter+=p.litter;s.nutrients=p.nutrients;
 const advanceYoung=s.young*youngMaturation*active,advanceSaplings=s.saplings*saplingMaturation*active;s.young-=advanceYoung;s.saplings+=advanceYoung-advanceSaplings;s.mature+=advanceSaplings;
 const seeds=s.mature*seedRate*light*active;s.mature-=seeds;s.seeds+=seeds;
 const decay=s.litter*litterDecay*Math.min(1,water/(1+space*.05))*Math.max(0,Math.min(1,temperature/20));s.litter-=decay;s.nutrients+=decay;
 const cover=-Math.expm1(-(s.mature+s.saplings*.4)/Math.max(1,space*.4));
 return {stock:s,water:p.water,waterUsed:p.waterUsed,growth:p.grown,killed,cover,stage:cover>=.65?"closed forest":cover>=.2?"woodland":s.young+s.saplings+s.mature>0?"regrowth":"open",residual:before-keys.reduce((a,k)=>a+s[k],0)};
}
