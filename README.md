# YouTube Timestamp Keybind

A Chrome extension (Manifest V3) that lets you bind keyboard shortcuts to specific timestamps in YouTube videos, so you can jump straight to a moment (e.g. an intro's end, a chorus, a specific scene) with a single keypress.

## Features

- **Custom keybinds** — capture any key combination (with Ctrl/Alt/Shift/Meta modifiers) and map it to a timestamp in seconds.
- **Per-video keybinds** — keybinds are scoped to the video they were created on (by video ID), so the same key can point to a different timestamp on each video.
- **Optional labels** — name each keybind (e.g. "Intro end") for easier reference.
- **Enable/disable toggle** — turn individual keybinds on or off without deleting them.
- **On-page toast** — jumping to a timestamp shows a brief confirmation toast over the video.
- **Synced storage** — keybinds are saved via `chrome.storage.sync`, so they follow you across signed-in Chrome instances.
- **Safe input handling** — keybinds are ignored while typing in text fields or editable elements, so they won't interfere with normal typing (e.g. in the YouTube comment box or search bar).

## How it works

- **`manifest.json`** — Manifest V3 config. Injects `content.js` into `https://www.youtube.com/*` pages and defines the extension's popup UI.
- **`content.js`** — Runs on every YouTube page. Listens for keydown events in the capture phase, matches them against saved keybinds, and seeks the page's `<video>` element to the bound timestamp. Reloads bindings automatically whenever they change in storage.
- **`popup.html` / `popup.js`** — The extension's popup UI (opened from the toolbar icon) for adding, viewing, toggling, and removing keybinds. Includes a key-capture input that listens for a keypress and stores its canonical form (e.g. `Ctrl+Shift+K`).

## Installation (unpacked / development)

1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this project's folder.
4. Navigate to any YouTube video, click the extension icon, and add a keybind.

## Usage

1. Click the extension icon while on a YouTube page.
2. Click the key-capture field and press the key combination you want to use.
3. Enter a timestamp in seconds (and optionally a label).
4. Click **Add Keybind**.
5. On the video page, press the bound key to jump to that timestamp.

## Permissions

- `storage` — persist keybinds.
- `activeTab`, `scripting` — required for content script injection.
- `host_permissions` on `https://www.youtube.com/*` — restrict the extension to YouTube only.
