import {populationStep} from "./population-process.mjs";
// Species-neutral age/stage transitions and food-limited reproduction.
// Actual available reproductive food is debited only for accepted births.
export function lifeCycleStep({stages,transitions,breeders,birthStage,food,foodPerBirth,fecundity,maxUnits=1000000},rng){
 const q=Number.isSafeInteger;
 if(!Array.isArray(stages)||!stages.length||!Array.isArray(breeders)||new Set(breeders).size!==breeders.length||typeof birthStage!=="string"||!q(food)||food<0||!q(foodPerBirth)||foodPerBirth<1||!Number.isFinite(fecundity)||fecundity<0||fecundity>1000)throw Error("invalid life cycle");
 const by=new Map(stages.map(s=>[s.id,s]));if(!by.has(birthStage)||breeders.some(id=>!by.has(id)))throw Error("unknown life stage");
 const adults=breeders.reduce((n,id)=>n+by.get(id).count,0),births=Math.min(1000000,Math.floor(adults*fecundity),Math.floor(food/foodPerBirth));
 const r=populationStep({groups:stages.map(s=>({...s,births:s.id===birthStage?births:0})),transitions,maxUnits},rng);
 if(r.status!=="complete")return r;
 return {...r,foodRemaining:food-r.births*foodPerBirth,foodUsed:r.births*foodPerBirth};
}
