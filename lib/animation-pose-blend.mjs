// Blend explicitly compatible local TRS poses with shortest-arc normalized
// quaternion interpolation. Rest/retarget compatibility is caller authority.
export function blendAnimationPoses({a,b,weight,maxBones=10000}){
 const t=x=>typeof x==="string"&&x.length>0,v=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(Number.isFinite),u=x=>Number.isFinite(x)&&x>=0&&x<=1;
 if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length||a.length>100000||!u(weight)||!Number.isSafeInteger(maxBones)||maxBones<0)throw Error("invalid pose blend");
 if(a.length>maxBones)return {status:"budget",bones:[]};
 const norm=q=>{const n=Math.hypot(...q);if(!Number.isFinite(n)||n<1e-12)throw Error("zero quaternion");return q.map(x=>x/n)},lerp=(x,y)=>x.map((n,i)=>n*(1-weight)+y[i]*weight);
 function index(rows){const m=new Map();for(const x of rows){if(!x||!t(x.id)||m.has(x.id)||!v(x.translation,3)||!v(x.rotation,4)||!v(x.scale,3)||x.scale.some(s=>s<=0))throw Error("invalid bone pose");m.set(x.id,x)}return m}
 const aa=index(a),bb=index(b),bones=[];
 for(const [id,x] of aa){const y=bb.get(id);if(!y)throw Error("incompatible poses");let qa=norm(x.rotation),qb=norm(y.rotation);const dot=qa.reduce((s,n,i)=>s+n*qb[i],0);if(dot<0)qb=qb.map(n=>-n);const translation=lerp(x.translation,y.translation),scale=lerp(x.scale,y.scale),rotation=norm(lerp(qa,qb)).map(x=>x===0?0:x);if(!v(translation,3)||!v(scale,3))throw Error("blend overflow");bones.push({id,translation,rotation,scale})}
 return {status:"complete",bones};
}
