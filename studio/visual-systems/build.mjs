import {readFileSync,writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const strip=s=>s.replace(/^import .*;\r?\n/gm,"").replace(/^export (?=(?:function|const) )/gm,"");
export function buildStandalone(){
 const core=strip(read("./model.mjs")),experiments=strip(read("./experiments.mjs")),examples=strip(read("./examples.mjs")),app=strip(read("./app.mjs"));
 const script="const core=(()=>{\n"+core+"\nreturn {validateModel,runModel,compareScenarios};})();\nconst {validateModel,runModel,compareScenarios}=core;\n"+experiments+"\n"+examples+"\n"+app;
 if(/<\/script/i.test(script))throw Error("Unsafe script terminator");
 return read("./index.html").replace('<link rel="stylesheet" href="style.css">',()=>"<style>"+read("./style.css")+"</style>").replace('<script type="module" src="app.mjs"></script>',()=>'<script type="module">\n'+script+'\n</script>');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 if(!process.argv[2])throw Error("Usage: node studio/visual-systems/build.mjs OUTPUT.html");
 writeFileSync(process.argv[2],buildStandalone(),{flag:"wx"});
}
