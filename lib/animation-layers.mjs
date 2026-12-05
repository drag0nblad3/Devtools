import {blendAnimationPoses} from "./animation-pose-blend.mjs";
// Ordered override layers, optional per-bone masks. All local poses share
// the same skeleton and rest convention. No additive or root-motion authority.
export function layerAnimationPoses({base,layers,maxBones=10000,maxBlends=100000}){
 const unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
 if(!Array.isArray(base)||!Array.isArray(layers)||layers.length>128||![maxBones,maxBlends].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000))throw Error("invalid animation layers");
 if(base.length>maxBones||base.length*layers.length>maxBlends)return {status:"budget",bones:[]};
 let bones=blendAnimationPoses({a:base,b:base,weight:0,maxBones}).bones;
 const ids=new Set(bones.map(b=>b.id)),names=new Set();
 for(const l of layers){
  if(!l||typeof l.id!=="string"||!l.id||names.has(l.id)||!unit(l.weight)||!Array.isArray(l.pose)||l.pose.length>maxBones||l.mask!==undefined&&(!l.mask||Object.entries(l.mask).some(([k,v])=>!ids.has(k)||!unit(v))))throw Error("invalid pose layer");names.add(l.id);
  const by=new Map();for(const b of l.pose){if(!b||!ids.has(b.id)||by.has(b.id))throw Error("unknown or duplicate layer bone");by.set(b.id,b)}
  bones=bones.map(b=>{const target=by.get(b.id);if(!target)return b;const weight=l.weight*(l.mask===undefined?1:Object.hasOwn(l.mask,b.id)?l.mask[b.id]:0);return blendAnimationPoses({a:[b],b:[target],weight,maxBones:1}).bones[0]});
 }
 return {status:"complete",bones};
}
