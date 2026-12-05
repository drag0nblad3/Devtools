// Plant biomass is expressed in a common nutrient-equivalent unit.
// Growth is limited by seed/established biomass, shared water, light,
// mineral nutrients and available space. Death returns organic matter.
export function plantCompetition({plants,nutrients,water,light=1,space,temperature}){
 const ok=v=>Number.isFinite(v)&&v>=0&&v<=1e12,ratio=v=>Number.isFinite(v)&&v>=0&&v<=1;
 if(!Array.isArray(plants)||plants.length>4096||![nutrients,water,space].every(ok)||!ratio(light)||!Number.isFinite(temperature))throw Error("invalid plant competition");
 const ids=new Set();let occupied=0;const rows=plants.map(p=>{
  if(!p||typeof p.id!=="string"||!p.id||ids.has(p.id)||!ok(p.biomass)||!ok(p.seeds??0)||!ratio(p.growth)||!ratio(p.germination??0)||!ratio(p.mortality)||!ok(p.waterPerUnit)||!Number.isFinite(p.minTemp)||!Number.isFinite(p.maxTemp)||p.minTemp>=p.maxTemp)throw Error("invalid plant");
  ids.add(p.id);const suitable=temperature>=p.minTemp&&temperature<=p.maxTemp;
  const dead=p.biomass*Math.min(1,p.mortality+(suitable?0:.1)),surviving=p.biomass-dead;
  const germinated=suitable?Math.min(p.seeds??0,(p.seeds??0)*(p.germination??0)*light):0;
  occupied+=surviving;
  return {id:p.id,dead,surviving,seeds:p.seeds??0,germinated,growth:suitable?surviving*p.growth*light:0,waterPerUnit:p.waterPerUnit};
 });
 // Germination transfers existing seed biomass; no nutrient creation.
 const seedDemand=rows.reduce((a,p)=>a+p.germinated,0),free=Math.max(0,space-occupied),seedFactor=seedDemand>free?free/seedDemand:1;
 let seedlings=0;for(const p of rows){p.germinated*=seedFactor;p.surviving+=p.germinated;p.seeds-=p.germinated;seedlings+=p.germinated}
 const demand=rows.reduce((a,p)=>a+p.growth,0),waterDemand=rows.reduce((a,p)=>a+p.growth*p.waterPerUnit,0);
 const factor=Math.min(1,demand?nutrients/demand:1,demand?Math.max(0,free-seedlings)/demand:1,waterDemand?water/waterDemand:1);
 let grown=0,waterUsed=0,litter=0;
 const next=rows.map(p=>{const growth=p.growth*factor;grown+=growth;waterUsed+=growth*p.waterPerUnit;litter+=p.dead;return {id:p.id,biomass:p.surviving+growth,seeds:p.seeds,growth,germinated:p.germinated,dead:p.dead}});
 return {plants:next,nutrients:Math.max(0,nutrients-grown),water:Math.max(0,water-waterUsed),grown,waterUsed,litter,spaceUsed:occupied+seedlings+grown};
}
