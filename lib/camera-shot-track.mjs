// Pure cinematic camera sampling. Position and look target are interpolated,
// not camera authority. Collision ray/sphere cast is supplied by consumer.
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
const mix=(a,b,t)=>a+(b-a)*t;
export function sampleCameraTrack({shots,time}){
 if(!Array.isArray(shots)||!shots.length||shots.length>10000||!Number.isFinite(time))throw Error("invalid camera track");
 let last=-Infinity;for(const s of shots){if(!s||!Number.isFinite(s.time)||s.time<=last||!vec(s.position)||!vec(s.target)||!Number.isFinite(s.fov)||s.fov<=0||s.fov>=180||!["linear","smooth","cut"].includes(s.ease??"smooth"))throw Error("invalid camera shot");last=s.time}
 const sample=s=>({position:[...s.position],target:[...s.target],fov:s.fov});
 if(time<=shots[0].time)return sample(shots[0]);if(time>=last)return sample(shots.at(-1));
 let lo=0,hi=shots.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(shots[m].time<=time)lo=m;else hi=m}
 const a=shots[lo],b=shots[hi];let t=(time-a.time)/(b.time-a.time);if((a.ease??"smooth")==="smooth")t=t*t*(3-2*t);else if(a.ease==="cut")t=0;
 return {position:a.position.map((v,i)=>mix(v,b.position[i],t)),target:a.target.map((v,i)=>mix(v,b.target[i],t)),fov:mix(a.fov,b.fov,t)};
}
export function avoidCameraObstruction({target,desired,previousDistance,hitDistance=null,padding=.2,recovery=.2}){
 if(!vec(target)||!vec(desired)||!Number.isFinite(previousDistance)||previousDistance<0||hitDistance!==null&&(!Number.isFinite(hitDistance)||hitDistance<0)||!Number.isFinite(padding)||padding<0||!unit(recovery))throw Error("invalid camera obstruction");
 const delta=desired.map((v,i)=>v-target[i]),length=Math.hypot(...delta);if(!Number.isFinite(length))throw Error("camera distance overflow");
 const safe=hitDistance===null?length:Math.min(length,Math.max(0,hitDistance-padding)),distance=safe<previousDistance?safe:mix(previousDistance,safe,recovery);
 return {position:target.map((v,i)=>v+(length?delta[i]*distance/length:0)),distance,obstructed:safe<length};
}
