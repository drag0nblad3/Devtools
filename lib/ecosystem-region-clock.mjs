import {stepBiomePatch,biomeStockTotal,initialBiomePatch} from "./ecosystem-biome-step.mjs";
import {exchangeBiomeNetwork} from "./ecosystem-biome-network.mjs";
// Staged synchronous epoch: all patches read their committed opening state,
// each step is independently budgeted; exchange is one atomic final phase.
// No neighbor can see partially updated stocks. Checkpoints contain only
// committed epochs, intentionally discarding uncommitted work on restore.
const clone=v=>structuredClone(v),qty=v=>Number.isFinite(v)&&v>=0&&v<=1e12,tag=v=>typeof v==="string"&&v.length>0&&v.length<=160;
export class EcologyRegionClock{
 #patches;#edges;#profiles;#epoch;#staged=[];#baseId;#period;#maxPatches;#maxEdges;
 constructor({baseId,patches,edges,profiles={},epoch=0,period=52,maxPatches=10000,maxEdges=100000}){
  if(!tag(baseId)||!Number.isSafeInteger(maxPatches)||maxPatches<1||maxPatches>100000||!Number.isSafeInteger(maxEdges)||maxEdges<0||maxEdges>1000000||!Array.isArray(patches)||!patches.length||patches.length>maxPatches||!Array.isArray(edges)||edges.length>maxEdges||!Number.isSafeInteger(epoch)||epoch<0||epoch>=Number.MAX_SAFE_INTEGER||!Number.isSafeInteger(period)||period<1||period>1000000||!profiles||typeof profiles!=="object")throw Error("invalid region clock");
  const ids=new Set();for(const p of patches){if(!p||!tag(p.id)||ids.has(p.id)||!p.stock||!qty(p.water)||!Object.values(p.stock).every(qty))throw Error("invalid region patch");ids.add(p.id);const schema=initialBiomePatch({id:p.id,biome:p.biome,scale:0}).stock;if(Object.keys(schema).length!==Object.keys(p.stock).length||!Object.keys(schema).every(k=>Object.hasOwn(p.stock,k)))throw Error("invalid region stock schema")}
  const seen=new Set();for(const e of edges){const k=JSON.stringify([e?.from,e?.to,e?.kind]);if(!e||!ids.has(e.from)||!ids.has(e.to)||e.from===e.to||!["land","runoff","water","shore"].includes(e.kind)||!qty(e.rate)||e.rate>1||seen.has(k))throw Error("invalid region edge");seen.add(k)}
  if(Object.keys(profiles).some(k=>!ids.has(k)))throw Error("unknown region profile");
  this.#baseId=baseId;this.#patches=clone(patches).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);this.#edges=clone(edges).sort((a,b)=>{const x=JSON.stringify([a.from,a.to,a.kind]),y=JSON.stringify([b.from,b.to,b.kind]);return x<y?-1:x>y?1:0});this.#profiles=clone(profiles);this.#epoch=epoch;this.#period=period;this.#maxPatches=maxPatches;this.#maxEdges=maxEdges;
 }
 get epoch(){return this.#epoch}
 get pending(){return this.#staged.length}
 snapshot(){return {epoch:this.#epoch,patches:clone(this.#patches)}}
 checkpoint(){return {schema:1,baseId:this.#baseId,period:this.#period,epoch:this.#epoch,patches:clone(this.#patches)}}
 static restore({checkpoint,baseId,edges,profiles={},maxPatches=10000,maxEdges=100000}){
  if(!checkpoint||checkpoint.schema!==1||checkpoint.baseId!==baseId)throw Error("incompatible ecology checkpoint");
  return new EcologyRegionClock({baseId,edges,profiles,maxPatches,maxEdges,patches:checkpoint.patches,epoch:checkpoint.epoch,period:checkpoint.period});
 }
 // Repeated calls with any partition of the patch budget produce the same
 // committed epoch. Caller sets allowExchange when it can afford the bounded
 // O(E+P) whole-network phase; no promise of a hard frame time.
 advance({patchBudget=Math.min(32,this.#maxPatches),allowExchange=true}={}){
  if(!Number.isSafeInteger(patchBudget)||patchBudget<0||patchBudget>this.#maxPatches||typeof allowExchange!=="boolean")throw Error("invalid ecology budget");
  if(this.#epoch>=Number.MAX_SAFE_INTEGER-1)throw Error("ecology epoch exhausted");
  let processed=0;while(processed<patchBudget&&this.#staged.length<this.#patches.length){const p=this.#patches[this.#staged.length],profile=Object.hasOwn(this.#profiles,p.id)?this.#profiles[p.id]:null;this.#staged.push(stepBiomePatch({patch:p,profile,phase:(this.#epoch%this.#period)/this.#period}));processed++}
  if(this.#staged.length<this.#patches.length||!allowExchange)return {status:this.#staged.length===this.#patches.length?"exchange_ready":"pending",epoch:this.#epoch,processed,pending:this.#staged.length};
  const before=this.#patches.reduce((a,p)=>a+biomeStockTotal(p.stock),0),ex=exchangeBiomeNetwork({updates:this.#staged,edges:this.#edges}),after=ex.patches.reduce((a,p)=>a+biomeStockTotal(p.stock),0);
  const residual=before-after;if(Math.abs(residual)>1e-7*Math.max(1,before))throw Error("region stock accounting");
  this.#patches=ex.patches;this.#staged=[];this.#epoch++;
  return {status:"committed",epoch:this.#epoch,processed,transferred:ex.transfers.reduce((a,t)=>a+t.amount,0),residual};
 }
}
