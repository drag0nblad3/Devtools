// See docs/advanced-game-systems-stage8.md.
export function commitRegionalLifeLedger({world,regionId,event,expectedRevision,apply,authorize}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160,u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!world||!u(world.revision)||!u(expectedRevision)||!Array.isArray(world.regions)||world.regions.length>1000||!Array.isArray(world.receipts)||world.receipts.length>100000||!Array.isArray(world.retired)||world.retired.length>100000||!id(regionId)||!id(event?.id)||!id(event.memberId)||!["birth","death"].includes(event.kind)||typeof apply!=="function"||typeof authorize!=="function")throw Error("invalid world ledger");
 if(world.revision!==expectedRevision)return {status:"stale"};
 if(world.revision===Number.MAX_SAFE_INTEGER)return {status:"revision_exhausted"};
 const regions=new Map(),living=new Set(),retired=new Set(world.retired),receipts=new Set(world.receipts);
 if(retired.size!==world.retired.length||receipts.size!==world.receipts.length||world.retired.some(x=>!id(x))||world.receipts.some(x=>!id(x)))throw Error("invalid historical ledger");
 for(const r of world.regions){if(!id(r?.id)||regions.has(r.id)||!Array.isArray(r.roster)||r.roster.length>100000)throw Error("invalid region");regions.set(r.id,r);for(const m of r.roster){if(!id(m?.id)||living.has(m.id)||retired.has(m.id))throw Error("global identity collision");living.add(m.id)}}
 if(receipts.has(event.id))return {status:"duplicate"};
 if(receipts.size>=100000||event.kind==="death"&&retired.size>=100000)return {status:"history_limit"};
 const region=regions.get(regionId);if(!region)return {status:"unknown_region"};
 if(event.kind==="birth"&&(living.has(event.memberId)||retired.has(event.memberId)))return {status:"identity_used"};
 if(event.kind==="death"&&!region.roster.some(m=>m.id===event.memberId))return {status:"unknown_member"};
 const result=apply({region:structuredClone(region),event:structuredClone(event),expectedRevision:region.revision,authorize:r=>authorize(structuredClone(r))===true});
 if(!result||typeof result.status!=="string")throw Error("invalid life receipt");
 if(result.status!=="committed")return {status:result.status};
 if(result.region?.id!==region.id||result.region.revision!==region.revision+1||!Array.isArray(result.region.roster)||result.receipt?.event!==event.id||result.receipt.memberId!==event.memberId||result.receipt.kind!==event.kind||result.receipt.populationDelta!==(event.kind==="birth"?1:-1))throw Error("life receipt mismatch");
 const expected=new Set(region.roster.map(m=>m.id));if(event.kind==="birth")expected.add(event.memberId);else expected.delete(event.memberId);
 const actual=new Set(result.region.roster.map(m=>m.id));if(actual.size!==result.region.roster.length||actual.size!==expected.size||[...expected].some(k=>!actual.has(k)))throw Error("identity mismatch");
 const quantities=result.receipt.quantities,keys=Object.keys(region.totals);if(!quantities||!result.region.totals||Object.keys(quantities).length!==keys.length||Object.keys(result.region.totals).length!==keys.length||keys.some(k=>!Object.hasOwn(quantities,k)||!u(quantities[k])||!u(region.totals[k])||!u(result.region.totals[k])||BigInt(result.region.totals[k])!==BigInt(region.totals[k])+BigInt(result.receipt.populationDelta)*BigInt(quantities[k])))throw Error("quantity mismatch");
 const next=structuredClone(world);next.revision++;next.regions=next.regions.map(r=>r.id===regionId?structuredClone(result.region):r);next.receipts.push(event.id);if(event.kind==="death")next.retired.push(event.memberId);
 return {status:"committed",world:next,receipt:structuredClone(result.receipt)};
}
