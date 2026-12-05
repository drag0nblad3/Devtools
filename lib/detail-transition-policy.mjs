// Portable reference kernel; see docs/advanced-game-systems-stage2.md.
export function planDetailTransitions({regions,now,individualBudget,maxChanges=100}){
 const uint=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(regions)||regions.length>100000||!uint(now)||!uint(individualBudget)||!uint(maxChanges))throw Error("invalid detail transition request");
 const ids=new Set(),rows=regions.map(r=>{if(typeof r?.id!=="string"||!r.id||ids.has(r.id)||!uint(r.count)||!uint(r.pinned)||r.pinned>r.count||!["aggregate","individual"].includes(r.mode)||!uint(r.revision)||!uint(r.changedAt)||r.changedAt>now||!uint(r.cooldown)||!Number.isFinite(r.importance)||r.importance<0||!Number.isFinite(r.enter)||!Number.isFinite(r.exit)||r.exit>=r.enter)throw Error("invalid region");ids.add(r.id);return r});
 const cost=r=>r.count-r.pinned;
 let spent=rows.reduce((s,r)=>s+(r.mode==="individual"?r.count:r.pinned),0);
 if(!uint(spent))throw Error("population overflow");
 const opening=spent,changes=[],selected=new Set();
 const eligible=r=>now-r.changedAt>=r.cooldown&&r.revision<Number.MAX_SAFE_INTEGER;
 const demotions=rows.filter(r=>r.mode==="individual"&&cost(r)>0&&eligible(r)).sort((a,b)=>a.importance-b.importance||(a.id<b.id?-1:1));
 for(const r of demotions){if(changes.length>=maxChanges)break;if(r.importance>=r.exit&&spent<=individualBudget)continue;spent-=cost(r);selected.add(r.id);changes.push({id:r.id,from:r.mode,to:"aggregate",expectedRevision:r.revision,delta:-cost(r)})}
 if(spent>individualBudget)return {status:"over_budget",opening,spent,changes};
 const promotions=rows.filter(r=>r.mode==="aggregate"&&!selected.has(r.id)&&eligible(r)&&r.importance>=r.enter).sort((a,b)=>b.importance-a.importance||(a.id<b.id?-1:1));
 for(const r of promotions){if(changes.length>=maxChanges)break;if(cost(r)>individualBudget-spent)continue;spent+=cost(r);changes.push({id:r.id,from:r.mode,to:"individual",expectedRevision:r.revision,delta:cost(r)})}
 return {status:"complete",opening,spent,changes};
}
