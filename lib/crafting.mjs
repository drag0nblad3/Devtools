// Recipe execution uses the existing ResourceLedger; no separate balance store.
const label=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const positive=n=>Number.isSafeInteger(n)&&n>0;
const MAX=BigInt(Number.MAX_SAFE_INTEGER);
function normalize(rows){
 if(!Array.isArray(rows)||!rows.length||rows.length>1024)throw Error("invalid recipe terms");
 const sums=new Map();
 for(const x of rows){
  if(!label(x?.resource)||!positive(x.quantity))throw Error("invalid recipe term");
  const n=(sums.get(x.resource)??0n)+BigInt(x.quantity);if(n>MAX)throw Error("recipe overflow");sums.set(x.resource,n)
 }
 return [...sums].map(([resource,quantity])=>({resource,quantity:Number(quantity)}))
}
export class RecipeBook{
 #recipes=new Map();
 constructor(recipes){
  if(!Array.isArray(recipes)||recipes.length>10000)throw Error("invalid recipes");
  for(const r of recipes){
   if(!label(r?.id)||this.#recipes.has(r.id))throw Error("invalid recipe id");
   this.#recipes.set(r.id,{id:r.id,inputs:normalize(r.inputs),outputs:normalize(r.outputs)})
  }
 }
 get(id){const r=this.#recipes.get(id);return r?structuredClone(r):null}
 plan(ledger,owner,id,count=1){
  const revision=ledger.revision,r=this.#recipes.get(id),fail=(status,resource)=>({status,revision,...(resource?{resource}:{})});
  if(!r||!label(owner)||!positive(count))return fail("invalid");
  const changes=new Map();
  // Gross inputs must exist before production, even if the recipe returns them.
  for(const [rows,sign] of [[r.inputs,-1n],[r.outputs,1n]])for(const term of rows){
   const n=BigInt(term.quantity)*BigInt(count);if(n>MAX)return fail("overflow",term.resource);
   const a=ledger.get(owner,term.resource);if(!a)return fail("unknown_account",term.resource);
   if(sign<0n&&BigInt(a.balance)<n)return fail("insufficient",term.resource);
   changes.set(term.resource,(changes.get(term.resource)??0n)+sign*n)
  }
  const legs=[];
  for(const [resource,delta] of changes){
   const a=ledger.get(owner,resource),next=BigInt(a.balance)+delta;
   if(next<0n)return fail("insufficient",resource);
   if(next>BigInt(a.limit))return fail("capacity",resource);
   if(delta!==0n)legs.push({owner,resource,delta:Number(delta)})
  }
  return {status:"ready",revision,owner,id,count,legs}
 }
 execute(ledger,owner,id,count=1,expectedRevision=ledger.revision){
  if(expectedRevision!==ledger.revision)return {status:"stale",revision:ledger.revision};
  const plan=this.plan(ledger,owner,id,count);
  if(plan.status!=="ready")return plan;
  // Empty net transformations do not change inventory. Rule costs remain caller-owned.
  return plan.legs.length?ledger.transact(plan.legs,{expectedRevision:plan.revision,allowExternal:true}):{status:"committed",revision:ledger.revision,changed:0}
 }
}
