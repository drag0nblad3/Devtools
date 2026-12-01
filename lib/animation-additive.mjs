import {blendAnimationPoses} from "./animation-pose-blend.mjs";
// Apply local TRS deltas relative to an explicit reference pose. Rotation
// delta is reference^-1 * sample, postmultiplied onto the base local rotation.
const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const unit=v=>Number.isFinite(v)&&v>=0&&v<=1,normalize=q=>{const n=Math.hypot(...q);if(!Number.isFinite(n)||n<1e-12)throw Error("invalid quaternion");return q.map(v=>v/n)};
export function additiveAnimationPose({base,reference,sample,weight=1,mask=null,maxBones=10000}){
 if(!Array.isArray(base)||!Array.isArray(reference)||!Array.isArray(sample)||!unit(weight)||!Number.isSafeInteger(maxBones)||maxBones<0||maxBones>100000)throw Error("invalid additive pose");
 if(Math.max(base.length,reference.length,sample.length)>maxBones)return {status:"budget",bones:[]};
 const b=blendAnimationPoses({a:base,b:base,weight:0,maxBones}).bones,r=blendAnimationPoses({a:reference,b:sample,weight:0,maxBones}).bones,s=blendAnimationPoses({a:sample,b:sample,weight:0,maxBones}).bones;
 const ri=new Map(r.map(x=>[x.id,x])),si=new Map(s.map(x=>[x.id,x])),ids=new Set(b.map(x=>x.id));
 if(r.some(x=>!ids.has(x.id))||mask!==null&&(!mask||Object.entries(mask).some(([k,v])=>!ids.has(k)||!unit(v))))throw Error("incompatible additive bones");
 return {status:"complete",bones:b.map(x=>{
  const a=ri.get(x.id),z=si.get(x.id);if(!a)return x;
  const w=weight*(mask===null?1:Object.hasOwn(mask,x.id)?mask[x.id]:0);
  let delta=normalize(mul([-a.rotation[0],-a.rotation[1],-a.rotation[2],a.rotation[3]],z.rotation));if(delta[3]<0)delta=delta.map(v=>-v);
  const angle=Math.acos(Math.max(-1,Math.min(1,delta[3]))),sin=Math.sin(angle),q=sin>1e-8?[...delta.slice(0,3).map(v=>v*Math.sin(angle*w)/sin),Math.cos(angle*w)]:[0,0,0,1];
  const translation=x.translation.map((v,i)=>v+w*(z.translation[i]-a.translation[i])),scale=x.scale.map((v,i)=>v*Math.exp(w*Math.log(z.scale[i]/a.scale[i])));
  if(!translation.every(Number.isFinite)||!scale.every(v=>Number.isFinite(v)&&v>0))throw Error("additive pose overflow");
  return {id:x.id,translation,rotation:normalize(mul(x.rotation,q)).map(v=>v===0?0:v),scale};
 })};
}
