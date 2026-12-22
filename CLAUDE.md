# CLAUDE.md

This file provides context and guidelines for Claude Code when continuing work on **Otter Skin for AI**.

## Project Overview

- **Repository:** `https://github.com/ksy8624/otter-skin-for-ai` (Public, MIT License)
- **Current Version:** `2.4.0` (Manifest V3 Chrome/Edge extension)
- **Goal:** Floating animated **3D Otter Pilot** avatar overlay for logged-in **Gemini**, **ChatGPT**, and **Claude** web apps — zero API keys, zero extra login required.

## Repository Structure

```text
.
├── manifest.json          # MV3 manifest (Gemini, ChatGPT, Claude host permissions + web_accessible_resources)
├── content.js             # Site-aware DOM observer, monotonic progress bar, drag/hide, i18n, 7 otter states
├── styles.css             # Floating stage, circular 3D otter badge, keyframe motion animations, progress bar
├── popup.html / popup.js  # Extension popup: expression preview buttons, size slider (60–160%), show/hide toggle
├── assets/otter/          # Pilot outfit: 7 3D otter portraits (idle, happy, thinking, talking, surprised, wink, sleepy)
├── assets/otter/engineer/ # AI Engineer outfit: same 7 file names (made in Google Flow / Nano Banana 3, 1024x1024 JPG)
├── assets/animals/{cat,dog,owl}/ # Site animals: same 7 file names (Flow, otter idle used as style reference)
├── README.md              # English docs with expression showcase gallery
└── LICENSE                # MIT License (Copyright (c) 2026 ksy8624)
```

## Key Decisions & Constraints (Do Not Regress)

1. **Chrome/Edge Extension (not Electron):** Earlier Electron prototype hit Google's embedded browser login block (`"browser or app may not be secure"`). Do NOT try to bypass/spoof Google OAuth; keep using the official browser extension on the user's logged-in tabs.
2. **3D Otter Pilot Only:** The earlier Simpsons 2D canvas avatar was intentionally removed.
3. **No Speech Bubbles / No Text Popups:** Only show the horizontal progress bar during response generation.
4. **Monotonic Horizontal Progress Bar:** Must ONLY move left-to-right (`0% → 28%` thinking → `30% → 95%` streamed char growth → `100%` green done, then hide). Never use back-and-forth indeterminate animation.
5. **No Voice / TTS (Removed for now):** Browser Web Speech API TTS was tested and intentionally removed in `v2.0.1` per user request. Only re-add if explicitly asked.
6. **Auto Language (i18n):** UI strings follow Chrome/Windows default language (`chrome.i18n.getUILanguage()` / `navigator.language`, `ko` / `en`).
7. **Temporary Hide (`×`):** Clicking `×` hides the avatar only for the current page session (must NOT persist `visible: false` to `chrome.storage.local`). Show the bottom-right reopen button while hidden, and reappear automatically on page reload.
8. **Auto-sleepy:** Switch to `sleepy` after 45 seconds of inactivity; double-click triggers `wink`.
9. **History Is Baseline:** Reply text already on the page (page load, chat switch via URL change) must NOT trigger `talking` or the progress bar. Growth only counts while generating, within 120s of a submit, or while already `thinking`/`talking`.
10. **Characters (Skins):** Stored as `skin` in `chrome.storage.local`: `animal` (default; resolves per site: Claude `cat`, ChatGPT `dog`, Gemini `owl`), `pilot`, `engineer`. Unknown values fall back to `animal`. The 👕 button cycles animal → pilot → engineer. Switching applies instantly on open tabs. Change it from the popup picker or the 👕 button next to × on the overlay toolbar.
11. **Transparent Cutouts + Site Tint:** The overlay shows `<name>.webp` cutouts (made from the `.jpg` originals by `python tools/cutout.py assets/otter assets/otter/engineer assets/animals/owl` and `python tools/cutout.py --floor assets/animals/cat assets/animals/dog` — the cat/dog stand on a gradient floor with a shadow; re-run after replacing any `.jpg`). The circle behind the otter is tinted per site via `#gskin-root[data-site]`: Claude pastel orange `#ffd6ba`, Gemini pastel blue `#c8deff`, ChatGPT pastel mint `#c4eedc`. The popup thumbnails still use the `.jpg` files.

## Verification Commands

```powershell
node --check content.js
node --check popup.js
node -e "JSON.parse(require('fs').readFileSync('manifest.json','utf8')); console.log('manifest ok')"
```

## Suggested Next Steps

- Verify & fine-tune DOM selectors on live **ChatGPT** (`chatgpt.com`) and **Claude** (`claude.ai`) streaming replies.
- More outfits (e.g. *Astronaut* / *Detective*): add a folder with the same 7 file names, register it in `SKIN_DIRS` (content.js), `web_accessible_resources` (manifest.json) and a `.skin-btn` (popup.html/js).
- Add a real screen-recorded **GIF demo** to `README.md`.
- Note: Use `gh` CLI for GitHub updates; `origin` is already set to `https://github.com/ksy8624/otter-skin-for-ai.git`.
