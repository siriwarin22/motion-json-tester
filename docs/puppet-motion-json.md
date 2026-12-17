# Puppet Motion JSON (MVP)

This exporter preserves the **rendered appearance** of an After Effects Puppet animation. It does not extract AE's internal Puppet mesh or turn it into editable vector geometry.

## Export from After Effects

1. Open the project and select the composition.
2. In After Effects, choose **File → Scripts → Run Script File…**
3. Select `PuppetMotionExporter.jsx`.
4. Choose the destination JSON file and a temporary render folder.
5. The script renders the composition automatically using a PNG sequence output module with alpha, embeds each frame as a Base64 data URL in one JSON file, and removes the temporary frame files.

No manual PNG export or frame-by-frame work is required. The PNG frames are an internal intermediate so the original Puppet deformation is preserved pixel-for-pixel.

## JSON structure

- `format`: `puppet-motion`
- `composition`: width, height, frameRate, duration, startTime
- `frames[]`: sequential frame index, time, MIME type, Base64 PNG data URL

## Important limitations

- This is a raster-frame animation format, not Lottie and not an editable Puppet mesh.
- JSON files can be very large because each frame is embedded as Base64.
- Transparency depends on an installed output-module template that supports PNG sequence + Alpha.
- The exporter uses the active composition's work area when one is set; otherwise it uses the full composition.
- Test on a short composition first. A future iteration should add image compression, atlas packing, progress UI, and a runtime importer in Motion JSON Tester.
