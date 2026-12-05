// Analytic two-bone target with explicit pole and bounded reach.
// Rest axes and coordinate frames belong to the consumer.
export function solveTwoBoneIK({origin,target,pole,upper,lower}){
 const v=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite),n=x=>Number.isFinite(x)&&x>0&&x<=1e9;
 if(![origin,target,pole].every(v)||!n(upper)||!n(lower)||Math.min(upper,lower)<1e-8)throw Error("invalid IK");
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),add=(a,b)=>a.map((x,i)=>x+b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),norm=a=>{const l=Math.hypot(...a);if(!Number.isFinite(l)||l===0)throw Error("invalid direction");return mul(a,1/l)};
 const offset=sub(target,origin),requested=Math.hypot(...offset);if(!Number.isFinite(requested))throw Error("target overflow");
 const d=requested>1e-12?norm(offset):[0,0,1],epsilon=Math.min(upper,lower)*1e-6,reach=Math.max(Math.abs(upper-lower)+epsilon,Math.min(upper+lower-epsilon,requested));
 let bend=sub(pole,origin);bend=sub(bend,mul(d,dot(bend,d)));if(Math.hypot(...bend)<1e-10){const axis=Math.abs(d[1])<.9?[0,1,0]:[1,0,0];bend=sub(axis,mul(d,dot(axis,d)))}bend=norm(bend);
 const along=(upper*upper-lower*lower+reach*reach)/(2*reach),height=Math.sqrt(Math.max(0,upper*upper-along*along)),joint=add(origin,add(mul(d,along),mul(bend,height))),end=add(origin,mul(d,reach));
 if(!v(joint)||!v(end))throw Error("IK overflow");return {joint,end,requested,reach,clamped:Math.abs(reach-requested)>epsilon*.5,error:Math.hypot(...sub(target,end))};
}
