/*
Puppet Motion Exporter - dockable ScriptUI panel
Install this file in After Effects/Scripts/ScriptUI Panels, restart AE,
then open it from Window > Puppet Motion Exporter.
*/
(function (thisObj) {
  var SCRIPT_NAME = "Puppet Motion Exporter";
  function buildUI(thisObj) {
    var win = (thisObj instanceof Panel) ? thisObj : new Window("palette", SCRIPT_NAME, undefined, {resizeable:true});
    win.orientation = "column"; win.alignChildren = ["fill","top"]; win.spacing = 10; win.margins = 14;
    var heading = win.add("statictext", undefined, "PUPPET MOTION EXPORTER");
    heading.graphics.font = ScriptUI.newFont("Arial", "BOLD", 15);
    win.add("statictext", undefined, "Export Puppet animation to one transparent JSON file.");
    var compPanel = win.add("panel", undefined, "Composition");
    compPanel.orientation = "column"; compPanel.alignChildren = ["fill","top"]; compPanel.margins = 10;
    var compLabel = compPanel.add("statictext", undefined, "Active composition: checking...");
    var refresh = compPanel.add("button", undefined, "Refresh active composition");
    var outPanel = win.add("panel", undefined, "Export");
    outPanel.orientation = "column"; outPanel.alignChildren = ["fill","top"]; outPanel.margins = 10;
    var pathText = outPanel.add("statictext", undefined, "Output: choose when exporting");
    var status = win.add("statictext", undefined, "Ready. Select a composition in After Effects.");
    status.characters = 48;
    var exportBtn = win.add("button", undefined, "EXPORT PUPPET JSON");
    exportBtn.preferredSize.height = 38;
    var help = win.add("statictext", undefined, "Requires a PNG Sequence output template with RGB + Alpha.", {multiline:true});
    help.graphics.foregroundColor = help.graphics.newPen(help.graphics.PenType.SOLID_COLOR, [0.65,0.65,0.65], 1);
    function getComp() {
      var c = app.project ? app.project.activeItem : null;
      if (c && c instanceof CompItem) return c;
      return null;
    }
    function refreshComp() {
      var c = getComp();
      compLabel.text = c ? c.name + "  •  " + c.width + " × " + c.height + "  •  " + c.frameRate + " FPS" : "No active composition. Select a comp first.";
      exportBtn.enabled = !!c;
    }
    refresh.onClick = refreshComp;
    exportBtn.onClick = function () {
      var comp = getComp();
      if (!comp) { alert("Select a composition first."); refreshComp(); return; }
      var outFile = File.saveDialog("Save Puppet Motion JSON", "*.json");
      if (!outFile) return;
      if (!/\.json$/i.test(outFile.name)) outFile = new File(outFile.fsName + ".json");
      status.text = "Preparing export..."; win.update();
      try {
        exportComposition(comp, outFile, function (s) { status.text = s; win.update(); });
        status.text = "Export complete: " + outFile.name;
        alert("Puppet Motion JSON exported successfully!\n" + outFile.fsName);
      } catch (e) {
        status.text = "Export failed.";
        alert(SCRIPT_NAME + "\n\n" + e.toString());
      }
    };
    refreshComp();
    // Force ScriptUI to calculate and paint all controls in both docked
    // panels and floating palettes. Some macOS AE builds otherwise show
    // an empty dark window until a resize event occurs.
    win.minimumSize = [300, 260];
    win.preferredSize = [360, 320];
    win.layout.orientation = "column";
    win.layout.alignChildren = ["fill", "top"];
    win.layout.spacing = 10;
    win.layout.margins = 14;
    win.layout.layout(true);
    win.layout.resize();
    win.onResizing = win.onResize = function () {
      this.layout.resize();
    };
    return win;
  }

  function exportComposition(comp, outFile, report) {
    var outDir = outFile.parent;
    var renderFolder = new Folder(outDir.fsName + "/.PuppetMotionTemp_" + (new Date().getTime()));
    if (!renderFolder.create()) throw new Error("Cannot create temporary render folder beside output JSON.");
    var rqItem = null, previousRenderStates = [];
    function b64(bin) {
      var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
      var out = "", i = 0, c1, c2, c3;
      while (i < bin.length) {
        c1 = bin.charCodeAt(i++) & 255;
        c2 = i < bin.length ? bin.charCodeAt(i++) & 255 : NaN;
        c3 = i < bin.length ? bin.charCodeAt(i++) & 255 : NaN;
        out += chars.charAt(c1 >> 2);
        out += chars.charAt(((c1 & 3) << 4) | (isNaN(c2) ? 0 : c2 >> 4));
        out += isNaN(c2) ? "=" : chars.charAt(((c2 & 15) << 2) | (isNaN(c3) ? 0 : c3 >> 6));
        out += isNaN(c3) ? "=" : chars.charAt(c3 & 63);
      }
      return out;
    }
    function readBase64(file) {
      file.encoding = "BINARY";
      if (!file.open("r")) throw new Error("Cannot read rendered frame: " + file.fsName);
      var data = file.read(); file.close(); return b64(data);
    }
    function esc(s) { return String(s).replace(/\\/g,"\\\\").replace(/"/g,'\\"').replace(/\r/g,"\\r").replace(/\n/g,"\\n"); }
    function cleanup() {
      for (var rs=0;rs<previousRenderStates.length;rs++) {
        try { previousRenderStates[rs].item.render = previousRenderStates[rs].render; } catch (_) {}
      }
      previousRenderStates = [];
      try { if (rqItem) rqItem.remove(); } catch (_) {}
      try { var fs = renderFolder.getFiles(); for (var j=0;j<fs.length;j++) if (fs[j] instanceof File) fs[j].remove(); } catch (_) {}
      try { renderFolder.remove(); } catch (_) {}
    }
    try {
      report("Preparing composition render...");
      // Temporarily disable existing queued items: renderQueue.render()
      // renders all enabled queue items, not only the item created here.
      for (var q=1;q<=app.project.renderQueue.numItems;q++) {
        var existing = app.project.renderQueue.item(q);
        previousRenderStates.push({item:existing, render:existing.render});
        existing.render = false;
      }
      rqItem = app.project.renderQueue.items.add(comp);
      var start = comp.workAreaDuration > 0 ? comp.workAreaStart : 0;
      var duration = comp.workAreaDuration > 0 ? comp.workAreaDuration : comp.duration;
      rqItem.timeSpanStart = start; rqItem.timeSpanDuration = duration;
      var om = rqItem.outputModule(1), names = om.templates, found = false, channel = "";
      for (var i=0;i<names.length;i++) {
        if (/png/i.test(names[i])) {
          om.applyTemplate(names[i]); om = rqItem.outputModule(1);
          try { channel = String(om.getSetting("Channels")); } catch (_) { channel = ""; }
          if (/RGB\s*\+\s*Alpha/i.test(channel)) { found = true; break; }
        }
      }
      if (!found) throw new Error("No PNG Sequence template with RGB + Alpha was found. Create it once in Edit > Templates > Output Module, then retry.");
      om = rqItem.outputModule(1);
      om.file = new File(renderFolder.fsName + "/puppet-frame.png");
      rqItem.render = true;
      report("Rendering Puppet frames in After Effects...");
      app.project.renderQueue.render();
      for (var rs=0;rs<previousRenderStates.length;rs++) {
        try { previousRenderStates[rs].item.render = previousRenderStates[rs].render; } catch (_) {}
      }
      previousRenderStates = [];
      var frames = renderFolder.getFiles(function (f) { return f instanceof File && /\.png$/i.test(f.name); });
      frames.sort(function (a,b) {
        var na=a.name.match(/(\d+)(?=\.png$)/i), nb=b.name.match(/(\d+)(?=\.png$)/i);
        return (na?parseInt(na[1],10):0)-(nb?parseInt(nb[1],10):0);
      });
      if (!frames.length) throw new Error("Render produced no PNG frames.");
      report("Packaging " + frames.length + " frames into JSON...");
      var fps=comp.frameRate;
      var output='{"format":"puppet-motion","version":1,"composition":{"name":"'+esc(comp.name)+'","width":'+comp.width+',"height":'+comp.height+',"frameRate":'+fps+',"duration":'+(frames.length/fps)+',"startTime":'+start+'},"frames":[';
      for (var n=0;n<frames.length;n++) {
        if (n) output+=",";
        output+='{"index":'+n+',"time":'+(n/fps)+',"mime":"image/png","data":"data:image/png;base64,'+readBase64(frames[n])+'"}';
      }
      output+=']}';
      outFile.encoding="UTF-8";
      if (!outFile.open("w")) throw new Error("Cannot write JSON output file.");
      outFile.write(output); outFile.close();
      cleanup();
    } catch (e) { cleanup(); throw e; }
  }

  var panel = buildUI(thisObj);
  if (panel instanceof Window) { panel.center(); panel.show(); }
})(this);
