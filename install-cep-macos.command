#!/bin/bash
set -e
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SOURCE="$SCRIPT_DIR/cep/PuppetMotionExporter"
DEST="$HOME/Library/Application Support/Adobe/CEP/extensions/PuppetMotionExporter"
if [ ! -f "$SOURCE/CSXS/manifest.xml" ]; then
  echo "Cannot find cep/PuppetMotionExporter. Extract the complete GitHub ZIP first."
  read -p "Press Return to close..."
  exit 1
fi
mkdir -p "$HOME/Library/Application Support/Adobe/CEP/extensions"
rm -rf "$DEST"
cp -R "$SOURCE" "$DEST"
for VERSION in 9 10 11 12; do
  defaults write "com.adobe.CSXS.$VERSION" PlayerDebugMode 1 2>/dev/null || true
done
echo ""
echo "Puppet Motion Exporter installed."
echo "Restart After Effects, then open Window > Extensions (Legacy) > Puppet Motion Exporter."
echo "If it does not appear, check your After Effects version supports CEP extensions."
read -p "Press Return to close..."
