export function quaternion(q){
 if(!Array.isArray(q)||q.length!==4||!q.every(Number.isFinite)||Math.hypot(...q)<1e-10)throw Error("invalid quaternion");
 const l=Math.hypot(...q);return q.map(x=>x/l);
}

export function slerp(a,b,t){
 a=quaternion(a);b=quaternion(b);
 if(!Number.isFinite(t)||t<0||t>1)throw Error("invalid interpolation weight");
 let dot=a.reduce((s,v,i)=>s+v*b[i],0);if(dot<0){b=b.map(v=>-v);dot=-dot;}
 dot=Math.min(1,Math.max(-1,dot));
 if(dot>.9995)return quaternion(a.map((v,i)=>v+(b[i]-v)*t));
 const angle=Math.acos(dot),d=Math.sin(angle),x=Math.sin((1-t)*angle)/d,y=Math.sin(t*angle)/d;
 return quaternion(a.map((v,i)=>x*v+y*b[i]));
}

export function normalizeClip(input){
 const {id,duration,loop=false,tracks,events=[]}=input;
 if(typeof id!=="string"||! /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(id)||!Number.isFinite(duration)||duration<.01||duration>120||typeof loop!=="boolean"||!Array.isArray(tracks)||!tracks.length||tracks.length>256||!Array.isArray(events)||events.length>512)throw Error("invalid clip");
 const used=new Set(),out=[];
 for(const t of tracks){
   if(typeof t.path!=="string"||t.path.length>240||!t.path.split("/").every(p=>/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(p))||!["position","rotation"].includes(t.channel)||!Array.isArray(t.keys)||t.keys.length<2||t.keys.length>1024)throw Error("invalid track");
   const id=t.path+":"+t.channel;if(used.has(id))throw Error("duplicate track "+id);used.add(id);
   const keys=[];let prev=-1;
   for(const k of t.keys){
     if(!Number.isFinite(k.time)||k.time<0||k.time>duration||k.time<=prev)throw Error("invalid key time "+id);prev=k.time;
     let v=k.value;
     if(t.channel==="rotation"){v=quaternion(v);if(keys.length&&keys.at(-1).value.reduce((s,x,i)=>s+x*v[i],0)<0)v=v.map(x=>-x)}
     else if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw Error("invalid position");
     keys.push({time:k.time,value:v.slice()});
   }
   if(keys[0].time!==0||keys.at(-1).time!==duration)throw Error("track must span clip duration");
   if(loop){const a=keys[0].value,b=keys.at(-1).value;
     const closed=t.channel==="rotation"?Math.abs(a.reduce((s,v,i)=>s+v*b[i],0))>=1-1e-6:a.every((v,i)=>Math.abs(v-b[i])<1e-6);
     if(!closed)throw Error("loop endpoints differ: "+id);
   }
   out.push({path:t.path,channel:t.channel,keys});
 }
 const marks=events.map(e=>{if(typeof e.id!=="string"||! /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(e.id)||!Number.isFinite(e.time)||e.time<0||e.time>duration||(loop&&e.time===duration))throw Error("invalid event");return {id:e.id,time:e.time}}).sort((a,b)=>a.time-b.time||a.id.localeCompare(b.id,"en"));
 return {id,duration,loop,tracks:out,events:marks};
}

export function sampleClip(clip,time){
 if(!Number.isFinite(time))throw Error("invalid sample time");
 const t=clip.loop?((time%clip.duration)+clip.duration)%clip.duration:Math.max(0,Math.min(clip.duration,time)),pose=[];
 for(const track of clip.tracks){
   let hi=track.keys.findIndex(k=>k.time>=t);if(hi<0)hi=track.keys.length-1;
   const b=track.keys[hi],a=track.keys[Math.max(0,hi-1)],w=b.time===a.time?0:(t-a.time)/(b.time-a.time);
   pose.push({path:track.path,channel:track.channel,value:track.channel==="rotation"?slerp(a.value,b.value,w):a.value.map((v,i)=>v+(b.value[i]-v)*w)});
 }
 return pose;
}

export function blendPose(a,b,weight){
 if(!Number.isFinite(weight)||weight<0||weight>1||a.length!==b.length)throw Error("incompatible pose blend");
 const keys=new Map(b.map(t=>[t.path+":"+t.channel,t]));
 if(keys.size!==b.length)throw Error("duplicate blend channel");
 const seen=new Set();
 return a.map(t=>{const id=t.path+":"+t.channel,u=keys.get(id);if(!u||seen.has(id))throw Error("missing or duplicate channel "+id);seen.add(id);return {path:t.path,channel:t.channel,value:t.channel==="rotation"?slerp(t.value,u.value,weight):t.value.map((v,i)=>v+(u.value[i]-v)*weight)};});
}

export function eventCrossings(clip,from,to){
 if(![from,to].every(Number.isFinite)||from<0||to<from||(clip.loop&&(to-from)/clip.duration>100))throw Error("invalid event window");
 const out=[];
 if(!clip.loop){for(const e of clip.events)if(e.time>from&&e.time<=to)out.push({...e,absoluteTime:e.time});return out;}
 for(let cycle=Math.floor(from/clip.duration);cycle<=Math.floor(to/clip.duration);cycle++)for(const e of clip.events){
   const absoluteTime=cycle*clip.duration+e.time;
   if(absoluteTime>from&&absoluteTime<=to)out.push({...e,absoluteTime});
 }
 return out.sort((a,b)=>a.absoluteTime-b.absoluteTime||a.id.localeCompare(b.id,"en"));
}
