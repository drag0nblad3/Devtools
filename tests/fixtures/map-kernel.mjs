export default async function task(input){
 if(input.fail)throw Error("fixture failure");
 let sum=0;for(let i=0;i<input.count;i++)sum+=(i%17)*input.factor;
 return {id:input.id,sum}
}
