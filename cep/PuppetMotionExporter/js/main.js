(function(){
 var $=function(id){return document.getElementById(id)};
 function evalHost(code,cb){if(window.__adobe_cep__){window.__adobe_cep__.evalScript(code,cb||function(){});}else{cb&&cb("ERROR: CEP bridge unavailable. Open this inside After Effects.");}}
 function selectedMode(){var el=document.querySelector("input[name=mode]:checked");return el?el.value:"auto";}
 function updateMode(){var mode=selectedMode(),help=$("modeHelp"),out=$("outputType"),btn=$("export");if(mode==="lottie"){help.textContent="Standard Lottie: เปิด Bodymovin เพื่อ Export Vector, Shape และ Keyframes ที่รองรับ";out.textContent="Standard Lottie JSON · Bodymovin";btn.textContent="OPEN BODYMOVIN EXPORTER →";}else if(mode==="puppet-lottie"){help.textContent="Puppet → Lottie: Render เฟรมโปร่งใสแล้วฝังเป็น Image Layers ตามโครงสร้าง Lottie JSON ใช้กับ Lottie players ได้ แต่แต่ละเฟรมเป็นภาพ ไม่ใช่เวกเตอร์ที่แก้ไขได้";out.textContent="Lottie JSON · Embedded PNG frames";btn.textContent="EXPORT PUPPET AS LOTTIE →";}else if(mode==="puppet"){help.textContent="Original Puppet Motion: รูปแบบ JSON เฉพาะของ Motion JSON Tester ไม่ใช่ Lottie";out.textContent="Puppet Motion JSON · Proprietary";btn.textContent="EXPORT PUPPET JSON →";}else{help.textContent="Auto / Standard: เปิด Bodymovin สำหรับงาน Vector/Shape ทั่วไป หากมี Puppet deformation ให้เลือก Puppet → Lottie";out.textContent="Standard Lottie JSON · Bodymovin";btn.textContent="OPEN BODYMOVIN EXPORTER →";}}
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
   var mode=selectedMode();
   if(mode==="auto"||mode==="lottie"){ $("status").textContent="Opening Bodymovin. Select the composition, choose JSON output and click Render in Bodymovin.";evalHost("puppetMotionOpenBodymovin()",function(result){$("status").textContent=String(result||"No response")+". Finish the export in Bodymovin.";});return;}
   var outputMode=mode==="puppet-lottie"?"lottie":"puppet";
   var status=$("status"), button=$("export"), progress=$("progressFill");
   if(!window.__adobe_cep__){status.textContent="CEP bridge unavailable. Restart After Effects and reopen the panel.";return;}
   button.disabled=true;
   status.textContent="Opening Save dialog…";
   progress.style.width="5%";
   evalHost("puppetMotionExportWithDialog('"+outputMode+"')",function(result){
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