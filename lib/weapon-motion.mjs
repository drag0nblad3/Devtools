// Presentation-only weapon arc around an explicitly supplied pivot and axis.
// Does not resolve reach, collision, hit chance or damage.
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function sampleWeaponMotion({pivot,offset,axis,age,windup=.2,strike=.15,recovery=.3,startAngle=-.8,finishAngle=1.2}){
 if(![pivot,offset,axis].every(vec)||![age,windup,strike,recovery,startAngle,finishAngle].every(Number.isFinite)||age<0||windup<0||strike<=0||recovery<0||!Number.isFinite(windup+strike+recovery))throw Error("invalid weapon motion");
 const n=Math.hypot(...axis);if(n<1e-12||!Number.isFinite(n))throw Error("invalid weapon axis");
 const u=axis.map(v=>v/n),smooth=t=>t*t*(3-2*t);let angle,phase;
 if(age<windup){angle=startAngle*smooth(age/windup);phase="windup"}
 else if(age<windup+strike){angle=startAngle+(finishAngle-startAngle)*smooth((age-windup)/strike);phase="strike"}
 else if(age<windup+strike+recovery){angle=finishAngle*(1-smooth((age-windup-strike)/recovery));phase="recovery"}
 else{angle=0;phase="complete"}
 const c=Math.cos(angle),s=Math.sin(angle),d=dot(u,offset),v=cross(u,offset),position=pivot.map((p,i)=>p+offset[i]*c+v[i]*s+u[i]*d*(1-c));
 if(!vec(position)||!Number.isFinite(angle))throw Error("weapon motion overflow");
 return {position,rotation:[...u.map(v=>v*Math.sin(angle/2)),Math.cos(angle/2)],angle,phase};
}
