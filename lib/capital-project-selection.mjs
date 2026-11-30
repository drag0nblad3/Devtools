// Bounded exact 0/1 capital allocation by integer budget, with explicit
// expected utility. Dynamic programming; no assumption of fractional projects.
export function selectCapitalProjects({projects,budget,maxCells=2000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(projects)||projects.length>10000||!qty(budget)||budget>1000000||!qty(maxCells))throw Error("invalid capital allocation");
 const ids=new Set();
 for(const p of projects){if(!p||typeof p.id!=="string"||!p.id||ids.has(p.id)||!qty(p.cost)||!p.cost||!Number.isFinite(p.value)||Math.abs(p.value)>1e12||typeof(p.feasible??true)!=="boolean")throw Error("invalid capital project");ids.add(p.id)}
 const items=projects.filter(p=>p.feasible!==false&&p.cost<=budget&&p.value>0).sort((a,b)=>a.id<b.id?-1:1);
 const cells=(budget+1)*items.length;if(cells>maxCells||cells>20000000)return {status:"budget",selected:[],cost:0,value:0,cells};
 const best=new Float64Array(budget+1),choices=[];
 for(const p of items){const row=new Uint8Array(budget+1);for(let b=budget;b>=p.cost;b--){const v=best[b-p.cost]+p.value;if(v>best[b]){best[b]=v;row[b]=1}}choices.push(row)}
 let remaining=budget;const selected=[];for(let i=items.length-1;i>=0;i--)if(choices[i][remaining]){selected.push(items[i].id);remaining-=items[i].cost}
 return {status:"complete",selected:selected.reverse(),cost:budget-remaining,value:best[budget],cells};
}
