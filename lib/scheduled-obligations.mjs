// Periodic contractual obligations, arrears and delinquency. Does not move
// cash. Consume actual settlement receipts, not promised payments.
export function advanceObligations({contracts,tick,payments=[],maxDue=1000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(contracts)||contracts.length>100000||!Array.isArray(payments)||payments.length>100000||!qty(tick)||!qty(maxDue))throw Error("invalid obligations");
 const rows=new Map(),ids=new Set(),receipts=[];
 // FIFO arrears are a contiguous suffix of accrued installments, possibly
 // with a partially paid oldest installment.
 function oldest(c){if(!c.arrears)return null;const n=(BigInt(c.arrears)+BigInt(c.amount)-1n)/BigInt(c.amount);const t=BigInt(c.nextDue)-n*BigInt(c.interval);if(t<0n||t>BigInt(Number.MAX_SAFE_INTEGER))throw Error("invalid arrears chronology");return Number(t)}
 for(const c of contracts){if(!c||!tag(c.id)||rows.has(c.id)||!tag(c.from)||!tag(c.to)||c.from===c.to||!qty(c.amount)||!c.amount||!qty(c.interval)||!c.interval||!qty(c.nextDue)||!qty(c.arrears)||!qty(c.remaining)||!qty(c.grace)||c.oldestUnpaid!==null&&!qty(c.oldestUnpaid)||c.arrears>0&&c.oldestUnpaid===null||c.arrears===0&&c.oldestUnpaid!==null)throw Error("invalid contract");if(c.oldestUnpaid!==oldest(c))throw Error("inconsistent arrears chronology");rows.set(c.id,{...c})}
 let dueCount=0;
 for(const c of rows.values()){
  const count=Math.min(c.remaining,tick>=c.nextDue?Math.floor((tick-c.nextDue)/c.interval)+1:0);
  if(count>maxDue-dueCount)return {status:"budget",contracts:null,receipts:[]};
  if(count){const amount=count*c.amount;if(!qty(amount)||!qty(c.arrears+amount)||!qty(c.nextDue+count*c.interval))throw Error("obligation overflow");if(!c.arrears)c.oldestUnpaid=c.nextDue;c.arrears+=amount;c.remaining-=count;c.nextDue+=count*c.interval;dueCount+=count}
 }
 for(const p of payments){if(!p||!tag(p.id)||ids.has(p.id)||!rows.has(p.contract)||!qty(p.paid))throw Error("invalid payment receipt");ids.add(p.id);const c=rows.get(p.contract);if(p.paid>c.arrears)throw Error("overpayment");c.arrears-=p.paid;c.oldestUnpaid=oldest(c);receipts.push({id:p.id,contract:p.contract,paid:p.paid})}
 return {status:"complete",contracts:[...rows.values()],due:[...rows.values()].filter(c=>c.arrears).map(c=>({id:c.id,from:c.from,to:c.to,amount:c.arrears,delinquent:tick-c.oldestUnpaid>=c.grace})),receipts,dueCount};
}
