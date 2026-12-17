/*
Puppet Motion Exporter for After Effects
MVP: render Puppet-driven comps automatically and package transparent PNG frames
inside one JSON file. No manual frame export is required.
Run: File > Scripts > Run Script File...
*/
(function () {
  function fail(s) { alert("Puppet Motion Exporter\n\n" + s); }
  if (!app.project) return fail("Open an After Effects project first.");
  var comp = app.project.activeItem;
  if (!(comp instanceof CompItem)) return fail("Select a Composition first.");

  var outFile = File.saveDialog("Save Puppet Motion JSON", "*.json");
  if (!outFile) return;
  if (!/\.json$/i.test(outFile.name)) outFile = new File(outFile.fsName + ".json");

  var root = Folder.selectDialog("Choose a temporary render folder (frames are deleted after packaging)");
  if (!root) return;
  var renderFolder = new Folder(root.fsName + "/PuppetMotionTemp");
  if (!renderFolder.exists) renderFolder.create();
  var oldItems = app.project.renderQueue.numItems;
  var rqItem = null;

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
    var data = file.read(); file.close();
    return b64(data);
  }
  function jsonEscape(s) {
    return String(s).replace(/\\/g,"\\\\").replace(/"/g,'\\"').replace(/\r/g,"\\r").replace(/\n/g,"\\n");
  }
  function writeText(file, text) {
    file.encoding = "UTF-8";
    if (!file.open("w")) throw new Error("Cannot write output JSON.");
    file.write(text); file.close();
  }
  function cleanup() {
    try { if (rqItem) rqItem.remove(); } catch (_) {}
    try { var fs = renderFolder.getFiles(); for (var j=0;j<fs.length;j++) if (fs[j] instanceof File) fs[j].remove(); } catch (_) {}
    try { renderFolder.remove(); } catch (_) {}
  }

  app.beginUndoGroup("Puppet Motion Export");
  try {
    var templates = app.project.renderQueue.numItems ? [] : [];
    rqItem = app.project.renderQueue.items.add(comp);
    rqItem.timeSpanStart = comp.workAreaDuration > 0 ? comp.workAreaStart : 0;
    rqItem.timeSpanDuration = comp.workAreaDuration > 0 ? comp.workAreaDuration : comp.duration;
    var om = rqItem.outputModule(1);
    var names = om.templates, chosen = "", alphaOK = false, channelValue = "";
    // Template names are user-defined/localized. Try every PNG template, then
    // inspect its actual Channels setting instead of relying on the template name.
    for (var i=0;i<names.length;i++) {
      if (/png/i.test(names[i])) {
        om.applyTemplate(names[i]);
        om = rqItem.outputModule(1); // reacquire after applying a template
        try { channelValue = String(om.getSetting("Channels")); } catch (_) { channelValue = ""; }
        if (/RGB\s*\+\s*Alpha/i.test(channelValue)) {
          chosen = names[i]; alphaOK = true; break;
        }
      }
    }
    if (!alphaOK) throw new Error(
      "After Effects does not have a PNG Sequence output-module template with RGB + Alpha. " +
      "Create one first: Edit > Templates > Output Module > New, set Format = PNG Sequence, " +
      "Channels = RGB + Alpha, Depth = Millions of Colors+, Color = Straight (Unmatted), " +
      "save it as 'Puppet PNG Alpha', then run this exporter again. " +
      "After Effects scripting cannot reliably change Format/Channels/Depth/Color itself."
    );
    om = rqItem.outputModule(1);
    om.file = new File(renderFolder.fsName + "/puppet-frame.png");
    rqItem.render = true;

    app.project.renderQueue.render();

    var frames = renderFolder.getFiles(function (f) { return f instanceof File && /\.png$/i.test(f.name); });
    frames.sort(function (a,b) {
      var na = a.name.match(/(\d+)(?=\.png$)/i), nb = b.name.match(/(\d+)(?=\.png$)/i);
      return (na ? parseInt(na[1],10) : 0) - (nb ? parseInt(nb[1],10) : 0);
    });
    if (!frames.length) throw new Error("Render produced no PNG frames. Check the selected output template.");

    var fps = comp.frameRate;
    var start = rqItem.timeSpanStart;
    var output = '{"format":"puppet-motion","version":1,"composition":{"name":"' +
      jsonEscape(comp.name) + '","width":' + comp.width + ',"height":' + comp.height +
      ',"frameRate":' + fps + ',"duration":' + (frames.length/fps) +
      ',"startTime":' + start + '},"frames":[';
    for (var n=0;n<frames.length;n++) {
      if (n) output += ",";
      output += '{"index":' + n + ',"time":' + (n/fps) +
        ',"mime":"image/png","data":"data:image/png;base64,' + readBase64(frames[n]) + '"}';
    }
    output += ']}';
    writeText(outFile, output);
    cleanup();
    app.endUndoGroup();
    alert("Puppet Motion Export complete!\n\nFrames: " + frames.length +
      "\nFPS: " + fps + "\nFile: " + outFile.fsName +
      "\n\nThe JSON contains the rendered Puppet result with transparency.");
  } catch (e) {
    cleanup();
    try { app.endUndoGroup(); } catch (_) {}
    fail(e.toString());
  }
})();
