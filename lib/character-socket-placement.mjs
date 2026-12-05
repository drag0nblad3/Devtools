// Portable reference kernel; see docs/advanced-game-systems-stage4.md.
export function composeCharacterSockets({sockets,attachments}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160,vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e9);
 const quat=q=>Array.isArray(q)&&q.length===4&&q.every(Number.isFinite)&&Math.abs(Math.hypot(...q)-1)<1e-6;
 const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
 const norm=q=>{const n=Math.hypot(...q);return q.map(x=>x/n)};
 if(!Array.isArray(sockets)||sockets.length>4096||!Array.isArray(attachments)||attachments.length>4096)throw Error("invalid socket request");
 const by=new Map(),ids=new Set(),used=new Set(),out=[];
 for(const s of sockets){if(!id(s?.id)||by.has(s.id)||!id(s.kind)||!vec(s.position)||!quat(s.rotation)||!Number.isFinite(s.scale)||s.scale<=0||s.scale>1e6)throw Error("invalid socket");by.set(s.id,s)}
 for(const a of attachments){if(!id(a?.id)||ids.has(a.id)||!id(a.socket)||used.has(a.socket)||!id(a.kind)||!vec(a.offset)||!quat(a.rotation)||!Number.isFinite(a.scale)||a.scale<=0||a.scale>1e6)throw Error("invalid attachment");ids.add(a.id);used.add(a.socket);const s=by.get(a.socket);if(!s||s.kind!==a.kind)return {status:"incompatible",attachment:a.id,placements:[]};
  const q=norm(s.rotation),offset=a.offset.map(x=>x*s.scale),rot=mul(mul(q,[...offset,0]),[-q[0],-q[1],-q[2],q[3]]);
  out.push({id:a.id,socket:a.socket,position:s.position.map((v,i)=>v+rot[i]),rotation:norm(mul(q,a.rotation)),scale:s.scale*a.scale});
 }
 return {status:"complete",placements:out};
}
