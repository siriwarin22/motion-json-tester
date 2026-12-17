# Motion JSON Tester

A lightweight, browser-based tester for Lottie / Bodymovin JSON animations.

## Use it online

Once GitHub Pages finishes deploying, visit:

https://siriwarin22.github.io/motion-json-tester/

## Features

- Upload a `.json` animation or paste JSON directly
- Live Lottie preview
- Play, pause, stop and restart controls
- Timeline scrubbing
- Playback speed controls (0.25x–3x)
- Loop and autoplay toggles
- Preview background color and checkerboard
- Animation metadata: FPS, duration, dimensions and frame count
- JSON formatting and validation messages

## Run locally

Open `index.html` in a modern browser. An internet connection is required to load the Lottie player from cdnjs.

## Supported format

Lottie / Bodymovin JSON. Animations that reference external image assets may require those assets to be available at their expected paths.

## Deploy

This repository includes a GitHub Actions workflow that publishes the root of the `main` branch to GitHub Pages whenever changes are pushed.
