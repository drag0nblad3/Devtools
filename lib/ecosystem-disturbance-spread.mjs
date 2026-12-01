// Local hazard spread from opening burning cells. Each directed edge uses
// independent conditional ignition probability; consumer supplies random draws.
export function fireSpreadStep({cells,edges,ignitions=[],rng}){
 const ratio=v=>Number.isFinite(v)&&v>=0&&v<=1;
 if(!Array.isArray(cells)||cells.length>1000000||!Array.isArray(edges)||edges.length>2000000||!Array.isArray(ignitions)||!rng||typeof rng.next!=="function")throw Error("invalid fire spread");
 const n=cells.length,valid=i=>Number.isInteger(i)&&i>=0&&i<n,miss=new Float64Array(n).fill(1),seen=new Set(),forced=new Set(ignitions);
 if(ignitions.some(i=>!valid(i)))throw Error("invalid ignition");
 for(const c of cells)if(!c||!ratio(c.fuel)||!ratio(c.moisture)||!Number.isSafeInteger(c.burning)||c.burning<0||!Number.isSafeInteger(c.duration)||c.duration<1)throw Error("invalid fire cell");
 for(const e of edges){if(!e||!valid(e.from)||!valid(e.to)||e.from===e.to||!ratio(e.probability))throw Error("invalid fire edge");const k=e.from+":"+e.to;if(seen.has(k))throw Error("duplicate fire edge");seen.add(k);if(cells[e.from].burning>0)miss[e.to]*=1-e.probability*cells[e.to].fuel*(1-cells[e.to].moisture)}
 const burning=[],newly=[],damage=new Float64Array(n);
 for(let i=0;i<n;i++){const c=cells[i];if(c.burning>0){burning.push(c.burning-1);damage[i]=Math.min(c.fuel,1/c.duration);continue}const chance=1-miss[i];let start=forced.has(i)&&c.fuel>0&&c.moisture<1;if(!start&&chance>0){const u=rng.next();if(!ratio(u)||u===1)throw Error("invalid random draw");start=u<chance}burning.push(start?c.duration:0);if(start)newly.push(i)}
 return {burning,newly,damage};
}
