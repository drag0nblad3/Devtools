// Fixed-grid sprite frame manifest. Deterministic view/pose order, explicit
// pivot and padding; render and pixel packing remain separate.
export function planSpriteSheet({views,poses,frameWidth,frameHeight,columns,padding=1,maxPixels=16000000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(views)||!views.length||views.length>360||!views.every(t)||new Set(views).size!==views.length||!Array.isArray(poses)||!poses.length||poses.length>1000||!poses.every(t)||new Set(poses).size!==poses.length||![frameWidth,frameHeight,columns,padding,maxPixels].every(q)||!frameWidth||!frameHeight||!columns||columns>10000)throw Error("invalid sprite sheet");
 const n=views.length*poses.length,w=frameWidth+2*padding,h=frameHeight+2*padding,cols=Math.min(columns,n),rows=Math.ceil(n/cols),width=cols*w,height=rows*h;if(!q(width)||!q(height)||!q(width*height)||width*height>maxPixels)return {status:"budget",frames:[],width:null,height:null};
 const frames=[];for(const pose of poses)for(const view of views){const i=frames.length;frames.push({id:JSON.stringify([pose,view]),pose,view,x:i%cols*w+padding,y:Math.floor(i/cols)*h+padding,width:frameWidth,height:frameHeight,pivot:[frameWidth/2,frameHeight]})}
 return {status:"complete",frames,width,height};
}
