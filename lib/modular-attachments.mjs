import {generationStream,weightedIndex} from "./generation-seeds.mjs";
const label=x=>typeof x==="string"&&x.length>0&&x.length<=160;
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>typeof x==="number"&&Number.isFinite(x)&&Math.abs(x)<=1000000);
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const n=Math.hypot(...a);if(n<1e-9)throw Error("zero socket axis");return mul(a,1/n)};
const transform=(basis,v)=>add(add(mul(basis[0],v[0]),mul(basis[1],v[1])),mul(basis[2],v[2]));
const transpose=b=>b.map((_,i)=>b.map(v=>v[i]));
const compose=(a,b)=>b.map(v=>transform(a,v));
const identity=()=>[[1,0,0],[0,1,0],[0,0,1]];
function socketFrame(s){
 if(!vec(s.position)||!vec(s.normal)||!vec(s.up))throw Error("invalid socket frame");
 const z=unit(s.normal),y=unit(s.up);if(Math.abs(dot(z,y))>1e-6)throw Error("nonorthogonal socket frame");
 const x=unit(cross(y,z));return {position:s.position.slice(),basis:[x,cross(z,x),z]}
}
function bounds(part,basis,position){
 const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<8;i++){
  const p=add(position,transform(basis,part.min.map((v,k)=>i&(1<<k)?part.max[k]:v)));
  for(let k=0;k<3;k++){low[k]=Math.min(low[k],p[k]);high[k]=Math.max(high[k],p[k])}
 }
 return {min:low,max:high}
}
const overlaps=(a,b)=>a.min.every((v,i)=>Math.min(a.max[i],b.max[i])-Math.max(v,b.min[i])>1e-7);
// Explicit parent-first attachment requests. Child socket faces opposite parent,
// with discrete twists. Conservative AABBs reject interpenetration; no mesh
// boolean, skinning, support simulation or automatic subtree backtracking.
export function assembleModules({catalog,root,attachments=[],seed=1,budget=1000000000,maxChecks=200000}){
 if(!Array.isArray(catalog)||!catalog.length||catalog.length>256||!Array.isArray(attachments)||attachments.length>127||!root||!label(root.id)||!int(budget,0,1000000000)||!int(maxChecks,1,10000000))throw Error("invalid modular assembly");
 const parts=new Map();
 for(const p of catalog){
  if(!label(p?.id)||parts.has(p.id)||!vec(p.bounds?.min)||!vec(p.bounds?.max)||p.bounds.min.some((v,i)=>v>=p.bounds.max[i])||!Array.isArray(p.sockets)||p.sockets.length>32||!int(p.weight??1,1,10000)||!int(p.cost??0,0,1000000000))throw Error("invalid module");
  const sockets=new Map();
  for(const s of p.sockets){
   if(!label(s?.id)||!label(s.type)||sockets.has(s.id))throw Error("invalid module socket");
   const frame=socketFrame(s);
   sockets.set(s.id,{id:s.id,type:s.type,...frame})
  }
  parts.set(p.id,{id:p.id,min:p.bounds.min.slice(),max:p.bounds.max.slice(),sockets,weight:p.weight??1,cost:p.cost??0})
 }
 if(!parts.has(root.part))throw Error("unknown root module");
 const requests=new Set([root.id]);
 for(const a of attachments){
  if(!label(a?.id)||requests.has(a.id)||!requests.has(a.parent)||!label(a.socket)||a.parts!==undefined&&(!Array.isArray(a.parts)||!a.parts.length||a.parts.length>catalog.length||new Set(a.parts).size!==a.parts.length||a.parts.some(k=>!parts.has(k)))||a.childSocket!==undefined&&!label(a.childSocket)||a.turns!==undefined&&(!Array.isArray(a.turns)||!a.turns.length||a.turns.length>4||new Set(a.turns).size!==a.turns.length||a.turns.some(t=>!int(t,0,3))))throw Error("invalid attachment request");
  requests.add(a.id)
 }
 const instances=new Map(),placed=[],occupied=new Set();let remaining=budget,checks=0;
 const exhausted=()=>({status:"budget",parts:null,checks,spent:budget-remaining});
 function place(id,part,basis,position,parent=null,attachment=null){
  const item={id,part:part.id,parent,attachment,basis,position,bounds:bounds(part,basis,position)};
  instances.set(id,item);placed.push(item);remaining-=part.cost
 }
 const rootPart=parts.get(root.part);
 if(rootPart.cost>remaining)return {status:"shortfall",reason:"root_cost",parts:null,checks,spent:0};
 place(root.id,rootPart,identity(),[0,0,0]);
 const key=(a,b)=>JSON.stringify([a,b]);
 for(const a of attachments){
  const parent=instances.get(a.parent),parentSocket=parts.get(parent.part).sockets.get(a.socket),parentKey=key(a.parent,a.socket);
  if(!parentSocket||occupied.has(parentKey))return {status:"shortfall",reason:"parent_socket",request:a.id,parts:null,checks,spent:budget-remaining};
  const parentBasis=compose(parent.basis,parentSocket.basis),at=add(parent.position,transform(parent.basis,parentSocket.position)),candidates=[];
  const allowed=(a.parts??[...parts.keys()]).slice().sort(),turns=(a.turns??[0,1,2,3]).slice().sort((a,b)=>a-b);
  for(const id of allowed){
   const part=parts.get(id);if(part.cost>remaining)continue;
   for(const child of [...part.sockets.values()].sort((a,b)=>a.id<b.id?-1:1)){
    if(child.type!==parentSocket.type||a.childSocket!==undefined&&child.id!==a.childSocket)continue;
    for(const turn of turns){
     if(checks>=maxChecks)return exhausted();checks++;
     const angle=turn*Math.PI/2,up=add(mul(parentBasis[1],Math.cos(angle)),mul(parentBasis[0],-Math.sin(angle))),normal=mul(parentBasis[2],-1),right=unit(cross(up,normal));
     const basis=compose([right,cross(normal,right),normal],transpose(child.basis)),position=sub(at,transform(basis,child.position)),box=bounds(part,basis,position);
     let clear=true;
     for(const p of placed){if(checks>=maxChecks)return exhausted();checks++;if(overlaps(box,p.bounds)){clear=false;break}}
     if(clear)candidates.push({part,child,turn,basis,position});
    }
   }
  }
  if(!candidates.length)return {status:"shortfall",reason:"no_compatible_clear_module",request:a.id,parts:null,checks,spent:budget-remaining};
  const rng=generationStream(seed,"attachment",a.id),pick=candidates[weightedIndex(rng,candidates.map(c=>c.part.weight))];
  place(a.id,pick.part,pick.basis,pick.position,a.parent,{parentSocket:a.socket,childSocket:pick.child.id,turn:pick.turn});
  occupied.add(parentKey);occupied.add(key(a.id,pick.child.id))
 }
 return {status:"complete",parts:placed,checks,spent:budget-remaining,remaining}
}
