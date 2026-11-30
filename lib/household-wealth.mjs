// Observable household financial bands and distributions for simulation
// diagnostics. No inferred preference, class, or behavior from wealth.
export function summarizeHouseholdWealth({households,bands}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(households)||households.length>1000000||!Array.isArray(bands)||!bands.length||bands.length>1000)throw Error("invalid wealth summary");
 const rows=[],ids=new Set(),bs=new Set();let previous=-Infinity;
 for(let i=0;i<bands.length;i++){const b=bands[i];if(!b||!t(b.id)||bs.has(b.id)||b.upTo===null&&i!==bands.length-1||b.upTo!==null&&(!Number.isSafeInteger(b.upTo)||b.upTo<=previous))throw Error("invalid band");bs.add(b.id);if(b.upTo!==null)previous=b.upTo;rows.push({id:b.id,upTo:b.upTo,households:0,people:0,net:0n})}
 if(bands.at(-1).upTo!==null)throw Error("open final band required");
 let total=0n,people=0;const values=[];
 for(const h of households){if(!h||!t(h.id)||ids.has(h.id)||!q(h.people)||!h.people||!q(h.cash)||!q(h.property)||!q(h.debt)||!q(h.cash+h.property))throw Error("invalid household wealth");ids.add(h.id);const net=h.cash+h.property-h.debt;let lo=0,hi=rows.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(rows[mid].upTo===null||net<=rows[mid].upTo)hi=mid;else lo=mid+1}const b=rows[lo];b.households++;b.people+=h.people;b.net+=BigInt(net);people+=h.people;total+=BigInt(net);values.push(net)}
 const safe=n=>{if(n>BigInt(Number.MAX_SAFE_INTEGER)||n< -BigInt(Number.MAX_SAFE_INTEGER))throw Error("wealth overflow");return Number(n)};
 if(!q(people))throw Error("population overflow");values.sort((a,b)=>a-b);const mid=values.length>>1,median=values.length?values.length%2?values[mid]:values[mid-1]/2+values[mid]/2:null;
 return {households:values.length,people,net:safe(total),median,bands:rows.map(b=>({...b,net:safe(b.net)}))};
}
