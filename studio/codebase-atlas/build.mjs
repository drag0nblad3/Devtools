// Build a single offline HTML file without a bundler or dependency install.
// Only the trusted toolkit modules listed below are included.
import {readFileSync,writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const strip=source=>source.replace(/^import .*;\r?\n/gm,"").replace(/^export (?=(?:async )?(?:function|const) )/gm,"");
export function buildStandalone(){
 const modules=[
  ["signals","../../lib/source-health-signals.mjs",[],["sourceHealthSignals","SOURCE_HEALTH_VERSION"]],
  ["dependencyAdapters","../../lib/source-dependency-adapters.mjs",[],["extractDependencyHints","createDependencyResolver","DEPENDENCY_ADAPTER_VERSION"]],
  ["index","../../lib/development-index.mjs",["signals","dependencyAdapters"],["allowedSourcePath","buildDevelopmentIndex","selectDevelopmentContext","analyzeDevelopmentIndex","createDevelopmentAnalyzer"]],
  ["health","./health.mjs",["index"],["buildHealth","checkIndex","compareIndexes"]],
  ["sources","./sources.mjs",["index"],["sampleIndex","localIndex","githubIndex","createPublicScanCache"]],
  ["maintenance","./maintenance.mjs",["index","health"],["maintenanceReport"]],
  ["history","./history.mjs",["index"],["summarizeHistory","historyHotspots"]],
  ["portfolio","./portfolio.mjs",[],["projectSnapshot","validatePortfolio","saveProjectSnapshot","comparePortfolio","portfolioTrends"]],
  ["architecture","./architecture.mjs",["health"],["validateArchitecturePolicy","architectureReport","directoryView"]],
  ["coverage","./coverage.mjs",["index"],["parseLcov","coverageReport"]],
  ["assignments","./assignments.mjs",["index","health"],["buildAssignments","assignmentsMarkdown"]],
  ["workerTasks","./worker-tasks.mjs",["index","health","maintenance","assignments"],["computeWorkspace","runAtlasTask"]],
  ["workerClient","./worker-client.mjs",["workerTasks"],["openAtlasWorker","executeAtlasTask"]],
  ["app","./app.mjs",["index","health","sources","maintenance","history","portfolio","architecture","coverage","assignments","workerClient"],[]]
 ];
 const exportsBy=new Map(modules.map(([name,,,exports])=>[name,exports]));
 const bundle=selected=>selected.map(([name,path,deps,exports])=>{
  const bindings=deps.map(dep=>"const {"+exportsBy.get(dep).join(",")+"} = __atlas_"+dep+";").join("\n");
  return "const __atlas_"+name+" = (()=>{\n"+bindings+"\n"+strip(read(path))+"\nreturn {"+exports.join(",")+"};\n})();";
 }).join("\n");
 const script=bundle(modules);
 const worker=bundle(modules.filter(([name])=>["signals","dependencyAdapters","index","health","maintenance","assignments","workerTasks"].includes(name)))+"\nconst {runAtlasTask}=__atlas_workerTasks;\n"+strip(read("./index-worker.mjs"));
 if(/<\/script/i.test(script)||/<\/script/i.test(worker))throw Error("Unsafe script terminator in bundled source");
 return read("./index.html").replace('<link rel="stylesheet" href="style.css">',()=>"<style>"+read("./style.css")+"</style>")
 .replace('<a href="../">DEV TOOLS / STUDIO</a>',"<small>DEV TOOLS / STUDIO</small>")
 .replace('<script type="module" src="app.mjs"></script>',()=>'<script type="text/plain" id="atlas-worker-source">\n'+worker+'\n</script><script type="module">\n'+script+'\n</script>');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const output=process.argv[2];if(!output)throw Error("Usage: node studio/codebase-atlas/build.mjs OUTPUT.html");
 writeFileSync(output,buildStandalone(),{flag:"wx"});console.log(output);
}
