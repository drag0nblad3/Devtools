// Allocate rectangular building cores and optional connected wings inside one plot.
export function buildParcelFootprint({plot,setbacks={},core,wing=null,seed=1}){
 if(!plot||![plot.x,plot.y,plot.width,plot.height,seed].every(Number.isSafeInteger)||plot.width<1||plot.height<1||plot.width*plot.height>1000000||!Number.isSafeInteger(plot.x+plot.width)||!Number.isSafeInteger(plot.y+plot.height)||!["north","south","east","west"].includes(plot.frontage)||!core||!Number.isInteger(core.width)||!Number.isInteger(core.depth)||core.width<1||core.depth<1)throw Error("invalid building plot");
 const {front=0,back=0,left=0,right=0}=setbacks;
 if(![front,back,left,right].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000)||wing!==null&&(!Number.isInteger(wing.width)||wing.width<1||!Number.isInteger(wing.depth)||wing.depth<1||!["left","right","rear"].includes(wing.side)))throw Error("invalid building settings");
 const horizontal=plot.frontage==="north"||plot.frontage==="south",w=horizontal?plot.width:plot.height,d=horizontal?plot.height:plot.width;
 const available=w-left-right,depth=d-front-back;
 if(core.width>available||core.depth>depth)return {status:"shortfall",cells:[],rectangles:[]};
 let state=seed>>>0;const rnd=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n)};
 const u=left+rnd(available-core.width+1),v=front;
 const local=[{u,v,w:core.width,d:core.depth,kind:"core"}];let wingStatus=wing===null?"not_requested":"shortfall";
 if(wing){
  const {width:ww,depth:dd,side}=wing;
  let a,b;
  if(side==="rear"&&ww<=core.width){a=u+rnd(core.width-ww+1);b=v+core.depth}
  if(side==="left"&&dd<=core.depth){a=u-ww;b=v+rnd(core.depth-dd+1)}
  if(side==="right"&&dd<=core.depth){a=u+core.width;b=v+rnd(core.depth-dd+1)}
  if(a!==undefined&&a>=left&&a+ww<=w-right&&b>=front&&b+dd<=d-back){local.push({u:a,v:b,w:ww,d:dd,kind:"wing"});wingStatus="complete"}
 }
 function world(a,b){
  switch(plot.frontage){case "north":return [plot.x+a,plot.y+b];case "south":return [plot.x+a,plot.y+plot.height-1-b];case "west":return [plot.x+b,plot.y+a];default:return [plot.x+plot.width-1-b,plot.y+a]}
 }
 const cells=[],rectangles=[];
 for(const p of local){
  const a=world(p.u,p.v),b=world(p.u+p.w-1,p.v+p.d-1);
  rectangles.push({x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),width:Math.abs(a[0]-b[0])+1,height:Math.abs(a[1]-b[1])+1,kind:p.kind});
  for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++)cells.push(world(p.u+i,p.v+j));
 }
 return {status:"complete",wingStatus,cells,rectangles,entrance:world(u+Math.floor(core.width/2),v)};
}
