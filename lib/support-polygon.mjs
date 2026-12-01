// Static support margin on the horizontal plane, using a convex hull.
// No dynamic stability, friction, force or tipping moment simulation.
export function evaluateSupportPolygon({contacts,center}){
 const v=p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e12);
 if(!Array.isArray(contacts)||contacts.length>10000||!contacts.every(v)||!v(center))throw Error("invalid support");
 const points=[...new Map(contacts.map(p=>[JSON.stringify(p),p.slice()])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 if(points.length<3)return {status:"degenerate",stable:false,hull:points,margin:null};
 function half(rows){const h=[];for(const p of rows){while(h.length>=2&&cross(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p)}return h}
 const hull=half(points).slice(0,-1).concat(half(points.slice().reverse()).slice(0,-1));
 if(hull.length<3)return {status:"degenerate",stable:false,hull,margin:null};
 let margin=Infinity;for(let i=0;i<hull.length;i++){const a=hull[i],b=hull[(i+1)%hull.length];margin=Math.min(margin,cross(a,b,center)/Math.hypot(b[0]-a[0],b[1]-a[1]))}
 return {status:"complete",stable:margin>=0,hull,margin};
}
