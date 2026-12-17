# Puppet Motion Exporter

## Install the dockable panel (macOS)

1. Download [PuppetMotionExporter.jsx](../after-effects/PuppetMotionExporter.jsx).
2. In After Effects, choose **File → Scripts → Install ScriptUI Panel...** if this command is available. Otherwise copy the file into:
   `/Applications/Adobe After Effects <version>/Scripts/ScriptUI Panels/`
3. Restart After Effects.
4. Open **Window → Puppet Motion Exporter**.
5. Select a composition, click **Refresh active composition**, then click **EXPORT PUPPET JSON** and choose where to save it.

The panel is designed for a simple, Bodymovin-style workflow: select comp → export. It creates and removes its temporary render folder automatically.

## One-time alpha setup

The exporter needs an Output Module template whose actual Channels setting is **RGB + Alpha**. If the panel reports that none exists, create one in After Effects' Output Module Templates. Choose PNG Sequence, RGB + Alpha, Millions of Colors+, and Straight (Unmatted), then save the template. The script detects the setting rather than depending on the template's name.

## Open the exported JSON

Open [Motion JSON Tester](https://siriwarin22.github.io/motion-json-tester/) and upload the exported JSON. The tester recognizes the `puppet-motion` format and previews its frames.

## What this format preserves

It preserves the rendered appearance of the Puppet animation, including deformation and transparency, by rendering frames automatically inside After Effects and embedding them as Base64 PNG data in one JSON file. You do not manually export or manage PNG frames.

This is a raster-frame animation format, not an editable Puppet mesh or a Lottie-compatible vector animation. JSON size can be large. The current prototype still requires an After Effects PNG Sequence output template with RGB + Alpha.
