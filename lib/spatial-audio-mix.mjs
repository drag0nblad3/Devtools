// Distance, stereo pan and caller-observed obstruction mix targets.
// Not an acoustic propagation solver. Listener right vector is normalized.
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
export function spatialAudioMix({listener,right,source,near=1,far=25,occlusion=0,minimumGain=.15}){
 if(!vec(listener)||!vec(right)||!vec(source)||![near,far,occlusion,minimumGain].every(Number.isFinite)||near<0||far<=near||occlusion<0||occlusion>1||minimumGain<0||minimumGain>1)throw Error("invalid spatial audio");
 const d=source.map((v,i)=>v-listener[i]),distance=Math.hypot(...d),n=Math.hypot(...right);if(!Number.isFinite(distance)||!Number.isFinite(n)||n<1e-12)throw Error("invalid spatial audio vectors");
 const t=Math.max(0,Math.min(1,(distance-near)/(far-near))),attenuation=(1-t)**2,pan=distance?Math.max(-1,Math.min(1,d.reduce((s,v,i)=>s+(v/distance)*(right[i]/n),0))):0,gain=attenuation*(1-occlusion*(1-minimumGain));
 return {distance,gain,pan,left:gain*Math.sqrt((1-pan)/2),right:gain*Math.sqrt((1+pan)/2),lowpass:1-.8*occlusion};
}
