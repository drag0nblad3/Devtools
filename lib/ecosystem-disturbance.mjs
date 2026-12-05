// Explicit disturbance proposals; fire/flood/frost rules supplied by caller.
// Return biomass to detritus or exported mineral ash, with exact accounting.
export function disturbBiomass({biomass,damage,ashFraction=0,exportFraction=0}){
 if(!Array.isArray(biomass)||!Array.isArray(damage)||biomass.length!==damage.length||biomass.length>1000000||!biomass.every(v=>Number.isFinite(v)&&v>=0&&v<=1e12)||!damage.every(v=>Number.isFinite(v)&&v>=0&&v<=1)||![ashFraction,exportFraction].every(v=>Number.isFinite(v)&&v>=0&&v<=1)||ashFraction+exportFraction>1)throw Error("invalid disturbance");
 let killed=0;const next=biomass.map((v,i)=>{const amount=v*damage[i];killed+=amount;return v-amount});
 return {biomass:next,killed,ash:killed*ashFraction,exported:killed*exportFraction,detritus:killed*(1-ashFraction-exportFraction)};
}
