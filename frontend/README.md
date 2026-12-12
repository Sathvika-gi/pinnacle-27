<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/1ca4af97-afdd-4301-8d28-b35d6efdee08

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Intro Timeline Editor (Development Only)

The landing page intro animation ([src/components/IntroLoader.tsx](src/components/IntroLoader.tsx)) is driven by [src/pinnacle-timeline.json](src/pinnacle-timeline.json). You can tweak timings, effects, colors, post-processing, and keyframes visually using the built-in timeline editor:

1. Start the dev server (`npm run dev`, or `npm.cmd run dev` on Windows PowerShell if `npm.ps1` is restricted).
2. Open the editor in your browser:
   `http://localhost:3000/src/PINNACLE%E2%80%9927%20_%20International%20Level%20Technical%20Symposium.html`
   On load, the editor automatically reads the current settings from [src/pinnacle-timeline.json](src/pinnacle-timeline.json).
3. Click the **Editor** button in the top-right corner to open the panel:
   - **Playback controls:** Use **Play / Pause**, the scrubber slider, **loop**, and playback speed (`.25x`, `.5x`, `1x`).
   - **Values tab:** Adjust parameters across *Warp*, *Shards and spin*, *Fall and flip*, *Impact*, *Lightning and circuit*, *Dock and reveal*, *Look*, and *Mode and colors* (`lightning` or `circuit`). Click `◆` next to a numeric property to add or remove a keyframe at the current playhead.
   - **Timeline tab:** Drag segment bars to retime them, drag a bar's right edge to resize its duration, click/drag the ruler to scrub, drag keyframe diamonds (`◆`) to move them, or double-click a diamond to delete it.
   - **JSON tab:** Click **Generate** to preview the JSON, **Load** to apply pasted JSON, **Copy** to copy it, **Save .json** to download a copy, or **Write to JSON** to save your changes directly back to [src/pinnacle-timeline.json](src/pinnacle-timeline.json) via the dev server (`POST /api/timeline`).
4. To replay the updated intro on the main landing page (`http://localhost:3000/`), open DevTools Console and run:
   ```js
   sessionStorage.removeItem('pin27'); location.reload();
   ```

> **Note:** The editor HTML file is not included in `dist/` production builds, and `/api/timeline` is disabled when `NODE_ENV=production`.
