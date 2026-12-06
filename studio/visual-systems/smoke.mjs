// Instrument a temporary standalone build with trusted browser assertions.
// This is a test artifact, never the user-distributed HTML.
import {writeFileSync} from "node:fs";
import {buildStandalone} from "./build.mjs";
const output=process.argv[2];if(!output)throw Error("Usage: node studio/visual-systems/smoke.mjs OUTPUT.html");
const smoke=String.raw`
const by=id=>document.getElementById(id);
const requireThat=(condition,message)=>{if(!condition)throw Error(message);};
try{
 requireThat(by("status").textContent.includes("Example model loaded"),"startup");
 by("ticks").value="8";by("run").click();
 requireThat(!by("results-export").disabled&&by("results").textContent.includes("Executed"),"run");
 by("event-tick").value="2";by("event-kind").value="stockDelta";by("event-kind").dispatchEvent(new Event("change"));
 by("event-target").value="food";by("event-value").value="-10";by("add-event").click();
 requireThat(by("events").textContent.includes("Tick 2"),"event creation");
 requireThat(by("results-export").disabled,"stale results cleared");
 by("check-metric").value="final";by("check-metric").dispatchEvent(new Event("change"));
 by("check-target").value="food";by("check-op").value="gte";by("check-value").value="0";by("add-check").click();
 by("run").click();requireThat(by("check-results").textContent.includes("1 passed"),"acceptance check");
 by("trials").value="3";by("monte-carlo").click();requireThat(!by("trials-export").disabled&&by("trial-result").textContent.includes("100.0%"),"repeated trials");
 by("sweep-flow").value="farm";by("sweep-stock").value="food";by("sweep-start").value="0";by("sweep-end").value="2";by("sweep-step").value="1";by("sweep").click();requireThat(!by("sweep-export").disabled&&by("sweep-result").textContent.includes("PASS"),"sweep");
 by("add-stock").click();requireThat(by("stocks").textContent.includes("New stock"),"stock edit");
 by("undo").click();requireThat(!by("stocks").textContent.includes("New stock"),"undo");
 by("redo").click();requireThat(by("stocks").textContent.includes("New stock"),"redo");
 const mark=document.createElement("p");mark.id="browser-smoke-result";mark.textContent="VISUAL_SYSTEMS_INTERACTION_PASS";document.body.append(mark);
}catch(e){const mark=document.createElement("p");mark.id="browser-smoke-result";mark.textContent="VISUAL_SYSTEMS_INTERACTION_FAIL: "+e.message;document.body.append(mark);}
`;
writeFileSync(output,buildStandalone().replace("</body>",()=>'<script type="module">'+smoke+'</script></body>'),{flag:"wx"});
