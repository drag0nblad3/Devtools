// Height-stratified light interception. Equal-height plants share intercepted
// light proportional to leaf area; bare ground receives transmitted light.
export function canopyLight({plants,light=1,extinction=.5}){
 const finite=v=>Number.isFinite(v)&&v>=0&&v<=1e12;
 if(!Array.isArray(plants)||plants.length>100000||!finite(light)||light>1||!finite(extinction))throw Error("invalid canopy");
 const seen=new Set(),rows=plants.map((p,i)=>{if(!p||typeof p.id!=="string"||!p.id||seen.has(p.id)||!finite(p.height)||!finite(p.leafArea))throw Error("invalid canopy plant");seen.add(p.id);return {...p,i}}).sort((a,b)=>b.height-a.height||a.i-b.i);
 let remaining=light;const received=new Array(rows.length);
 for(let i=0;i<rows.length;){let j=i+1;while(j<rows.length&&rows[j].height===rows[i].height)j++;let area=0;for(let k=i;k<j;k++)area+=rows[k].leafArea;const absorbed=remaining*(-Math.expm1(-extinction*area));
  for(let k=i;k<j;k++){const p=rows[k];received[p.i]={id:p.id,absorbed:area?absorbed*p.leafArea/area:0,incident:remaining}}
  remaining-=absorbed;i=j;
 }
 return {plants:received,groundLight:remaining,residual:light-remaining-received.reduce((s,p)=>s+p.absorbed,0)};
}
export function phenology({day,yearLength=365,temperature,light,baseTemperature=5,degreeDays=0,chillDays=0,chillThreshold=5,chillRequired=0,budHeat=50,flowerHeat=150,dormantLight=.25}){
 if(![day,yearLength,temperature,light,baseTemperature,degreeDays,chillDays,chillThreshold,chillRequired,budHeat,flowerHeat,dormantLight].every(Number.isFinite)||day<0||yearLength<1||light<0||light>1||degreeDays<0||chillDays<0||chillRequired<0||budHeat<0||flowerHeat<budHeat||dormantLight<0||dormantLight>1)throw Error("invalid phenology");
 // Caller starts each annual cycle with a fresh state, not wall-clock time.
 const chill=chillDays+Number(temperature<=chillThreshold),heat=degreeDays+(chill>=chillRequired?Math.max(0,temperature-baseTemperature):0);
 return {degreeDays:heat,chillDays:chill,stage:light<dormantLight||chill<chillRequired||heat<budHeat?"dormant":heat<flowerHeat?"leaf":"flower"};
}
