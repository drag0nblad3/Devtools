// Analytic visual interpolation between already-resolved endpoints.
// Arc uses 4*t*(1-t) times a caller-supplied vector (peak at midpoint).
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
export function sampleProjectile({from,to,arc=[0,0,0],age,duration}){
 if(![from,to,arc].every(vec)||!Number.isFinite(age)||age<0||!Number.isFinite(duration)||duration<=0)throw Error("invalid projectile presentation");
 const t=Math.min(1,age/duration),position=from.map((v,i)=>v*(1-t)+to[i]*t+arc[i]*4*t*(1-t)),derivative=from.map((v,i)=>to[i]-v+arc[i]*4*(1-2*t)),n=Math.hypot(...derivative);
 if(!vec(position)||!Number.isFinite(n))throw Error("projectile overflow");
 return {position,direction:n>1e-12?derivative.map(v=>v/n):null,progress:t,finished:t===1};
}
