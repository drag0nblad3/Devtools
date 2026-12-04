// Portable reference kernel; see docs/advanced-game-systems-stage3.md.
export function commitInventoryPlacement({state,command,preview,authorize}){
 const uint=n=>Number.isSafeInteger(n)&&n>=0,id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
 if(!state||!uint(state.revision)||!Array.isArray(state.items)||!Array.isArray(state.blocked)||!uint(state.width)||!uint(state.height)||!command||!id(command.id)||!uint(command.expectedRevision)||!uint(command.x)||!uint(command.y)||typeof command.rotate!=="boolean"||typeof preview!=="function"||typeof authorize!=="function")throw Error("invalid inventory command");
 if(command.expectedRevision!==state.revision)return {status:"stale"};
 if(state.revision===Number.MAX_SAFE_INTEGER)return {status:"revision_exhausted"};
 const item=state.items.find(i=>i.id===command.id);
 if(!item)return {status:"unknown_item"};
 if(!uint(item.w)||!uint(item.h)||item.w===0||item.h===0||typeof item.rotatable!=="boolean")throw Error("invalid item metadata");
 if(command.rotate&&!item.rotatable)return {status:"rotation_forbidden"};
 if(!authorize({...command},{...item}))return {status:"unauthorized"};
 const placement={id:item.id,x:command.x,y:command.y,w:command.rotate?item.h:item.w,h:command.rotate?item.w:item.h,revision:state.revision,expectedRevision:command.expectedRevision};
 const result=preview({width:state.width,height:state.height,items:state.items.map(i=>({...i})),blocked:state.blocked.map(b=>({...b})),candidate:placement});
 if(!result||typeof result.status!=="string")throw Error("invalid placement receipt");
 if(result.status!=="proposed")return {status:result.status};
 const p=result.placement;
 if(!p||result.expectedRevision!==state.revision||["id","x","y","w","h"].some(k=>p[k]!==placement[k]))throw Error("placement receipt mismatch");
 return {status:"committed",state:{...state,revision:state.revision+1,blocked:state.blocked.map(b=>({...b})),items:state.items.map(i=>i.id===item.id?{...i,id:p.id,x:p.x,y:p.y,w:p.w,h:p.h}:{...i})}};
}
