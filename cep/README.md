# Puppet Motion Exporter — CEP Panel (Beta)

A Bodymovin-style After Effects panel. It exports the selected composition's rendered Puppet result into one `puppet-motion` JSON file with embedded Base64 PNG frames and transparency.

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
3. Click **EXPORT PUPPET JSON**.
4. Choose the JSON destination and wait for rendering/packaging to finish.
5. Load the resulting JSON in Motion JSON Tester.

## Limitations

- This exports rendered transparent frames, not editable AE Puppet pins or a deformable mesh.
- PNGs are temporary internal render intermediates; users do not export or manage them manually.
- The JSON can be very large because each frame is Base64-encoded.
- Rendering is performed by After Effects and may take time. The CEP panel reports completion when the host script returns; a detailed per-frame progress bar is not implemented in this beta.
- CEP support and unsigned-extension loading depend on the After Effects version and installation policy.
