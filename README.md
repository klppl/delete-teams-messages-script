# Delete Teams Messages Script

[![License: Lagom](https://img.shields.io/badge/license-lagom-9E2B25)](https://klppl.github.io/lagom-license/)

A browser console script that bulk-deletes your own messages in a Microsoft Teams web conversation, while protecting the N most recent messages from deletion.

Based on [dsci4-hacks](https://github.com/dsci4-hacks), originally by [kiki67100](https://gist.github.com/kiki67100).

## What it does

- Scans the currently open Teams conversation for messages with a `data-mid` attribute.
- Sorts them newest-first and skips the configured number of most recent messages.
- For each remaining message that you sent (`ChatMyMessage`), it opens the context menu and clicks **Delete**.
- Scrolls up to load older history and repeats until no deletable messages remain.
- Highlights message borders during processing:
  - **Blue** – currently being processed
  - **Green** – successfully deleted
  - **Red (solid)** – failed, will retry
  - **Red (dashed)** – failed after max retries, skipped

Other people's messages are left untouched.

## How to run

1. Open Microsoft Teams in a Chromium-based browser at <https://teams.microsoft.com>.
2. Open the conversation (1:1 chat or group chat) you want to clean up. Scroll once so messages are loaded.
3. Open DevTools: `F12` (or `Ctrl+Shift+I` / `Cmd+Option+I`) and switch to the **Console** tab.
4. If prompted, type `allow pasting` and press Enter (Chrome blocks console paste by default).
5. Open `delete-teams-messages.js`, copy the entire contents, paste into the Console, and press Enter.
6. Leave the tab focused and visible. The script will scroll up, load older messages, and delete them one by one.

To stop the script, refresh the page (`F5`).

## Configuration

Edit the constants at the top of the script before pasting:

| Constant | Default | Purpose |
| --- | --- | --- |
| `SKIP_RECENT_COUNT` | `10` | Number of most recent messages to keep. The script will never delete these. |
| `INITIAL_SCROLL_COUNT` | `5` | How many times to scroll up at start to pre-load history before deletion begins. |
| `DELETE_INTERVAL_MS` | `2000` | Delay between deletions in ms. Lower = faster but more likely to fail or get rate-limited. |
| `MAX_RETRIES` | `3` | How many times to retry a message that fails to delete. |

## Notes & caveats

- **Web client only.** The desktop Teams app does not give you a DevTools console where you can paste this.
- **Selectors are fragile.** Microsoft changes Teams' DOM and CSS class names regularly. If nothing happens, the scroll-container selector (`div.fui-Primitive.f1yrx710.f1l02sjl`) or the `data-tid="message-undo-delete-btn"` attribute may have changed and the script needs updating.
- **Deletion is permanent.** There is no undo once the script confirms a delete. Test on a low-stakes chat first.
- **Keep the tab visible.** Background tabs throttle timers, which breaks the deletion loop.
- **Use at your own risk.** Automating Teams may violate your organization's acceptable-use policy.
