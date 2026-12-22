# AI 3D Otter Avatar (Gemini / ChatGPT / Claude)

A lightweight Chrome/Edge extension that places an animated **3D Otter Pilot** avatar overlay on top of logged-in **Gemini**, **ChatGPT**, and **Claude** web apps.

## Supported Sites

- **Gemini:** `https://gemini.google.com`
- **ChatGPT:** `https://chatgpt.com`, `https://chat.openai.com`
- **Claude:** `https://claude.ai`

## Features

- **3D Otter Pilot (7 animated states):** `idle`, `thinking`, `talking`, `happy`, `surprised`, `wink`, and `sleepy` (auto-triggers after 45s idle)
- **Monotonic Progress Bar:** Advances smoothly left-to-right (`0% → 28% → 95% → 100%`) while the AI thinks and streams replies (no speech bubbles)
- **Auto Language (i18n):** Automatically follows Chrome/Windows default language (`ko` / `en`)
- **Draggable & Temporary Hide:** Drag anywhere on screen; clicking `×` hides it only for the current tab (reappears on reload or via the bottom-right button)

## Install (Chrome / Edge)

1. Open `chrome://extensions` (or `edge://extensions`)
2. Enable **Developer mode**
3. Click **Load unpacked** and select this folder
4. Open or refresh Gemini, ChatGPT, or Claude
