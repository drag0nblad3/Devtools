// Explicit discrete offspring escrow. A parent must transfer existing material
// and energy to a clutch; no birth on conception. Caller atomically consumes
// the clutch on hatching and owns its unique identity.
const qty=v=>Number.isFinite(v)&&v>=0&&v<=1e12;
export function conceiveClutch({parent,offspringMass,offspringEnergy,requested,gestation,day,id}){
 if(!parent||!qty(parent.mass)||!qty(parent.reserve)||!qty(parent.minimumMass)||parent.minimumMass>parent.mass||!qty(offspringMass)||offspringMass<=0||!qty(offspringEnergy)||offspringEnergy<=0||![requested,gestation,day].every(Number.isSafeInteger)||requested<0||requested>1000000||gestation<1||day<0||!Number.isSafeInteger(day+gestation)||typeof id!=="string"||!id)throw Error("invalid clutch");
 const count=Math.min(requested,Math.floor((parent.mass-parent.minimumMass)/offspringMass),Math.floor(parent.reserve/offspringEnergy));
 return {parent:{...parent,mass:parent.mass-count*offspringMass,reserve:parent.reserve-count*offspringEnergy},clutch:count?{id,count,mass:count*offspringMass,energy:count*offspringEnergy,due:day+gestation}:null};
}
export function resolveClutch({clutch,day,surviving}){
 if(!clutch||typeof clutch.id!=="string"||!clutch.id||!Number.isSafeInteger(clutch.count)||clutch.count<1||!qty(clutch.mass)||!qty(clutch.energy)||!Number.isSafeInteger(clutch.due)||!Number.isSafeInteger(day)||day<0||!Number.isSafeInteger(surviving)||surviving<0||surviving>clutch.count)throw Error("invalid clutch resolution");
 if(day<clutch.due)return {status:"pending",clutch:{...clutch}};
 const ratio=surviving/clutch.count;
 return {status:"resolved",clutch:null,newborn:{count:surviving,mass:clutch.mass*ratio,energy:clutch.energy*ratio},detritus:clutch.mass*(1-ratio),lostEnergy:clutch.energy*(1-ratio)};
}
