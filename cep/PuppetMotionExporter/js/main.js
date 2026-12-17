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
   if(!window.cep||!window.cep.fs){$("status").textContent="CEP file dialog is unavailable.";return;}
   var save=window.cep.fs.showSaveDialogEx("Save Puppet Motion JSON","","JSON file","puppet-animation.json");
   if(!save||save.err!==0||!save.data)return;
   var path=(typeof save.data==="string")?save.data:save.data[0];
   if(!path)return;
   if(!/\.json$/i.test(path))path+=".json";
   $("export").disabled=true;$("status").textContent="Rendering composition… this may take a while.";$("progressFill").style.width="25%";
   var escaped=path.replace(/\\/g,"\\\\").replace(/'/g,"\\'");
   evalHost("puppetMotionExportJSON('"+escaped+"')",function(result){
     $("progressFill").style.width=result.indexOf("SUCCESS:")===0?"100%":"0%";
     $("status").textContent=result||"Export finished.";
     $("export").disabled=false;
   });
 });
 refresh();
 setInterval(refresh,2500);
})();