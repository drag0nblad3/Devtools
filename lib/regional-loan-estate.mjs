import {settleCredit} from "./credit-contracts.mjs";
import {settleRegionalEstate} from "./regional-estate-settlement.mjs";
// Settle all approved outstanding loans of a deceased member in one world
// transaction. Use an isolated escrow account only as the credit-engine oracle.
export function settleRegionalLoanEstate({state,distribution,approvedLoanIds,expectedRevision,authorize}){
 const u=n=>Number.isSafeInteger(n)&&n>=0,id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
 if(!state||!Array.isArray(state.loans)||state.loans.length>100000||!Array.isArray(state.estates)||!id(distribution?.estate)||!Array.isArray(approvedLoanIds)||approvedLoanIds.length>10000||approvedLoanIds.some(k=>!id(k))||new Set(approvedLoanIds).size!==approvedLoanIds.length||!u(expectedRevision)||typeof authorize!=="function")throw Error("invalid estate loan settlement");
 if(state.world?.revision!==expectedRevision)return {status:"stale"};
 const estate=state.estates.find(e=>e.id===distribution.estate);
 if(!estate)return {status:"unknown_estate"};
 if(!id(estate.memberId))throw Error("estate missing owner");
 if(estate.distributed)return {status:"already_distributed"};
 const seen=new Set(),loans=[];
 for(const l of state.loans){
  if(!id(l?.id)||seen.has(l.id)||!id(l.borrower)||!id(l.lender)||l.borrower===l.lender||!u(l.principal)||!u(l.interest??0)||!u(l.principal+(l.interest??0))||!u(l.rateBps)||l.rateBps>10000||!u(l.carry??0)||(l.carry??0)>=10000)throw Error("invalid loan");
  seen.add(l.id);const balance=l.principal+(l.interest??0);
  if(l.lender===estate.memberId&&balance>0)return {status:"receivables_unresolved"};
  if(l.borrower===estate.memberId&&balance>0)loans.push(l);
 }
 const approved=new Set(approvedLoanIds);
 if(approved.size!==loans.length||loans.some(l=>!approved.has(l.id)))return {status:"claims_unapproved"};
 const cash=estate.goods.find(g=>g.id==="cash")?.quantity??0;if(!u(cash))throw Error("invalid cash");
 const total=loans.reduce((s,l)=>s+BigInt(l.principal)+BigInt(l.interest??0),0n);
 if(total>BigInt(cash))return {status:"insolvent"};
 const accounts=[{id:estate.memberId,cash},...[...new Set(loans.map(l=>l.lender))].map(id=>({id,cash:0}))];
 const payments=loans.map(l=>({id:l.id,loan:l.id,amount:l.principal+(l.interest??0)}));
 const paid=settleCredit({accounts,loans,payments,periods:0});
 if(paid.receipts.some(r=>r.status!=="paid"||r.unpaid!==0)||paid.loans.some(l=>l.principal!==0||l.interest!==0||l.carry!==0)||paid.accounts.find(a=>a.id===estate.memberId).cash!==cash-Number(total))throw Error("credit settlement mismatch");
 const debts=loans.map(l=>({id:l.id,creditor:l.lender,good:"cash",quantity:l.principal+(l.interest??0),approved:true}));
 const updated=new Map(paid.loans.map(l=>[l.id,l]));
 const result=settleRegionalEstate({state,distribution,debts,expectedRevision,authorize:r=>authorize({...r,loanReceipts:structuredClone(paid.receipts)})===true});
 if(result.status!=="committed")return {status:result.status};
 result.state.loans=state.loans.map(l=>structuredClone(updated.get(l.id)??l));result.receipt.loanReceipts=paid.receipts;
 return result;
}
