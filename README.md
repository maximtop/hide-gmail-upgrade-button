# Hide Upgrade Button for Gmail, Drive & More

A small browser extension (Manifest V3) that hides selected controls in Gmail, Google Drive, Google Docs, Google Sheets, Google Slides, Google Calendar and desktop YouTube. No analytics, network requests or data collection.

![Gmail header before and after](assets/screenshots/before-after.png)

## What it does

The popup draws four Google buttons, each with its own switch: **Upgrade**, **Ask Gemini**, **Suggest file moves** and **Ask YouTube**. A hidden button is drawn crossed out.
Select the arrow next to a switch to see what it hides, and where.
Turn **Hide buttons** at the top off to see every button again, and back on to hide the same ones as before.
It never requests site access, so it includes Ask YouTube only when access is already granted.

- **Upgrade** covers the headers of Gmail, Google Drive and the Docs, Sheets and Slides editors and home screens. It also hides the Docs subscription banner.
- **Ask Gemini** covers the button in those headers, the My Drive and folder chips, and three places in every section of Drive: the toolbar for selected files, the menus of files and folders, and the card that opens over a file or folder icon. It includes Catch me up in that toolbar and Catch up in file rows. It also hides the Gemini menu in the Google Docs and Sheets menu bars and Analyze with Gemini in the Sheets range context menu. Arrow keys skip the hidden menu items. Browser controls outside the page are unaffected.
- **Suggest file moves** covers both enabled and disabled chips in My Drive and folders.
- Hides **Upgrade** and **Ask Gemini** in the Google Calendar header after you grant access. Check **Calendar** next to **Upgrade** in the popup or turn on **Hide in Google Calendar** on the onboarding page. Turning it off also removes Calendar access.
- **Ask YouTube** covers that button next to search and **Ask** below videos on desktop YouTube after you grant access. Turn on its switch in the popup or on the onboarding page. Turning the switch off restores both controls and their original layout. The browser keeps YouTube permission so you can hide them again without another prompt. You can remove the permission in your browser’s extension settings.
- Applies your choices to already-open tabs without reloading. After updating from 0.7.0 or earlier in Chrome or Edge, reload the open tabs once. Packaged styles and mutation watchers keep matching controls hidden as supported pages update or as you navigate within a site.
- Opens a short onboarding page after installation to show what gets hidden, offer the optional permissions and explain how to pin the extension. In Safari, which grants no sites at install, the page asks for Gmail, Drive and Docs instead of explaining the pinning. Reopen it from **How it works** in the popup.

## How it stays safe

The extension uses accessible labels, roles, icons, page structure and Google’s own action ids to identify controls in Gmail, Drive, Docs, Sheets, Slides and Calendar. On YouTube it checks the layout, the expected icon and markup markers, including a class on the component around the Ask button below videos. It marks a layout cell for hiding only after confirming that the cell contains the expected Ask button and no other interactive controls.

In My Drive and folders, the extension also hides the layout cell around the hidden chips, but only when its structure shows nothing inside except those chips and empty decoration. If anything else appears there, the cell stays and a gap can remain before the filters.

The extension leaves controls alone when it cannot identify them confidently. If a Google interface change brings back a button, open **Report a problem** in the popup or file a [GitHub issue](https://github.com/maximtop/hide-gmail-upgrade-button/issues).

## Install

The store versions require Chrome or Edge 105 or later, or Firefox 128 or later.

Install the extension from the [Chrome Web Store](https://chromewebstore.google.com/detail/hide-upgrade-button-for-g/flakajdfnklpgiefoffmecgbfbckmpcb), [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/hide-upgrade-button-for-g/oifpjlhikjiifjlcihandpghdiechhik) or [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/hide-upgrade-gmail-drive-docs/).

There is no App Store listing for Safari yet. `pnpm release safari` builds the resources for Safari 16.4 or later. To distribute them, Apple's Safari Web Extension Packager has to turn them into an app: see [Safari packaging](DEVELOPMENT.md#safari-packaging-and-publication). To try the extension in Safari 18.4 or later on macOS, [load the build directly](DEVELOPMENT.md#loading-unpacked-builds).

For local development, install from source:

```bash
make install
make dev chrome
```

Then open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and pick `build/dev/chrome/`. See [DEVELOPMENT.md](DEVELOPMENT.md) for the other browsers and all other commands.

## Permissions

| Permission | Why |
| --- | --- |
| `storage` | Keep preferences, the state of the **NEW** badge and recovery flags locally |
| `scripting` | Apply the extension to supported tabs that are already open. Register its packaged scripts for Google Calendar while it has access, and for YouTube while it has access and hiding is enabled |
| `mail.google.com`, `drive.google.com`, `docs.google.com` | Required access for the extension's original supported sites |
| `calendar.google.com` (optional) | Hide Upgrade and Ask Gemini after you grant access on the onboarding page or in the popup |
| `www.youtube.com` (optional) | Hide Ask YouTube next to search and Ask below videos after you grant access on the onboarding page or in the popup |

The extension makes no network requests and collects no data. See the [privacy policy](PRIVACY.md).

## Remove

`chrome://extensions` (or `edge://extensions` in Edge, `about:addons` in Firefox) → find *Hide Upgrade Button for Gmail, Drive & More* → **Remove**. The browser deletes the extension’s local storage. Reload open supported tabs to bring back the hidden buttons.

## Support & contributing

- Bugs and ideas: [GitHub issues](https://github.com/maximtop/hide-gmail-upgrade-button/issues). If a button stopped being hidden, Google likely changed the markup — please attach the button's `outerHTML` if you can.
- PRs are welcome: read [AGENTS.md](AGENTS.md) for conventions and run `pnpm check` before submitting.

## License

[MIT](LICENSE). This project is not affiliated with, endorsed by, or sponsored by Google. Gmail, Google Drive, Google Docs, Google Sheets, Google Slides, Google Calendar, Gemini and YouTube are trademarks of Google LLC, referenced only to describe compatibility.

## Developer workflow

Use `make install`, `make build`, `make start`, `make check`, and
`make package`. Builds default to Chrome; packaging is local only. See
[development guide](DEVELOPMENT.md) for browser targets, output paths,
and the equivalent pnpm commands.
