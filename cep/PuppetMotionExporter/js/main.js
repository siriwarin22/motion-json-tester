(function(){
 var $=function(id){return document.getElementById(id)};
 function evalHost(code,cb){if(window.__adobe_cep__){window.__adobe_cep__.evalScript(code,cb||function(){});}else{cb&&cb("ERROR: CEP bridge unavailable. Open this inside After Effects.");}}
 function selectedMode(){var el=document.querySelector("input[name=mode]:checked");return el?el.value:"auto";}
 function updateMode(){var mode=selectedMode(),help=$("modeHelp"),out=$("outputType"),btn=$("export");if(mode==="lottie"){help.textContent="Standard Lottie: เปิด Bodymovin เพื่อ Export JSON แบบ Vector และ Keyframes โดยตรง (ต้องติดตั้ง Bodymovin แยก)";out.textContent="Standard Lottie JSON · Bodymovin";btn.textContent="OPEN BODYMOVIN EXPORTER →";}else if(mode==="puppet"){help.textContent="Puppet Motion: Render ทุกเฟรมเป็น PNG โปร่งใสชั่วคราว แล้วฝังลงใน JSON ไฟล์เดียว เหมาะกับ Puppet / Mesh Deformation";out.textContent="Puppet Motion JSON · Alpha frames";btn.textContent="EXPORT PUPPET JSON →";}else{help.textContent="Auto: ใช้ Bodymovin สำหรับ Lottie/Vector animation หากต้องการเก็บ Puppet deformation ให้เลือก Puppet Motion JSON";out.textContent="Auto · Standard Lottie JSON";btn.textContent="OPEN LOTTIE EXPORTER →";}}
 document.querySelectorAll("input[name=mode]").forEach(function(el){el.addEventListener("change",updateMode);});
 function refresh(){
   $("compName").textContent="Checking active composition…";
   evalHost("(function(){var c=app.project?app.project.activeItem:null;if(c&&c instanceof CompItem)return c.name+'|'+c.width+'|'+c.height+'|'+c.frameRate;return 'NONE';})()",function(result){
     if(!result||result==="NONE"||result==="EvalScript error."){$("compName").textContent="No active composition";$("compMeta").textContent="Select a composition in After Effects."; $("export").disabled=true;return;}
     var p=result.split("|");$("compName").textContent=p[0];$("compMeta").textContent=p[1]+" × "+p[2]+" px · "+Number(p[3]).toFixed(2)+" FPS";$("export").disabled=false;
   });
 }
 $("refresh").addEventListener("click",refresh);
 $("openBodymovin").addEventListener("click",function(){evalHost("puppetMotionOpenBodymovin()",function(result){$("status").textContent=String(result||"No response");});});
 $("export").addEventListener("click",function(){
   if(selectedMode()!=="puppet"){ $("status").textContent="Opening Bodymovin. In its panel, select this composition, choose the save folder, then click Render to export the standard Lottie JSON.";evalHost("puppetMotionOpenBodymovin()",function(result){$("status").textContent=String(result||"No response")+". If Bodymovin opens, finish the JSON export there.";});return;}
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
 updateMode();refresh();
 setInterval(refresh,2500);
})();