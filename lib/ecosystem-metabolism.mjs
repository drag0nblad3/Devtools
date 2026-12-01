// Explicit energy/biomass budgets for an individual or homogeneous cohort.
// Food is a consumed biomass receipt, not a request or available world stock.
// Energy and structural mass are distinct units; energy is not converted to mass.
export function metabolismStep({mass,reserve,food,assimilation,energyPerFood,maintenance,activity=0,reserveCapacity,growthLimit=0,growthEnergy=1,minimumMass=0}){
 const ok=v=>Number.isFinite(v)&&v>=0&&v<=1e12;
 if(![mass,reserve,food,energyPerFood,maintenance,activity,reserveCapacity,growthLimit,growthEnergy,minimumMass].every(ok)||!Number.isFinite(assimilation)||assimilation<0||assimilation>1||growthEnergy<=0||minimumMass>mass||reserve>reserveCapacity)throw Error("invalid metabolism");
 const assimilated=food*assimilation,available=reserve+assimilated*energyPerFood,required=maintenance+activity;
 const spent=Math.min(available,required),deficit=required-spent,remaining=available-spent;
 const grown=deficit?0:Math.min(assimilated,growthLimit,remaining/growthEnergy),growthCost=grown*growthEnergy;
 // All food not retained as structure is returned as metabolic material;
 // no implicit mass loss for energy deficit, caller can apply mortality.
 const stored=Math.min(reserveCapacity,remaining-growthCost),excess=remaining-growthCost-stored;
 return {mass:mass+grown,reserve:stored,grown,deficit,starving:deficit>0,waste:food-grown,heat:spent+excess,energyResidual:available-stored-spent-excess-growthCost,massResidual:mass+food-(mass+grown)-(food-grown)};
}
