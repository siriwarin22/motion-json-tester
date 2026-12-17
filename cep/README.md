# Puppet Motion Exporter — CEP Panel (Beta)

A dual-mode After Effects JSON exporter. Use **Standard Lottie JSON** through the Bodymovin extension for vector/keyframe animation, or **Puppet Motion JSON** for rendered transparent frames when deformation is not represented by Lottie.

## Install on macOS

1. Download the repository ZIP: https://github.com/siriwarin22/motion-json-tester/archive/refs/heads/main.zip
2. Extract it.
3. Open the extracted folder and double-click `install-cep-macos.command`.
4. If macOS blocks it, right-click the file → Open.
5. Restart After Effects.
6. Open **Window → Extensions (Legacy) → Puppet Motion Exporter**.

The installer copies the CEP extension into:
`~/Library/Application Support/Adobe/CEP/extensions/PuppetMotionExporter`
and enables CEP PlayerDebugMode for common CEP runtime versions.

## Export modes

- **Auto / Standard Lottie JSON:** launches the installed Bodymovin panel. Select the composition, choose a destination, and click Render inside Bodymovin. Bodymovin is a separate dependency and must be installed in After Effects.
- **Puppet → Lottie JSON:** renders the composition with alpha and embeds each PNG frame as a timed Lottie image layer (`ty: 2`) with an embedded data URI. The result is a Lottie JSON document that Lottie players can load. Puppet deformation is preserved visually, but the frames are raster images, not editable vector paths or Puppet pins.
- **Puppet Motion JSON · Original:** uses the panel's internal PNG Alpha render pipeline and packages frames in the private `puppet-motion` format. This format is only for Motion JSON Tester; it is not a Lottie file.

The exporter does not yet implement a native Bodymovin replacement. Standard Lottie conversion is delegated to Bodymovin so its supported shape, text, transform, and keyframe features remain compatible with Lottie players.

## One-time output template

In After Effects create an Output Module template named exactly `Puppet PNG Alpha`:
- Format: PNG Sequence
- Channels: RGB + Alpha
- Depth: Millions of Colors+
- Color: Straight (Unmatted)

The panel checks that template before rendering.

## Use

1. Select/open the composition containing the Puppet animation.
2. Open the panel and refresh the active composition if needed.
3. Choose **Puppet → Lottie JSON** to produce a Lottie-compatible file, or **Puppet Motion JSON · Original** only when you specifically need the private Motion JSON Tester format.
4. Click **EXPORT PUPPET JSON**.
5. Choose the JSON destination and wait for rendering/packaging to finish.
6. Load the resulting JSON in Motion JSON Tester.

## Limitations

- This exports rendered transparent frames, not editable AE Puppet pins or a deformable mesh.
- PNGs are temporary internal render intermediates; users do not export or manage them manually.
- The JSON can be very large because each frame is Base64-encoded.
- Rendering is performed by After Effects and may take time. The CEP panel reports completion when the host script returns; a detailed per-frame progress bar is not implemented in this beta.
- CEP support and unsigned-extension loading depend on the After Effects version and installation policy.
