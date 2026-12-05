// See docs/advanced-game-systems-stage7.md.
export function applyRegionLifeEvent({region,event,expectedRevision,authorize,migrate}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160,u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!region||!id(region.id)||!u(region.revision)||!u(expectedRevision)||!region.totals||typeof region.totals!=="object"||Array.isArray(region.totals)||!event||!id(event.id)||!id(event.memberId)||!["birth","death"].includes(event.kind)||typeof authorize!=="function"||typeof migrate!=="function")throw Error("invalid life event");
 if(expectedRevision!==region.revision)return {status:"stale"};
 const keys=Object.keys(region.totals),externalId=region.id==="external-life-a"?"external-life-b":"external-life-a";
 const external={id:externalId,revision:0,mode:"individual",totals:Object.fromEntries(keys.map(k=>[k,0])),roster:[],records:[]};
 let result;
 if(event.kind==="birth"){
  if(!event.member||event.member.id!==event.memberId||!event.quantities||typeof event.quantities!=="object"||Array.isArray(event.quantities)||Object.keys(event.quantities).length!==keys.length||keys.some(k=>!Object.hasOwn(event.quantities,k)||!u(event.quantities[k])))throw Error("invalid birth");
  external.totals={...event.quantities};external.roster=[structuredClone(event.member)];external.records=[{id:event.memberId,values:{...event.quantities}}];
  result=migrate({from:external,to:region,memberId:event.memberId,fromRevision:0,toRevision:expectedRevision,authorize:()=>true});
 }else result=migrate({from:region,to:external,memberId:event.memberId,quantities:event.quantities??null,fromRevision:expectedRevision,toRevision:0,authorize:()=>true});
 if(result.status!=="committed")return {status:result.status};
 const receipt={event:event.id,kind:event.kind,memberId:event.memberId,region:region.id,quantities:{...result.receipt.quantities},populationDelta:event.kind==="birth"?1:-1};
 if(authorize(structuredClone(receipt))!==true)return {status:"unauthorized"};
 return {status:"committed",region:event.kind==="birth"?result.to:result.from,receipt};
}
