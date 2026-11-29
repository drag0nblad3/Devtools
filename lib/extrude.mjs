export function extrude(input,depth){
 if(!Array.isArray(input)||input.length<3||input.length>256||!Number.isFinite(depth)||depth<=0)throw Error("invalid extrusion");
 let p=input.map(v=>{if(!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite))throw Error("invalid polygon vertex");return v.slice()});
 const scale=Math.max(...[0,1].map(k=>Math.max(...p.map(v=>v[k]))-Math.min(...p.map(v=>v[k]))));
 if(!(scale>0))throw Error("empty polygon");
 const eps=scale*scale*1e-10,dist=scale*1e-10;
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const on=(a,b,c)=>Math.abs(cross(a,b,c))<=eps&&[0,1].every(k=>c[k]>=Math.min(a[k],b[k])-dist&&c[k]<=Math.max(a[k],b[k])+dist);
 const intersects=(a,b,c,d)=>{const x=cross(a,b,c),y=cross(a,b,d),z=cross(c,d,a),w=cross(c,d,b);return ((x>eps&&y< -eps||x< -eps&&y>eps)&&(z>eps&&w< -eps||z< -eps&&w>eps))||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b)};
 for(let i=0;i<p.length;i++){
   const a=p[i],b=p[(i+1)%p.length];
   if(Math.hypot(a[0]-b[0],a[1]-b[1])<=dist)throw Error("duplicate adjacent polygon point");
   for(let j=i+1;j<p.length;j++)if(j!==i+1&&!(i===0&&j===p.length-1)&&intersects(a,b,p[j],p[(j+1)%p.length]))throw Error("self intersecting polygon");
 }
 // Remove redundant straight-line vertices, not reversals.
 let changed=true;
 while(changed&&p.length>3){changed=false;for(let i=0;i<p.length;i++){const a=p[(i+p.length-1)%p.length],b=p[i],c=p[(i+1)%p.length];if(on(a,c,b)){p.splice(i,1);changed=true;break}}}
 const area=p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0)/2;
 if(Math.abs(area)<=eps)throw Error("zero area polygon");if(area<0)p.reverse();
 const n=p.length,remaining=p.map((_,i)=>i),tri=[];
 const inside=(a,b,c,q)=>cross(a,b,q)>=-eps&&cross(b,c,q)>=-eps&&cross(c,a,q)>=-eps;
 while(remaining.length>3){
   let found=false;
   for(let j=0;j<remaining.length;j++){
     const a=remaining[(j+remaining.length-1)%remaining.length],b=remaining[j],c=remaining[(j+1)%remaining.length];
     if(cross(p[a],p[b],p[c])<=eps||remaining.some(k=>k!==a&&k!==b&&k!==c&&inside(p[a],p[b],p[c],p[k])))continue;
     tri.push([a,b,c]);remaining.splice(j,1);found=true;break;
   }
   if(!found)throw Error("polygon triangulation failed");
 }
 tri.push(remaining.slice());
 const vertices=[...p.map(([x,y])=>[x,y,-depth/2]),...p.map(([x,y])=>[x,y,depth/2])],faces=[];
 for(const [a,b,c] of tri)faces.push([c,b,a],[a+n,b+n,c+n]);
 for(let a=0;a<n;a++){const b=(a+1)%n;faces.push([a,b,b+n],[a,b+n,a+n])}
 return {vertices,faces,smooth:faces.map(()=>0)};
}

export function arch({outer=1,inner=.65,spring=1,segments=12,depth=.35,facade=false}={}){
 if(![outer,inner,spring,depth].every(Number.isFinite)||inner<=0||outer<=inner||spring<=0||depth<=0||!Number.isInteger(segments)||segments<4||segments>64)throw Error("invalid arch");
 const p=[[-outer,0],[-inner,0]];
 for(let i=0;i<=segments;i++){const a=Math.PI*(1-i/segments);p.push([inner*Math.cos(a),spring+inner*Math.sin(a)])}
 p.push([inner,0],[outer,0]);
 if(facade)p.push([outer,spring+outer],[-outer,spring+outer]);
 else for(let i=0;i<=segments;i++){const a=Math.PI*i/segments;p.push([outer*Math.cos(a),spring+outer*Math.sin(a)])}
 return {polygon:p,depth};
}

export function stairs({steps=6,rise=.18,tread=.3,width=1.2}={}){
 if(!Number.isInteger(steps)||steps<1||steps>64||![rise,tread,width].every(v=>Number.isFinite(v)&&v>0))throw Error("invalid stairs");
 const p=[[0,0],[steps*tread,0],[steps*tread,steps*rise]];
 for(let i=steps;i>=1;i--){p.push([(i-1)*tread,i*rise]);if(i>1)p.push([(i-1)*tread,(i-1)*rise])}
 return {polygon:p,depth:width};
}

export function boxProfile(width,height,depth){
 if(![width,height,depth].every(v=>Number.isFinite(v)&&v>0))throw Error("invalid box");
 return {polygon:[[-width/2,0],[width/2,0],[width/2,height],[-width/2,height]],depth};
}
