# 🦦 Otter Skin for AI (Gemini / ChatGPT / Claude)

A lightweight Chrome/Edge extension that places an animated **3D avatar** — each site's own animal or a 3D otter — overlay on top of logged-in **Gemini**, **ChatGPT**, and **Claude** web apps — **no API keys, no extra login, no setup hassle.**

<p align="center">
  <img src="assets/otter/idle.jpg" width="220" alt="3D Otter Pilot Idle" />
  <img src="assets/otter/happy.jpg" width="220" alt="3D Otter Pilot Happy" />
  <img src="assets/otter/thinking.jpg" width="220" alt="3D Otter Pilot Thinking" />
</p>

## Expressions & Live Animations

| Idle | Thinking | Talking | Happy | Surprised | Wink | Sleepy |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| <img src="assets/otter/idle.jpg" width="100" alt="Idle" /> | <img src="assets/otter/thinking.jpg" width="100" alt="Thinking" /> | <img src="assets/otter/talking.jpg" width="100" alt="Talking" /> | <img src="assets/otter/happy.jpg" width="100" alt="Happy" /> | <img src="assets/otter/surprised.jpg" width="100" alt="Surprised" /> | <img src="assets/otter/wink.jpg" width="100" alt="Wink" /> | <img src="assets/otter/sleepy.jpg" width="100" alt="Sleepy" /> |
| Breathing float | Head-tilt sway | Rhythm bounce | Double hop | Spring pop | Playful salute | Cozy sway (45s idle) |

### AI Engineer outfit

| Idle | Thinking | Talking | Happy | Surprised | Wink | Sleepy |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| <img src="assets/otter/engineer/idle.jpg" width="100" alt="Idle" /> | <img src="assets/otter/engineer/thinking.jpg" width="100" alt="Thinking" /> | <img src="assets/otter/engineer/talking.jpg" width="100" alt="Talking" /> | <img src="assets/otter/engineer/happy.jpg" width="100" alt="Happy" /> | <img src="assets/otter/engineer/surprised.jpg" width="100" alt="Surprised" /> | <img src="assets/otter/engineer/wink.jpg" width="100" alt="Wink" /> | <img src="assets/otter/engineer/sleepy.jpg" width="100" alt="Sleepy" /> |

### Site animals (default)

Each site gets its own real-animal mascot: **Claude = orange tabby kitten**, **ChatGPT = golden retriever puppy**, **Gemini = baby owl**.

| Idle | Thinking | Talking | Happy | Surprised | Wink | Sleepy |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| <img src="assets/animals/cat/idle.jpg" width="100" alt="Idle" /> | <img src="assets/animals/cat/thinking.jpg" width="100" alt="Thinking" /> | <img src="assets/animals/cat/talking.jpg" width="100" alt="Talking" /> | <img src="assets/animals/cat/happy.jpg" width="100" alt="Happy" /> | <img src="assets/animals/cat/surprised.jpg" width="100" alt="Surprised" /> | <img src="assets/animals/cat/wink.jpg" width="100" alt="Wink" /> | <img src="assets/animals/cat/sleepy.jpg" width="100" alt="Sleepy" /> |
| <img src="assets/animals/dog/idle.jpg" width="100" alt="Idle" /> | <img src="assets/animals/dog/thinking.jpg" width="100" alt="Thinking" /> | <img src="assets/animals/dog/talking.jpg" width="100" alt="Talking" /> | <img src="assets/animals/dog/happy.jpg" width="100" alt="Happy" /> | <img src="assets/animals/dog/surprised.jpg" width="100" alt="Surprised" /> | <img src="assets/animals/dog/wink.jpg" width="100" alt="Wink" /> | <img src="assets/animals/dog/sleepy.jpg" width="100" alt="Sleepy" /> |
| <img src="assets/animals/owl/idle.jpg" width="100" alt="Idle" /> | <img src="assets/animals/owl/thinking.jpg" width="100" alt="Thinking" /> | <img src="assets/animals/owl/talking.jpg" width="100" alt="Talking" /> | <img src="assets/animals/owl/happy.jpg" width="100" alt="Happy" /> | <img src="assets/animals/owl/surprised.jpg" width="100" alt="Surprised" /> | <img src="assets/animals/owl/wink.jpg" width="100" alt="Wink" /> | <img src="assets/animals/owl/sleepy.jpg" width="100" alt="Sleepy" /> |

## Supported Sites

- **Gemini:** `https://gemini.google.com`
- **ChatGPT:** `https://chatgpt.com`, `https://chat.openai.com`
- **Claude:** `https://claude.ai`

## Features

- **Site-Colored Backdrop:** The avatar is a transparent cutout on a pastel circle that matches the site (Claude orange, Gemini blue, ChatGPT mint)
- **3 Characters:** The **site animal** (default: cat on Claude, puppy on ChatGPT, owl on Gemini), the **Otter Pilot** or the **Otter AI Engineer**. Switch with the 👕 button on the avatar or from the extension popup (your choice is remembered)
- **7 Animated States:** Automatically reacts to prompt submission, thinking, streaming responses, completion, and idle time (double-click for a playful wink!)
- **Monotonic Progress Bar:** Advances smoothly left-to-right (`0% → 28% → 95% → 100%`) while the AI thinks and streams replies — zero speech bubbles
- **Auto Language (i18n):** Automatically follows Chrome/Windows default language (`ko` / `en`)
- **Draggable & Temporary Hide:** Drag anywhere on screen; clicking `×` hides it only for the current tab (reappears on reload or via the bottom-right button)
- **Test Popup:** Pick a character, preview all 7 expressions and resize the avatar (`60%–160%`) anytime from the extension icon

## Install (Chrome / Edge)

1. Download or clone this repository:
   ```bash
   git clone https://github.com/ksy8624/otter-skin-for-ai.git
   ```
2. Open `chrome://extensions` (or `edge://extensions`)
3. Enable **Developer mode**
4. Click **Load unpacked** and select the downloaded folder
5. Open or refresh **Gemini**, **ChatGPT**, or **Claude**

## License

Released under the [MIT License](LICENSE).
