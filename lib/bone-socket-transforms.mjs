// Resolve rigid equipment sockets in explicit posed bone frames. Consumer
// supplies local affine transforms and owns attachment compatibility.
export function resolveBoneSockets({joints,sockets,maxSockets=10000}){
 const t=x=>typeof x==="string"&&x.length>0,m=x=>Array.isArray(x)&&x.length===16&&x.every(Number.isFinite)&&x[3]===0&&x[7]===0&&x[11]===0&&x[15]===1;
 if(!Array.isArray(joints)||joints.length>65535||!Array.isArray(sockets)||sockets.length>100000||!Number.isSafeInteger(maxSockets)||maxSockets<0)throw Error("invalid sockets");
 const map=new Map(),ids=new Set(),rows=[];
 for(const j of joints){if(!j||!t(j.id)||map.has(j.id)||!m(j.matrix))throw Error("invalid joint");map.set(j.id,j.matrix)}
 for(const s of sockets){if(!s||!t(s.id)||ids.has(s.id)||!map.has(s.bone)||!m(s.local))throw Error("invalid socket");ids.add(s.id);if(rows.length>=maxSockets)return {status:"budget",sockets:[],processed:rows.length};const a=map.get(s.bone),b=s.local,world=Array.from({length:16},(_,i)=>{const row=i%4,col=i>>2;return a[row]*b[col*4]+a[4+row]*b[col*4+1]+a[8+row]*b[col*4+2]+a[12+row]*b[col*4+3]});if(!m(world))throw Error("socket overflow");rows.push({id:s.id,bone:s.bone,matrix:world})}
 return {status:"complete",sockets:rows,processed:rows.length};
}
