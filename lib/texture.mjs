export function noise(x,y,period,seed){
 if(!Number.isInteger(period)||period<1||period>4096||![x,y].every(Number.isFinite)||!Number.isSafeInteger(seed))throw Error("invalid noise");
 const mod=(v,n)=>((v%n)+n)%n;
 const hash=(a,b)=>{let v=(Math.imul(mod(a,period),374761393)^Math.imul(mod(b,period),668265263)^seed)>>>0;v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295};
 const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy,fade=t=>t*t*t*(t*(t*6-15)+10),mix=(a,b,t)=>a+(b-a)*t;
 return mix(mix(hash(ix,iy),hash(ix+1,iy),fade(u)),mix(hash(ix,iy+1),hash(ix+1,iy+1),fade(u)),fade(v));
}

export function texture(spec){
 const {size=256,seed=1,kind="stone",strength=3,base}=spec;
 if(!Number.isInteger(size)||size<16||size>1024||(size&(size-1))!==0||!Number.isSafeInteger(seed)||!Number.isFinite(strength)||strength<0||strength>30)throw Error("invalid texture settings");
 const presets={stone:[[118,123,119],.84,0],wood:[[137,92,54],.77,0],metal:[[129,145,157],.38,.8],scales:[[94,125,85],.62,0],soil:[[100,76,55],.95,0],fabric:[[124,113,146],.9,0]};
 if(!Object.hasOwn(presets,kind))throw Error("unknown material kind");
 const [defaultColor,rough,metal]=presets[kind],color=base??defaultColor;
 if(!Array.isArray(color)||color.length!==3||!color.every(x=>Number.isInteger(x)&&x>=0&&x<=255))throw Error("invalid RGB base");
 const clip=v=>Math.max(0,Math.min(1,v)),byte=v=>Math.round(clip(v)*255),fract=x=>x-Math.floor(x),tau=Math.PI*2;
 const fbm=(u,v)=>{let sum=0,weight=0;for(let i=0;i<5;i++){const p=4*(2**i),w=1/(2**i);sum+=noise(u*p,v*p,p,(seed+i*1307)|0)*w;weight+=w}return sum/weight};
 const N=size*size,h=new Float32Array(N),r=new Float32Array(N),brightness=new Float32Array(N);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const u=x/size,v=y/size,i=y*size+x,n=fbm(u,v),fine=noise(u*64,v*64,64,seed|0);
   let z=n,c=n-.5,roughness=rough+(fine-.5)*.12;
   switch(kind){
     case "stone": {const veins=Math.abs(Math.sin(tau*(3*u+2*v+.65*n)));z=.66*n+.22*fine+.12*veins;c=.8*(z-.5);break}
     case "wood": {const grain=.5+.5*Math.sin(tau*(12*u+2*n+.3*Math.sin(tau*v)));z=.28*n+.62*grain+.1*fine;c=.5*(grain-.5)+.3*(n-.5);break}
     case "metal": {const brush=noise(u*64, v*64, 64, (seed+7)|0);
       const stripes=.5+.5*Math.sin(tau*(32*u+2*n));z=.08*n+.08*brush+.05*stripes;c=.12*(n-.5)+.09*(stripes-.5);roughness=rough+.12*(stripes-.5);break}
     case "scales": {const row=Math.floor(v*12),sx=fract(u*12+(row%2)*.5)-.5,sy=fract(v*12);const d=Math.hypot(sx*1.7,(sy-.45)*1.5);const tile=clip((.76-d)*4);z=.72*tile+.15*n+.1*fine;c=.48*(tile-.5)+.18*(n-.5);break}
     case "soil": z=.5*n+.5*fine;c=.72*(z-.5);break;
     case "fabric": {const weave=Math.sin(tau*32*u)*Math.sin(tau*32*v);z=.5+.17*weave+.12*(n-.5);c=.16*weave+.15*(n-.5);break;}
   }
   h[i]=clip(z);r[i]=clip(roughness);brightness[i]=c;
 }
 const albedo=new Uint8Array(N*3),normal=new Uint8Array(N*3),orm=new Uint8Array(N*3),height=new Uint8Array(N*3);
 const at=(x,y)=>h[((y+size)%size)*size+(x+size)%size];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const i=y*size+x,j=i*3,c=brightness[i];
   // Use wrapped central differences; normal Y is positive up (OpenGL convention).
   const dx=(at(x+1,y)-at(x-1,y))*size*.5*strength,dy=(at(x,y+1)-at(x,y-1))*size*.5*strength,l=Math.hypot(dx,dy,1);
   for(let k=0;k<3;k++)albedo[j+k]=byte(color[k]/255*(1+c));
   normal[j]=byte(.5-dx/l*.5);normal[j+1]=byte(.5+dy/l*.5);normal[j+2]=byte(.5+1/l*.5);
   // AO is neutral; height is not a physically measured occlusion field.
   orm[j]=255;orm[j+1]=byte(r[i]);orm[j+2]=byte(metal);
   height[j]=height[j+1]=height[j+2]=byte(h[i]);
 }
 return {width:size,height:size,maps:{albedo,normal,orm,height},kind,seed,metallic:metal};
}
