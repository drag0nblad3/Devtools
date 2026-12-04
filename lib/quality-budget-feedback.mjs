// Portable reference kernel; see docs/advanced-game-systems-stage2.md.
export function adjustQualityBudget({samples,current,min,max,step,targetMs,deadbandMs,minSamples=10}){
 const uint=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(samples)||samples.length>100000||samples.some(x=>!Number.isFinite(x)||x<=0)||![current,min,max,step,minSamples].every(uint)||step===0||minSamples===0||min>current||current>max||!Number.isFinite(targetMs)||targetMs<=0||!Number.isFinite(deadbandMs)||deadbandMs<0||deadbandMs>=targetMs)throw Error("invalid quality feedback");
 if(samples.length<minSamples)return {status:"insufficient",budget:current};
 const sorted=[...samples].sort((a,b)=>a-b),p95=sorted[Math.ceil(sorted.length*.95)-1],median=sorted[Math.ceil(sorted.length*.5)-1];
 const budget=p95>targetMs+deadbandMs?Math.max(min,current-step):p95<targetMs-deadbandMs?current+Math.min(step,max-current):current;
 return {status:"complete",budget,p95,median,direction:budget>current?"increase":budget<current?"decrease":"hold"};
}
