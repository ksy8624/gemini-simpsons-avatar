# Gemini 3D Otter Avatar

A lightweight Chrome/Edge extension that places an animated **3D Otter Pilot** avatar overlay on top of logged-in **Gemini Web (`gemini.google.com`)**.

## Features

- **3D Otter Pilot (7 animated states):** `idle`, `thinking`, `talking`, `happy`, `surprised`, `wink`, and `sleepy` (auto-triggers after 45s idle)
- **Monotonic Progress Bar:** Advances smoothly left-to-right (`0% → 28% → 95% → 100%`) while Gemini thinks and streams replies (no speech bubbles)
- **Auto Language (i18n):** Automatically follows Chrome/Windows default language (`ko` / `en`)
- **Draggable & Temporary Hide:** Drag anywhere on screen; clicking `×` hides it only for the current tab (reappears on reload or via the bottom-right button)

## Install (Chrome / Edge)

1. Open `chrome://extensions` (or `edge://extensions`)
2. Enable **Developer mode**
3. Click **Load unpacked** and select this folder
4. Open or refresh `https://gemini.google.com`
