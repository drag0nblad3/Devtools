import {solveContent} from "./constraint-content.mjs";
const label=x=>typeof x==="string"&&x.length>0&&x.length<=160;
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
// N/E/S/W sockets with clockwise quarter turns. Explicit socket matching,
// no presumed wall/open semantics; defaults to equality.
export function compileTiles(tiles){
 if(!Array.isArray(tiles)||!tiles.length||tiles.length>256)throw Error("invalid tile catalog");
 const seen=new Set(),variants=[];
 for(const t of tiles){
  if(!label(t?.id)||seen.has(t.id)||!Array.isArray(t.sockets)||t.sockets.length!==4||t.sockets.some(x=>!label(x))||!int(t.weight??1,1,1000000)||!Array.isArray(t.tags??[])||(t.tags??[]).some(x=>!label(x))||!Array.isArray(t.rotations??[0])||!(t.rotations??[0]).length||(t.rotations??[0]).some(x=>!int(x,0,3)))throw Error("invalid tile");
  seen.add(t.id);
  // Preserve unique rotations even for symmetric sockets: art may differ.
  for(const turn of [...new Set(t.rotations??[0])].sort((a,b)=>a-b)){
   const id=JSON.stringify([t.id,turn]);
   if(id.length>160)throw Error("tile variant ID too long");
   variants.push({id,tile:t.id,turn,sockets:t.sockets.map((_,i)=>t.sockets[(i-turn+4)%4]),weight:t.weight??1,tags:[...new Set(t.tags??[])]})
  }
 }
 if(variants.length>256)throw Error("too many tile variants");
 return variants
}
export function solveTiles(spec,options={}){
 const {width:w,height:h,tiles,boundary=null,holes=[],pins=[],limits=[],matches=null}=spec??{};
 if(!int(w,1,512)||!int(h,1,512)||w*h>512||boundary!==null&&!label(boundary)||!Array.isArray(holes)||!Array.isArray(pins)||pins.length>w*h||!Array.isArray(limits))throw Error("invalid tile grid");
 const variants=compileTiles(tiles),byId=new Map(variants.map(v=>[v.id,v]));
 const blocked=new Set(holes);
 if(blocked.size!==holes.length||holes.some(i=>!int(i,0,w*h-1))||blocked.size===w*h)throw Error("invalid holes");
 const pinMap=new Map();
 for(const p of pins){
  if(!p||!int(p.cell,0,w*h-1)||blocked.has(p.cell)||pinMap.has(p.cell)||!label(p.tile)||p.turn!==undefined&&!int(p.turn,0,3)||!variants.some(v=>v.tile===p.tile&&(p.turn===undefined||p.turn===v.turn)))throw Error("invalid pin");
  pinMap.set(p.cell,p)
 }
 let match=(a,b)=>a===b;
 if(matches!==null){
  if(!Array.isArray(matches)||matches.length>65536)throw Error("invalid socket matches");
  const set=new Set();
  for(const p of matches){if(!Array.isArray(p)||p.length!==2||p.some(x=>!label(x)))throw Error("invalid socket pair");set.add(JSON.stringify(p));set.add(JSON.stringify([p[1],p[0]]))}
  match=(a,b)=>set.has(JSON.stringify([a,b]))
 }
 const neighbor=(i,dir)=>dir===0?i>=w?i-w:-1:dir===1?i%w+1<w?i+1:-1:dir===2?i+w<w*h?i+w:-1:i%w>0?i-1:-1;
 const variables=[],relations=[];
 const horizontal=[],vertical=[];
 for(const a of variants)for(const b of variants){if(match(a.sockets[1],b.sockets[3]))horizontal.push([a.id,b.id]);if(match(a.sockets[2],b.sockets[0]))vertical.push([a.id,b.id])}
 for(let i=0;i<w*h;i++){
  if(blocked.has(i))continue;
  const p=pinMap.get(i),domain=variants.filter(v=>(!p||v.tile===p.tile&&(p.turn===undefined||v.turn===p.turn))&&[0,1,2,3].every(dir=>boundary===null||neighbor(i,dir)>=0&&!blocked.has(neighbor(i,dir))||match(v.sockets[dir],boundary))).map(v=>v.id);
  if(!domain.length)return {status:"unsatisfiable",cells:null,work:0,nodes:0,backtracks:0};
  variables.push({id:String(i),domain});
  for(const dir of [1,2]){const j=neighbor(i,dir);if(j>=0&&!blocked.has(j))relations.push({a:String(i),b:String(j),allowed:dir===1?horizontal:vertical})}
 }
 // Limits use tile tags and/or per-base-tile costs; scope is cell IDs as strings.
 const translated=limits.map(l=>{
  if(l.costs===undefined)return l;
  if(!l.costs||Object.keys(l.costs).some(k=>!variants.some(v=>v.tile===k)))throw Error("unknown base tile cost");
  return {...l,costs:Object.fromEntries(variants.map(v=>[v.id,Object.hasOwn(l.costs,v.tile)?l.costs[v.tile]:0]))}
 });
 const result=solveContent({values:variants,variables,relations,limits:translated},options);
 const {assignment,...stats}=result;
 return {...stats,cells:assignment?.map(a=>{const v=byId.get(a.value);return {cell:Number(a.id),tile:v.tile,turn:v.turn,sockets:v.sockets.slice()}})??null}
}
