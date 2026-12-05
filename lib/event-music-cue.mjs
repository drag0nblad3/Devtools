// See docs/advanced-game-systems-stage5.md.
export function planEventMusicCue({tick,barTicks,current,requests,allowed,minHoldBars=1}){
 const u=n=>Number.isSafeInteger(n)&&n>=0,id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
 if(!u(tick)||!u(barTicks)||barTicks===0||!u(minHoldBars)||!Array.isArray(allowed)||!allowed.every(id)||!Array.isArray(requests)||requests.length>10000||!current||!id(current.cue)||!u(current.startedAt)||current.startedAt>tick||!allowed.includes(current.cue))throw Error("invalid cue request");
 const seen=new Set();for(const r of requests){if(!id(r?.id)||seen.has(r.id)||!allowed.includes(r.cue)||!Number.isFinite(r.priority)||!u(r.tick)||r.tick>tick||!u(r.expires)||r.expires<r.tick)throw Error("invalid cue");seen.add(r.id)}
 const boundary=Math.ceil(tick/barTicks)*barTicks,earliest=current.startedAt+minHoldBars*barTicks;
 if(!u(boundary)||!u(earliest))throw Error("timeline overflow");
 const at=Math.max(boundary,Math.ceil(earliest/barTicks)*barTicks);
 if(!u(at))throw Error("timeline overflow");
 const eligible=requests.filter(r=>r.expires>=at).sort((a,b)=>b.priority-a.priority||b.tick-a.tick||(a.id<b.id?-1:1));
 if(!eligible.length||eligible[0].cue===current.cue)return {status:"hold",cue:current.cue};
 return {status:"proposed",cue:eligible[0].cue,request:eligible[0].id,at};
}
