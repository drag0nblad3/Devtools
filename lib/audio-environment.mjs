// Relative acoustic mix intentions from explicit distance and occlusion.
// No ray casting, audio playback, physical room simulation or hidden sources.
export function planEnvironmentalAudio({listener,sources,maxVoices=32,speedOfSound=343}){
 const v=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite),u=x=>Number.isFinite(x)&&x>=0&&x<=1;
 if(!listener||!v(listener.position)||!v(listener.right)||Math.abs(Math.hypot(...listener.right)-1)>1e-6||!Array.isArray(sources)||sources.length>100000||!Number.isSafeInteger(maxVoices)||maxVoices<0||!Number.isFinite(speedOfSound)||speedOfSound<=0)throw Error("invalid acoustic inputs");
 const ids=new Set(),rows=[];
 for(const s of sources){if(!s||typeof s.id!=="string"||!s.id||ids.has(s.id)||!v(s.position)||!u(s.gain)||!u(s.occlusion)||!Number.isFinite(s.reference)||s.reference<=0||!Number.isFinite(s.maxDistance)||s.maxDistance<s.reference||!Number.isFinite(s.priority??0))throw Error("invalid source");ids.add(s.id);const delta=s.position.map((n,i)=>n-listener.position[i]),d=Math.hypot(...delta);if(!Number.isFinite(d))throw Error("distance overflow");if(d>s.maxDistance)continue;const gain=s.gain*Math.min(1,(s.reference/Math.max(s.reference,d))**2)*(1-.85*s.occlusion);if(gain<=0)continue;const pan=d?Math.max(-1,Math.min(1,delta.reduce((a,n,i)=>a+n/d*listener.right[i],0))):0;rows.push({id:s.id,gain,pan,cutoff:18000-16500*s.occlusion,delaySeconds:d/speedOfSound,priority:s.priority??0})}
 rows.sort((a,b)=>b.priority-a.priority||b.gain-a.gain||(a.id<b.id?-1:1));return {active:rows.slice(0,maxVoices),omitted:rows.slice(maxVoices).map(s=>s.id)};
}
