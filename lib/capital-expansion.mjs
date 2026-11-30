// Local investment proposals from observed utilization, shortages, cash
// and expected payback. Returns intentions, never creates assets.
export function planCapitalExpansion({cash,reserve=0,proposals,maxProjects=100000}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0,unit=x=>Number.isFinite(x)&&x>=0&&x<=1;
 if(!qty(cash)||!qty(reserve)||!Array.isArray(proposals)||proposals.length>100000||!qty(maxProjects))throw Error("invalid capital expansion");
 const seen=new Set(),ranked=[],excluded=[];
 for(const p of proposals){if(!p||!tag(p.id)||seen.has(p.id)||!qty(p.cost)||!p.cost||!qty(p.expectedNet)||!unit(p.utilization)||!unit(p.threshold)||!qty(p.unfilled)||!qty(p.maxPayback)||typeof p.known!=="boolean")throw Error("invalid project");seen.add(p.id);
  const payback=p.expectedNet?p.cost/p.expectedNet:Infinity,reason=!p.known?"unknown":p.utilization<p.threshold||!p.unfilled?"demand":payback>p.maxPayback?"payback":null;
  if(reason)excluded.push({id:p.id,reason});else ranked.push({...p,payback});
 }
 let budget=Math.max(0,cash-reserve);const selected=[];
 for(const p of ranked.sort((a,b)=>a.payback-b.payback||b.unfilled-a.unfilled||(a.id<b.id?-1:1))){if(p.cost>budget||selected.length>=maxProjects){excluded.push({id:p.id,reason:p.cost>budget?"cash":"budget"});continue}budget-=p.cost;selected.push({id:p.id,cost:p.cost,payback:p.payback})}
 return {selected,excluded,uncommittedCash:budget};
}
