// Integer bilateral loan origination and servicing; no money creation.
// Simple per-period interest on outstanding principal; unpaid interest stays due.
export function settleCredit({accounts,loans,offers=[],payments=[],periods=1}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(accounts)||accounts.length>100000||!Array.isArray(loans)||loans.length>100000||!Array.isArray(offers)||offers.length>100000||!Array.isArray(payments)||payments.length>100000||!qty(periods)||periods>10000)throw Error("invalid credit");
 const cash=new Map(),book=new Map(),ids=new Set(),receipts=[];
 for(const a of accounts){if(!a||!tag(a.id)||cash.has(a.id)||!qty(a.cash)||!qty(a.reserve??0))throw Error("invalid credit account");cash.set(a.id,{...a,reserve:a.reserve??0})}
 function valid(l){return l&&tag(l.id)&&cash.has(l.lender)&&cash.has(l.borrower)&&l.lender!==l.borrower&&qty(l.principal)&&qty(l.rateBps)&&l.rateBps<=10000&&qty(l.interest??0)&&qty(l.carry??0)&&(l.carry??0)<10000}
 for(const l of loans){if(!valid(l)||book.has(l.id))throw Error("invalid loan");book.set(l.id,{...l,interest:l.interest??0,carry:l.carry??0})}
 for(const l of book.values()){
  const accrued=BigInt(l.principal)*BigInt(l.rateBps)*BigInt(periods)+BigInt(l.carry);
  const interest=BigInt(l.interest)+accrued/10000n;if(interest>BigInt(Number.MAX_SAFE_INTEGER))throw Error("interest overflow");l.interest=Number(interest);l.carry=Number(accrued%10000n);
 }
 function transfer(from,to,n){if(!qty(to.cash+n))throw Error("cash overflow");from.cash-=n;to.cash+=n}
 for(const o of offers){
  if(!valid(o)||book.has(o.id)||ids.has(o.id)||!o.principal||(o.interest??0)!==0||(o.carry??0)!==0||typeof o.accepted!=="boolean")throw Error("invalid loan offer");ids.add(o.id);
  const a=cash.get(o.lender),b=cash.get(o.borrower);
  if(!o.accepted||o.principal>Math.max(0,a.cash-a.reserve)){receipts.push({id:o.id,status:o.accepted?"unfunded":"declined"});continue}
  transfer(a,b,o.principal);book.set(o.id,{id:o.id,lender:o.lender,borrower:o.borrower,principal:o.principal,rateBps:o.rateBps,interest:0,carry:0});receipts.push({id:o.id,status:"funded",amount:o.principal});
 }
 const seen=new Set();
 for(const p of payments){
  if(!p||!tag(p.id)||seen.has(p.id)||!book.has(p.loan)||!qty(p.amount))throw Error("invalid repayment");seen.add(p.id);
  const l=book.get(p.loan),a=cash.get(l.borrower),b=cash.get(l.lender),n=Math.min(p.amount,Math.max(0,a.cash-a.reserve),l.interest+l.principal);
  if(!qty(n))throw Error("repayment overflow");
  const interest=Math.min(n,l.interest),principal=n-interest;transfer(a,b,n);l.interest-=interest;l.principal-=principal;if(!l.principal&&!l.interest)l.carry=0;
  receipts.push({id:p.id,loan:p.loan,status:n===p.amount?"paid":"partial",interest,principal,unpaid:p.amount-n});
 }
 return {accounts:[...cash.values()],loans:[...book.values()],receipts};
}
