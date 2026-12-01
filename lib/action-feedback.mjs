// Analytic visual-only recoil and hit response, sampled at presentation age.
// Impacts never alter authoritative position, time, damage or action results.
const v3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
export function sampleActionFeedback({age,duration,direction=[0,0,1],distance=.15,rotation=.1,flash=1,shake=.02,frequency=8,seed=0}){
 if(![age,duration,distance,rotation,flash,shake,frequency].every(v=>Number.isFinite(v)&&v>=0)||duration===0||flash>1||!v3(direction)||!Number.isSafeInteger(seed))throw Error("invalid action feedback");
 const n=Math.hypot(...direction);if(n<1e-12||!Number.isFinite(n))throw Error("invalid feedback direction");
 const t=Math.min(1,age/duration),envelope=(1-t)**2,phase=(seed>>>0)/4294967296*Math.PI*2;
 const recoil=-distance*Math.sin(Math.PI*Math.min(1,t*2))*envelope;
 const oscillation=t===1?0:Math.sin(age*frequency*Math.PI*2+phase)*shake*envelope;
 return {translation:direction.map(v=>v/n*recoil),rotation:rotation*Math.sin(Math.PI*t)*envelope,flash:flash*envelope,shake:oscillation,finished:t===1};
}
