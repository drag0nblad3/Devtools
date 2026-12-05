// Place bounded screen-space floating labels without overlapping each other
// or caller obstacles. High priority first; hide labels that cannot fit.
const rect=r=>r&&[r.x,r.y,r.width,r.height].every(Number.isFinite)&&r.width>=0&&r.height>=0;
const intersects=(a,b,g)=>a.x<b.x+b.width+g&&a.x+a.width+g>b.x&&a.y<b.y+b.height+g&&a.y+a.height+g>b.y;
const cmp=(a,b)=>a<b?-1:a>b?1:0;
export function layoutFloatingLabels({viewport,labels,obstacles=[],gap=3,lanes=6,maxChecks=100000}){
 if(!rect(viewport)||!Array.isArray(labels)||labels.length>10000||!Array.isArray(obstacles)||obstacles.length>10000||!obstacles.every(rect)||!Number.isFinite(gap)||gap<0||!Number.isSafeInteger(lanes)||lanes<1||lanes>100||!Number.isSafeInteger(maxChecks)||maxChecks<0||maxChecks>10000000)throw Error("invalid floating labels");
 const seen=new Set();
 for(const l of labels){if(!l||typeof l.id!=="string"||!l.id||seen.has(l.id)||![l.x,l.y,l.width,l.height,l.priority??0].every(Number.isFinite)||l.width<=0||l.height<=0)throw Error("invalid floating label");seen.add(l.id)}
 const placed=[],hidden=[],occupied=obstacles.slice();let checks=0;
 for(const l of [...labels].sort((a,b)=>(b.priority??0)-(a.priority??0)||cmp(a.id,b.id))){
  let found=null;
  if(l.width<=viewport.width&&l.height<=viewport.height){
   const x=Math.max(viewport.x,Math.min(viewport.x+viewport.width-l.width,l.x-l.width/2));
   for(let k=0;k<lanes;k++){
    const y=l.y-l.height-gap-k*(l.height+gap);
    if(y<viewport.y||y+l.height>viewport.y+viewport.height)continue;
    const candidate={id:l.id,x,y,width:l.width,height:l.height};let blocked=false;
    for(const o of occupied){if(++checks>maxChecks)return {status:"budget",placed:[],hidden:[]};if(intersects(candidate,o,gap)){blocked=true;break}}
    if(!blocked){found=candidate;break}
   }
  }
  if(found){placed.push(found);occupied.push(found)}else hidden.push(l.id);
 }
 return {status:"complete",placed,hidden,checks};
}
