// Deterministic event selection using a presentation-only RNG supplied by
// caller. No repetition until eligible alternatives exhausted when possible.
export function chooseAudioVariant({variants,history=[],avoidRecent=2,rng,pitchRange=[.96,1.04],gainRange=[.9,1]}){
 const id=v=>typeof v==="string"&&v.length>0&&v.length<=160,range=r=>Array.isArray(r)&&r.length===2&&r.every(v=>Number.isFinite(v)&&v>=0)&&r[0]<=r[1];
 if(!Array.isArray(variants)||!variants.length||variants.length>10000||!Array.isArray(history)||history.length>10000||!history.every(id)||!Number.isSafeInteger(avoidRecent)||avoidRecent<0||avoidRecent>10000||typeof rng!=="function"||!range(pitchRange)||pitchRange[0]===0||!range(gainRange))throw Error("invalid audio variant choice");
 const seen=new Set();for(const v of variants){if(!v||!id(v.id)||seen.has(v.id)||!Number.isFinite(v.weight)||v.weight<=0)throw Error("invalid audio variant");seen.add(v.id)}
 const recent=new Set(history.slice(Math.max(0,history.length-avoidRecent))),ordered=[...variants].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0),available=ordered.filter(v=>!recent.has(v.id)),pool=available.length?available:ordered,total=pool.reduce((s,v)=>s+v.weight,0);if(!Number.isFinite(total))throw Error("audio weight overflow");
 const random=()=>{const r=rng();if(!Number.isFinite(r)||r<0||r>=1)throw Error("invalid audio RNG");return r};
 let ticket=random()*total,chosen=pool.at(-1);for(const v of pool){if(ticket<v.weight){chosen=v;break}ticket-=v.weight}
 const pitch=pitchRange[0]+(pitchRange[1]-pitchRange[0])*random(),gain=gainRange[0]+(gainRange[1]-gainRange[0])*random();
 return {id:chosen.id,pitch,gain,repeatFallback:!available.length};
}
