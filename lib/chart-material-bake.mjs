// Bake per-chart RGB colors or explicit RGB source tiles into an atlas.
// Edge-clamped padding prevents adjacent chart colors bleeding at base mip.
// This is a chart raster fill, not lighting, normal-map or AO baking.
export function bakeChartMaterials({width,height,charts,materials,padding=2,maxPixels=16000000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0,byte=x=>q(x)&&x<=255;
 if(!q(width)||!width||!q(height)||!height||!q(maxPixels)||width*height>maxPixels||width*height>16000000||!q(padding)||!Array.isArray(charts)||charts.length>400000||!Array.isArray(materials)||materials.length>10000)throw Error("invalid chart bake");
 const map=new Map(),seen=new Set(),out=new Uint8Array(width*height*3),occupied=new Uint8Array(width*height);
 for(const m of materials){if(!m||!t(m.id)||map.has(m.id)||(m.pixels!==undefined?(!(m.pixels instanceof Uint8Array)||!q(m.width)||!m.width||!q(m.height)||!m.height||m.width*m.height*3!==m.pixels.length):(!Array.isArray(m.color)||m.color.length!==3||!m.color.every(byte))))throw Error("invalid material");map.set(m.id,m)}
 for(const c of charts){if(!c||!q(c.face)||seen.has(c.face)||!map.has(c.material)||![c.x,c.y,c.width,c.height].every(q)||!c.width||!c.height||c.x<padding||c.y<padding||c.x+c.width+padding>width||c.y+c.height+padding>height)throw Error("invalid chart");seen.add(c.face);const m=map.get(c.material);
  for(let y=-padding;y<c.height+padding;y++)for(let x=-padding;x<c.width+padding;x++){const i=(c.y+y)*width+c.x+x;if(occupied[i])throw Error("overlapping padded charts");occupied[i]=1;let rgb=m.color;
   if(m.pixels instanceof Uint8Array){const sx=Math.min(m.width-1,Math.floor(Math.max(0,Math.min(c.width-1,x))*m.width/c.width)),sy=Math.min(m.height-1,Math.floor(Math.max(0,Math.min(c.height-1,y))*m.height/c.height)),j=(sy*m.width+sx)*3;rgb=m.pixels.subarray(j,j+3)}
   out.set(rgb,i*3);
  }
 }
 return {width,height,pixels:out,covered:occupied.reduce((s,n)=>s+n,0)};
}
