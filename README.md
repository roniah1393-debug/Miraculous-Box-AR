# Miraculous Box AR

A browser-based 3D hand-tracking experience inspired by the Miraculous universe.

## Features

- Live camera background
- 3D Miraculous box
- Hand tracking with MediaPipe
- Open-palm gesture to open the box
- Fist gesture to close the box
- Pinch and drag to pick up and place jewels
- Responsive interface for mobile and desktop

## Run locally

1. Serve this folder from a local HTTPS development server or localhost.
2. Open the page in a modern browser.
3. Allow camera access.
4. Press **Enable Camera**.
5. Show one hand to the camera.

Camera access requires HTTPS or localhost. The first launch downloads the MediaPipe hand-tracking model and supporting files from their public CDNs.

## Controls

- Open your palm: open the box
- Make a fist: close the box
- Pinch your thumb and index finger over a jewel: pick it up
- Keep pinching and move your hand: move the jewel
- Release the pinch inside the open box: place the jewel
- Reset Box: return all jewels to their starting positions

## Technology

- Three.js
- MediaPipe Tasks Vision
- WebRTC camera access

## Notes

This is an early prototype. The jewels are original geometric placeholders, not official character models. Hand tracking works best with good lighting and a clear view of one hand.
