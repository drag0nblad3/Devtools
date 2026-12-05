// Marker crossings on an unwrapped, forward-only animation clock.
// Opening boundary excluded, closing included. Clip end and next loop start
// are distinct authored markers. Return no partial result if budget exceeded.
export function animationMarkers({duration,markers,from,to,loop=false,maxEvents=10000}){
 const finite=Number.isFinite;
 if(!finite(duration)||duration<=0||!finite(from)||!finite(to)||from<0||to<from||!Array.isArray(markers)||markers.length>10000||typeof loop!=="boolean"||!Number.isSafeInteger(maxEvents)||maxEvents<0||maxEvents>100000||to/duration>Number.MAX_SAFE_INTEGER-2)throw Error("invalid animation markers");
 const ids=new Set(),events=[];let count=0;
 for(const m of markers){
  if(!m||typeof m.id!=="string"||!m.id||ids.has(m.id)||!finite(m.time)||m.time<0||m.time>duration)throw Error("invalid marker");ids.add(m.id);
  const first=loop?Math.max(0,Math.floor((from-m.time)/duration)+1):0,last=loop?Math.floor((to-m.time)/duration):0;
  if(!loop&&!(m.time>from&&m.time<=to))continue;
  const n=Math.max(0,last-first+1);if(n>maxEvents-count)return {status:"budget",events:[]};count+=n;
  for(let k=first;k<=last;k++){const time=k*duration+m.time;if(time>from&&time<=to)events.push({id:m.id,time,loop:k})}
 }
 events.sort((a,b)=>a.time-b.time||a.loop-b.loop||(a.id<b.id?-1:a.id>b.id?1:0));
 return {status:"complete",events};
}
