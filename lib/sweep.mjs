export function sweep(spec,segments=spec.segments){
 if(!Number.isInteger(segments)||segments<3||segments>128)throw Error("invalid sweep resolution");
 const p=spec.path;
 if(!Array.isArray(p)||p.length<2||p.length>128)throw Error("expected 2..128 path stations");
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const norm=a=>{const l=Math.hypot(...a);if(!Number.isFinite(l)||l<1e-9)throw Error("degenerate sweep frame");return mul(a,1/l)};
 for(const s of p)if(!Array.isArray(s.at)||s.at.length!==3||!s.at.every(Number.isFinite)||!Number.isFinite(s.rx)||!Number.isFinite(s.rz)||s.rx<=0||s.rz<=0||!Number.isFinite(s.twist??0))throw Error("invalid sweep station");
 const directions=p.slice(1).map((s,i)=>norm(sub(s.at,p[i].at)));
 const vertices=[],faces=[],smooth=[];
 let u,previous;
 for(let j=0;j<p.length;j++){
   const t=j===0?directions[0]:j===p.length-1?directions.at(-1):norm(add(directions[j-1],directions[j]));
   if(j>0&&j<p.length-1&&dot(directions[j-1],directions[j])<0.5)throw Error("sweep turn exceeds 60 degrees; subdivide path");
   if(!u){const axis=[0,1,2].sort((a,b)=>Math.abs(t[a])-Math.abs(t[b]))[0];const seed=[0,0,0];seed[axis]=1;u=norm(sub(seed,mul(t,dot(seed,t))));}
   else {
     // Minimal rotation transport (Rodrigues without an angle calculation).
     const v=cross(previous,t),d=dot(previous,t);
     if(d<-.999999)throw Error("reversed sweep");
     u=norm(add(add(u,cross(v,u)),mul(cross(v,cross(v,u)),1/(1+d))));
     u=norm(sub(u,mul(t,dot(u,t))));
   }
   previous=t;
   const w=cross(u,t),s=p[j];
   for(let i=0;i<segments;i++){
     const a=i*2*Math.PI/segments+(s.twist??0);
     vertices.push(add(s.at,add(mul(u,Math.cos(a)*s.rx),mul(w,Math.sin(a)*s.rz))));
   }
 }
 const face=(a,b,c,g)=>{faces.push([a,b,c]);smooth.push(g)};
 for(let j=0;j<p.length-1;j++)for(let i=0;i<segments;i++){
   const a=j*segments+i,b=j*segments+(i+1)%segments,c=b+segments,d=a+segments;
   face(a,c,b,1);face(a,d,c,1);
 }
 const last=(p.length-1)*segments,bot=vertices.length,top=bot+1;
 vertices.push(p[0].at.slice(),p.at(-1).at.slice());
 for(let i=0;i<segments;i++){const n=(i+1)%segments;face(bot,i,n,0);face(top,last+n,last+i,0);}
 return {vertices,faces,smooth};
}
