import {solveContent} from "./constraint-content.mjs";
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const symbol=x=>typeof x==="string"&&x.length>0&&x.length<=80;
// Extract overlapping local patterns from an example. Frequencies bias
// bounded constraint search; this is not a uniform sampler.
export function learnPatterns(example,{size=2,wrap=false,rotate=false}={}){
 if(!Array.isArray(example)||!example.length||example.length>128||!Array.isArray(example[0])||!example[0].length||example[0].length>128||example.some(row=>!Array.isArray(row)||row.length!==example[0].length||row.some(x=>!symbol(x)))||!int(size,2,4)||typeof wrap!=="boolean"||typeof rotate!=="boolean")throw Error("invalid pattern example");
 const h=example.length,w=example[0].length;if(w<size||h<size)throw Error("example smaller than pattern");
 const seen=new Map();
 const turn=p=>Array.from({length:size*size},(_,i)=>p[(size-1-i%size)*size+Math.floor(i/size)]);
 for(let y=0;y<(wrap?h:h-size+1);y++)for(let x=0;x<(wrap?w:w-size+1);x++){
  let pattern=Array.from({length:size*size},(_,i)=>example[(y+Math.floor(i/size))%h][(x+i%size)%w]);
  for(let k=0;k<(rotate?4:1);k++){
   const key=JSON.stringify(pattern),old=seen.get(key);
   if(old)old.weight++;
   else{if(seen.size>=256)throw Error("pattern catalog exceeds 256 variants");seen.set(key,{id:String(seen.size),pattern,weight:1})}
   pattern=turn(pattern)
  }
 }
 return {size,patterns:[...seen.values()]}
}
export function synthesizePatterns(catalog,{width,height,pins=[],seed=1,maxWork=1000000,maxNodes=10000}={}){
 const {size,patterns}=catalog??{};
 if(!int(size,2,4)||!int(width,size,512)||!int(height,size,512)||(width-size+1)*(height-size+1)>512||!Array.isArray(patterns)||!patterns.length||patterns.length>256||!Array.isArray(pins)||pins.length>width*height)throw Error("invalid pattern output");
 const ids=new Set();
 for(const p of patterns){if(typeof p?.id!=="string"||ids.has(p.id)||!int(p.weight,1,1000000)||!Array.isArray(p.pattern)||p.pattern.length!==size*size||p.pattern.some(x=>!symbol(x)))throw Error("invalid pattern");ids.add(p.id)}
 const pinned=new Map();
 for(const p of pins){if(!p||!int(p.x,0,width-1)||!int(p.y,0,height-1)||!symbol(p.symbol)||pinned.has(p.y*width+p.x))throw Error("invalid pattern pin");pinned.set(p.y*width+p.x,p.symbol)}
 const aw=width-size+1,ah=height-size+1,variables=[],relations=[],horizontal=[],vertical=[];
 for(const a of patterns)for(const b of patterns){
  let h=true,v=true;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   if(x+1<size&&a.pattern[y*size+x+1]!==b.pattern[y*size+x])h=false;
   if(y+1<size&&a.pattern[(y+1)*size+x]!==b.pattern[y*size+x])v=false
  }
  if(h)horizontal.push([a.id,b.id]);if(v)vertical.push([a.id,b.id])
 }
 for(let y=0;y<ah;y++)for(let x=0;x<aw;x++){
  const id=String(y*aw+x),domain=patterns.filter(p=>p.pattern.every((s,i)=>{const at=(y+Math.floor(i/size))*width+x+i%size;return !pinned.has(at)||pinned.get(at)===s})).map(p=>p.id);
  if(!domain.length)return {status:"unsatisfiable",cells:null,work:0,nodes:0,backtracks:0};
  variables.push({id,domain});
  if(x+1<aw)relations.push({a:id,b:String(y*aw+x+1),allowed:horizontal});
  if(y+1<ah)relations.push({a:id,b:String((y+1)*aw+x),allowed:vertical})
 }
 const {assignment,...stats}=solveContent({values:patterns.map(({id,weight})=>({id,weight})),variables,relations},{seed,maxWork,maxNodes});
 if(!assignment)return {...stats,cells:null};
 const byId=new Map(patterns.map(p=>[p.id,p.pattern])),cells=new Array(width*height).fill(null);
 for(const row of assignment){
  const i=Number(row.id),x=i%aw,y=Math.floor(i/aw),pattern=byId.get(row.value);
  for(let j=0;j<pattern.length;j++){const at=(y+Math.floor(j/size))*width+x+j%size;if(cells[at]!==null&&cells[at]!==pattern[j])throw Error("internal overlap mismatch");cells[at]=pattern[j]}
 }
 return {...stats,width,height,cells}
}
