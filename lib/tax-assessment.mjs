// Progressive marginal taxes on explicit observed taxable bases.
// Integer basis points, exact floor on aggregate tax, not per bracket.
export function assessTaxes({bases,brackets,allowance=0}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(bases)||bases.length>100000||!Array.isArray(brackets)||!brackets.length||brackets.length>1000||!qty(allowance))throw Error("invalid taxes");
 let prior=0;for(let i=0;i<brackets.length;i++){const b=brackets[i];if(!b||!qty(b.rateBps)||b.rateBps>10000||b.upTo===null&&i!==brackets.length-1||b.upTo!==null&&(!qty(b.upTo)||b.upTo<=prior))throw Error("invalid bracket");if(b.upTo!==null)prior=b.upTo}
 if(brackets.at(-1).upTo!==null)throw Error("final bracket must be open");
 const ids=new Set();return bases.map(b=>{if(!b||!tag(b.id)||ids.has(b.id)||!qty(b.income)||!qty(b.deduction??0))throw Error("invalid base");ids.add(b.id);const taxable=Math.max(0,b.income-Math.min(b.income,b.deduction??0)-allowance);let lower=0,n=0n;for(const t of brackets){const upper=t.upTo??taxable,amount=Math.max(0,Math.min(taxable,upper)-lower);n+=BigInt(amount)*BigInt(t.rateBps);if(upper>=taxable)break;lower=upper}return {id:b.id,taxable,assessed:Number(n/10000n)}});
}
