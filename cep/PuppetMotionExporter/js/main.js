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
   if(!window.cep||!window.cep.fs||!window.cep.fs.showSaveDialogEx){status.textContent="CEP save dialog API is unavailable in this After Effects version.";return;}
   // CEP signature: showSaveDialogEx(isFolder, title, initialPath, fileTypes, defaultName)
   var save;
   try { save=window.cep.fs.showSaveDialogEx(false,"Save Puppet Motion JSON","",["json"],"puppet-animation.json"); }
   catch(dialogError){status.textContent="Could not open Save dialog: "+dialogError.toString();return;}
   if(!save){status.textContent="Save dialog returned no result.";return;}
   if(save.err!==0){status.textContent="Save cancelled or failed (CEP code "+save.err+").";return;}
   var path=(typeof save.data==="string")?save.data:(save.data&&save.data.length?save.data[0]:"");
   if(!path){status.textContent="No output file selected.";return;}
   if(!/\\.json$/i.test(path))path+=".json";
   button.disabled=true;
   status.textContent="Starting After Effects render…";
   progress.style.width="12%";
   var escaped=path.replace(/\\/g,"\\\\").replace(/'/g,"\\'");
   evalHost("puppetMotionExportJSON('"+escaped+"')",function(result){
     result=String(result||"No response from After Effects host script.");
     progress.style.width=result.indexOf("SUCCESS:")===0?"100%":"0%";
     status.textContent=result;
     button.disabled=false;
   });
 });;
 refresh();
 setInterval(refresh,2500);
})();