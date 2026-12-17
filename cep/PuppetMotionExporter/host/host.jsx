/*
  Puppet Motion Exporter - CEP host bridge
  Renders the selected After Effects composition to an alpha PNG sequence
  internally, then packages frames into a single puppet-motion JSON file.
*/
function puppetMotionExportJSON(outputPath, outputMode) {
    var comp = app.project ? app.project.activeItem : null;
    if (!(comp instanceof CompItem)) return "ERROR: Select a composition first.";
    var outputFile = new File(outputPath);
    if (!outputFile.parent.exists && !outputFile.parent.create()) return "ERROR: Cannot create output folder.";

    var tempFolder = new Folder(outputFile.parent.fsName + "/.PuppetMotionTemp_" + (new Date().getTime()));
    if (!tempFolder.create()) return "ERROR: Cannot create temporary render folder.";

    var queue = app.project.renderQueue;
    var oldStates = [];
    var rqItem = null;
    function cleanup() {
        for (var q=0; q<oldStates.length; q++) {
            try { oldStates[q].item.render = oldStates[q].render; } catch(e) {}
        }
        try { if (rqItem) rqItem.remove(); } catch(e) {}
        try {
            var files = tempFolder.getFiles();
            for (var i=0; i<files.length; i++) if (files[i] instanceof File) files[i].remove();
            tempFolder.remove();
        } catch(e) {}
    }
    function jsonEscape(s) {
        return String(s).replace(/\\/g,"\\\\").replace(/"/g,'\\"').replace(/\r/g,"\\r").replace(/\n/g,"\\n");
    }
    function base64(bin) {
        var chars="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", out="", i=0, a,b,c;
        while(i<bin.length) {
            a=bin.charCodeAt(i++)&255;
            b=i<bin.length?bin.charCodeAt(i++)&255:NaN;
            c=i<bin.length?bin.charCodeAt(i++)&255:NaN;
            out+=chars.charAt(a>>2);
            out+=chars.charAt(((a&3)<<4)|(isNaN(b)?0:b>>4));
            out+=isNaN(b)?"=":chars.charAt(((b&15)<<2)|(isNaN(c)?0:c>>6));
            out+=isNaN(c)?"=":chars.charAt(c&63);
        }
        return out;
    }
    try {
        // Only render the new item; preserve all pre-existing queue states.
        for (var n=1; n<=queue.numItems; n++) {
            var item=queue.item(n);
            // Only QUEUED items allow changing the render flag. Completed,
            // stopped, or currently rendering queue items must be left alone.
            if (item.status === RQItemStatus.QUEUED) {
                oldStates.push({item:item,render:item.render});
                item.render=false;
            }
        }
        rqItem=queue.items.add(comp);
        var start=comp.workAreaDuration>0?comp.workAreaStart:0;
        var duration=comp.workAreaDuration>0?comp.workAreaDuration:comp.duration;
        rqItem.timeSpanStart=start;
        rqItem.timeSpanDuration=duration;

        var om=rqItem.outputModule(1);
        var templates=om.templates;
        var chosen=false;
        for(var t=0;t<templates.length;t++) {
            if(templates[t]==="Puppet PNG Alpha") {
                om.applyTemplate(templates[t]);
                chosen=true;
                break;
            }
        }
        if(!chosen) throw new Error("Output Module template 'Puppet PNG Alpha' not found. Create it once in After Effects.");
        om=rqItem.outputModule(1);
        // The user-created template was verified in AE's Output Module UI.
        // getSetting("Channels") is inconsistent across AE versions/locales,
        // so do not reject a valid template based on its scripting string.
        om.file=new File(tempFolder.fsName+"/puppet-frame_[#####].png");
        rqItem.render=true;
        queue.render();

        for(var r=0;r<oldStates.length;r++) {
            try { oldStates[r].item.render=oldStates[r].render; } catch(e) {}
        }
        oldStates=[];

        var frames=tempFolder.getFiles(function(f){return f instanceof File && /\.png$/i.test(f.name);});
        frames.sort(function(a,b){
            var ma=a.name.match(/(\d+)(?=\.png$)/i), mb=b.name.match(/(\d+)(?=\.png$)/i);
            return (ma?parseInt(ma[1],10):0)-(mb?parseInt(mb[1],10):0);
        });
        if(!frames.length) {
            var allFiles=tempFolder.getFiles();
            var names=[];
            for(var z=0;z<allFiles.length;z++) names.push(allFiles[z].name);
            var detail="No PNG frames were detected. Render Queue status: "+rqItem.status+
                ". Output Module: "+om.name+
                ". Expected sequence: "+om.file.fsName+
                ". Temp folder: "+tempFolder.fsName+
                ". Files found: "+(names.length?names.join(", "):"(none)")+
                ". Check the Render Queue for a failed item or Output Module error.";
            throw new Error(detail);
        }
        var fps=comp.frameRate;
        var result;
        if (outputMode === "lottie") {
            var assets=[], layers=[];
            for (var lf=0; lf<frames.length; lf++) {
                frames[lf].encoding="BINARY";
                if (!frames[lf].open("r")) throw new Error("Cannot read rendered frame "+frames[lf].name);
                var imageData=frames[lf].read(); frames[lf].close();
                var imageId="puppet_frame_"+lf;
                assets.push({id:imageId,w:comp.width,h:comp.height,u:"",p:"data:image/png;base64,"+base64(imageData),e:1});
                layers.push({ddd:0,ind:lf+1,ty:2,nm:"Puppet frame "+(lf+1),refId:imageId,sr:1,
                    ks:{o:{a:0,k:100},r:{a:0,k:0},p:{a:0,k:[comp.width/2,comp.height/2,0]},a:{a:0,k:[comp.width/2,comp.height/2,0]},s:{a:0,k:[100,100,100]}},
                    ao:0,ip:lf,op:lf+1,st:0,bm:0});
            }
            result=JSON.stringify({v:"5.7.4",fr:fps,ip:0,op:frames.length,w:comp.width,h:comp.height,
                nm:comp.name+" - Puppet Lottie Image Sequence",ddd:0,assets:assets,layers:layers,markers:[]});
        } else {
            result='{"format":"puppet-motion","version":1,"composition":{"name":"'+jsonEscape(comp.name)+'","width":'+comp.width+',"height":'+comp.height+',"frameRate":'+fps+',"duration":'+(frames.length/fps)+',"startTime":'+start+'},"frames":[';
            for(var f=0;f<frames.length;f++) {
                if(f) result+=",";
                frames[f].encoding="BINARY";
                if(!frames[f].open("r")) throw new Error("Cannot read rendered frame "+frames[f].name);
                var raw=frames[f].read(); frames[f].close();
                result+='{"index":'+f+',"time":'+(f/fps)+',"mime":"image/png","data":"data:image/png;base64,'+base64(raw)+'"}';
            }
            result+="]}";
        }'{"format":"puppet-motion","version":1,"composition":{"name":"'+jsonEscape(comp.name)+'","width":'+comp.width+',"height":'+comp.height+',"frameRate":'+fps+',"duration":'+(frames.length/fps)+',"startTime":'+start+'},"frames":[';
        for(var f=0;f<frames.length;f++) {
            if(f) result+=",";
            frames[f].encoding="BINARY";
            if(!frames[f].open("r")) throw new Error("Cannot read rendered frame "+frames[f].name);
            var raw=frames[f].read(); frames[f].close();
            result+='{"index":'+f+',"time":'+(f/fps)+',"mime":"image/png","data":"data:image/png;base64,'+base64(raw)+'"}';
        }
        result+="]}";
        outputFile.encoding="UTF-8";
        if(!outputFile.open("w")) throw new Error("Cannot write JSON output.");
        outputFile.write(result);
        outputFile.close();
        cleanup();
        return "SUCCESS: Exported "+frames.length+" frames to "+outputFile.fsName;
    } catch(err) {
        cleanup();
        return "ERROR: "+err.toString();
    }
}

/* Host-side Save dialog avoids CEP fs dialog return-code differences. */
function puppetMotionExportWithDialog(outputMode) {
    var title = outputMode === "lottie" ? "Save Puppet Lottie JSON" : "Save Puppet Motion JSON";
    var target = File.saveDialog(title, "JSON:*.json");
    if (!target) return "CANCELLED: Save dialog was cancelled.";
    if (!/\.json$/i.test(target.name)) target = new File(target.fsName + ".json");
    return puppetMotionExportJSON(target.fsName, outputMode);
}

/* Open the installed Bodymovin panel for standards-compliant Lottie JSON export. */
function puppetMotionOpenBodymovin() {
    var names = ["Bodymovin", "bodymovin", "Bodymovin.jsx"];
    for (var i=0; i<names.length; i++) {
        try {
            var commandId = app.findMenuCommandId(names[i]);
            if (commandId && commandId > 0) {
                app.executeCommand(commandId);
                return "SUCCESS: Bodymovin panel command was launched. Select the composition and render JSON in Bodymovin.";
            }
        } catch (e) {}
    }
    return "ERROR: Bodymovin panel was not found. Install/enable the Bodymovin extension, restart After Effects, then choose Window > Extensions > Bodymovin.";
}
