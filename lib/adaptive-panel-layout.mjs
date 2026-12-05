// Select panel variants within available viewport after safe-area insets.
// Stable priority ordering; returns placements and explicit collapsed panels.
export function layoutAdaptivePanels({width,height,insets={top:0,right:0,bottom:0,left:0},panels,gap=4}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!q(width)||!q(height)||!q(gap)||!["top","right","bottom","left"].every(k=>q(insets[k]))||!Array.isArray(panels)||panels.length>10000)throw Error("invalid layout");
 const w=Math.max(0,width-insets.left-insets.right),h=Math.max(0,height-insets.top-insets.bottom),ids=new Set(),placed=[],collapsed=[];
 for(const p of panels){if(!p||!t(p.id)||ids.has(p.id)||!Number.isFinite(p.priority)||!Array.isArray(p.variants)||!p.variants.length||p.variants.length>100)throw Error("invalid panel");ids.add(p.id);const v=new Set();for(const x of p.variants){if(!x||!t(x.id)||v.has(x.id)||!q(x.width)||!x.width||!q(x.height)||!x.height)throw Error("invalid variant");v.add(x.id)}}
 let y=insets.top;
 for(const p of [...panels].sort((a,b)=>b.priority-a.priority||(a.id<b.id?-1:1))){const avail=h-(y-insets.top);const v=p.variants.find(x=>x.width<=w&&x.height<=avail);if(!v){collapsed.push(p.id);continue}placed.push({id:p.id,variant:v.id,x:insets.left,y,width:v.width,height:v.height});y+=v.height+gap}
 return {usable:{x:insets.left,y:insets.top,width:w,height:h},placed,collapsed};
}
