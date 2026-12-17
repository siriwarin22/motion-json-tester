(function(){
 var $=function(id){return document.getElementById(id)};
 function evalHost(code,cb){if(window.__adobe_cep__){window.__adobe_cep__.evalScript(code,cb||function(){});}else{cb&&cb("ERROR: CEP bridge unavailable. Open this inside After Effects.");}}
 function refresh(){
   $("compName").textContent="Checking active composition…";
   evalHost("(function(){var c=app.project?app.project.activeItem:null;if(c&&c instanceof CompItem)return c.name+'|'+c.width+'|'+c.height+'|'+c.frameRate;return 'NONE';})()",function(result){
     if(!result||result==="NONE"||result==="EvalScript error."){$("compName").textContent="No active composition";$("compMeta").textContent="Select a composition in After Effects."; $("export").disabled=true;return;}
     var p=result.split("|");$("compName").textContent=p[0];$("compMeta").textContent=p[1]+" × "+p[2]+" px · "+Number(p[3]).toFixed(2)+" FPS";$("export").disabled=false;
   });
 }
 $("refresh").addEventListener("click",refresh);
 $("export").addEventListener("click",function(){
   var status=$("status"), button=$("export"), progress=$("progressFill");
   if(!window.__adobe_cep__){status.textContent="CEP bridge unavailable. Restart After Effects and reopen the panel.";return;}
   button.disabled=true;
   status.textContent="Opening Save dialog…";
   progress.style.width="5%";
   evalHost("puppetMotionExportWithDialog()",function(result){
     result=String(result||"No response from After Effects host script.");
     if(result.indexOf("SUCCESS:")===0)progress.style.width="100%";
     else progress.style.width="0%";
     status.textContent=result;
     button.disabled=false;
   });
 });;
 refresh();
 setInterval(refresh,2500);
})();