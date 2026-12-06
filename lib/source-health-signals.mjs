// Bounded lexical maintenance signals. Not a language parser or a proof of equivalence.
const hash=s=>{let a=2166136261,b=2246822519;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,3266489917)}return (a>>>0).toString(16).padStart(8,"0")+(b>>>0).toString(16).padStart(8,"0")};
export const SOURCE_HEALTH_VERSION=2;
// Mask quoted text and comments before counting control-flow keywords. Regex,
// template interpolation, multiline Python strings and JSX are not fully parsed.
function maskedLines(source,hashComments){
 let block=false,quote=null,escaped=false;const result=[];
 for(const line of source.split(/\r?\n/)){
  let out="";
  for(let i=0;i<line.length;i++){
   const c=line[i],n=line[i+1];
   if(block){if(c==="*"&&n==="/"){block=false;i++;}continue;}
   if(quote){if(escaped)escaped=false;else if(c==="\\")escaped=true;else if(c===quote)quote=null;continue;}
   if(!hashComments&&c==="/"&&n==="*"){block=true;out+=" ";i++;continue;}
   if((!hashComments&&c==="/"&&n==="/")||(hashComments&&c==="#"))break;
   if(c==='"'||c==="'"||(!hashComments&&c==="`")){quote=c;out+=" ";continue;}
   out+=c;
  }
  if(quote!=="`"){quote=null;escaped=false;}
  result.push(out);
 }
 return result;
}
// Identifier-renaming fingerprint: preserves repeated identifier relationships,
// operators, control keywords and member names. Literal strings are masked and
// numbers generalized; it is a weaker candidate than a literal block match.
const keywords=new Set("if else elif for while do switch case catch except finally try throw return break continue const let var function class extends import export from as new typeof instanceof in of def func static async await yield match when and or not is true false null None True False self this pass".split(" "));
function shapeKey(text){
 const tokens=text.match(/[A-Za-z_$][\w$]*|\d+(?:\.\d+)?|===|!==|==|!=|<=|>=|=>|&&|\|\||\+\+|--|\+=|-=|[^\s]/g)??[];
 if(tokens.length<35)return null;
 const names=new Map(),out=[];
 for(let i=0;i<tokens.length;i++){
  const t=tokens[i];
  if(/^\d/.test(t))out.push("#");
  else if(/^[A-Za-z_$]/.test(t)&&!keywords.has(t)&&tokens[i-1]!=="."){
   if(!names.has(t))names.set(t,names.size);out.push("$"+names.get(t));
  }else out.push(t);
 }
 if(names.size<4)return null;
 return hash(out.join(" "));
}
export function sourceHealthSignals(path,source,symbols){
 const hashComments=/\.(?:py|gd)$/.test(path),lines=maskedLines(source,hashComments);
 const decisions=lines.map(s=>(s.match(/\b(?:if|elif|else if|for|while|case|catch|except|when)\b|&&|\|\||\b(?:and|or)\b/g)||[]).length);
 const prefix=[0];for(const n of decisions)prefix.push(prefix.at(-1)+n);
 // Declaration-to-next-declaration spans, not AST function bodies. Nested
 // declarations can split an outer routine, so these are inspection hints.
 const marks=[...new Set(symbols.map(s=>s.line))].filter(n=>n>=1&&n<=lines.length).sort((a,b)=>a-b);
 const regions=symbols.filter(s=>s.role==="function"||s.role==="class").slice(0,1000).map(s=>{
  const start=s.line, end=(marks.find(n=>n>start)??lines.length+1)-1;
  return {name:s.name,start,end,span:end-start+1,decisions:prefix[end]-prefix[start-1]};
 });
 // Six consecutive substantive lines, normalized only for spacing and
 // full-line comments. Keep literals and identifiers; never export source text.
 const raw=source.split(/\r?\n/),sub=[];
 for(let i=0;i<raw.length;i++){
  const t=raw[i].trim();
  if(!t||/^(?:\/\/|#|\/\*|\*|\*\/)/.test(t)||!/[A-Za-z0-9_$]/.test(t))continue;
  sub.push({line:i+1,text:t});
 }
 const blocks=[],seen=new Set();let truncated=false;
 for(let i=0;i+5<sub.length;i++){
  const window=sub.slice(i,i+6);if(window.at(-1).line-window[0].line>15)continue;
  const text=window.map(x=>x.text).join("\n");if(text.length<120)continue;
  const key=hash(text);if(seen.has(key))continue;seen.add(key);
  if(blocks.length>=256){truncated=true;break;}
  const shape=shapeKey(window.map(x=>lines[x.line-1]).join("\n"));
  blocks.push({key,shape,start:window[0].line,end:window.at(-1).line});
 }
 return {version:SOURCE_HEALTH_VERSION,decisionTokens:prefix.at(-1),regions,blocks,blocksTruncated:truncated};
}
