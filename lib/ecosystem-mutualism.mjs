// Explicit bidirectional resource exchange, e.g. fungal mineral delivery in
// exchange for plant carbon. Neither partner spends incoming stock this tick.
export function mutualismStep({partners,links}){
 const qty=v=>Number.isFinite(v)&&v>=0&&v<=1e12;
 if(!Array.isArray(partners)||partners.length>1000000||!Array.isArray(links)||links.length>2000000)throw Error("invalid mutualism");
 const n=partners.length,valid=i=>Number.isInteger(i)&&i>=0&&i<n,carbonDemand=new Float64Array(n),mineralDemand=new Float64Array(n),seen=new Set();
 for(const p of partners)if(!p||!qty(p.carbon)||!qty(p.minerals))throw Error("invalid partner");
 for(const l of links){if(!l||!valid(l.plant)||!valid(l.symbiont)||l.plant===l.symbiont||!qty(l.carbon)||!qty(l.minerals)||l.carbon===0||l.minerals===0)throw Error("invalid exchange");const k=l.plant+":"+l.symbiont;if(seen.has(k))throw Error("duplicate exchange");seen.add(k);carbonDemand[l.plant]+=l.carbon;mineralDemand[l.symbiont]+=l.minerals}
 const next=partners.map(p=>({...p})),transfers=[];
 for(const l of links){const f=Math.min(1,partners[l.plant].carbon/carbonDemand[l.plant],partners[l.symbiont].minerals/mineralDemand[l.symbiont]),c=l.carbon*f,m=l.minerals*f;next[l.plant].carbon-=c;next[l.symbiont].carbon+=c;next[l.symbiont].minerals-=m;next[l.plant].minerals+=m;transfers.push({...l,carbon:c,minerals:m})}
 return {partners:next,transfers};
}
