// Deterministic padded shelf packing for rectangular images. Coordinates
// describe source placement only; no resampling or texture generation.
export function packAtlas({width,height,padding=1,items,maxPages=16}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!q(width)||!width||!q(height)||!height||!q(padding)||!q(maxPages)||!Array.isArray(items)||items.length>100000)throw Error("invalid atlas");
 const ids=new Set(),placements=[],unplaced=[],pages=[];
 for(const x of items){if(!x||!t(x.id)||ids.has(x.id)||!q(x.width)||!x.width||!q(x.height)||!x.height||!q(x.width+2*padding)||!q(x.height+2*padding))throw Error("invalid atlas item");ids.add(x.id)}
 for(const item of [...items].sort((a,b)=>b.height-a.height||b.width-a.width||(a.id<b.id?-1:1))){
  const w=item.width+2*padding,h=item.height+2*padding;if(w>width||h>height){unplaced.push({id:item.id,reason:"oversized"});continue}
  let placed=false;
  for(let i=0;i<pages.length&&!placed;i++){const p=pages[i];for(const s of p.shelves){if(h<=s.height&&w<=width-s.x){placements.push({id:item.id,page:i,x:s.x+padding,y:s.y+padding,width:item.width,height:item.height});s.x+=w;placed=true;break}}if(!placed&&h<=height-p.y){p.shelves.push({x:w,y:p.y,height:h});placements.push({id:item.id,page:i,x:padding,y:p.y+padding,width:item.width,height:item.height});p.y+=h;placed=true}}
  if(!placed){if(pages.length>=maxPages){unplaced.push({id:item.id,reason:"page_budget"});continue}placements.push({id:item.id,page:pages.length,x:padding,y:padding,width:item.width,height:item.height});pages.push({y:h,shelves:[{x:w,y:0,height:h}]})}
 }
 return {pages:pages.length,placements,unplaced};
}
