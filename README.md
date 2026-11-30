# Hide Upgrade Button for Gmail, Drive & Docs

A tiny browser extension (Manifest V3) that hides the **Upgrade** and **Ask Gemini** buttons in the headers of Gmail, Google Drive, and Google Docs, the **Ask Gemini** and **Suggest file moves** chips in the My Drive toolbar and the **Ask Gemini** action that appears there when files are selected, plus the **Upgrade** button in Google Calendar. No analytics, no network requests, no data collection — it does one thing.

![Gmail header before and after](assets/screenshots/before-after.png)

## What it does

- Hides the **Upgrade** upsell button, the **Ask Gemini** button and the **Suggest file moves** chip in My Drive — each behind its own checkbox under **Buttons to hide** in the popup, all on by default.
- Works across **Gmail, Google Drive and Google Docs** (Docs/Sheets/Slides editors and their home screens), with optional access to **Google Calendar**.
- Hides **before the first paint**: a stylesheet applied at `document_start` plus a mutation watcher keep the buttons from ever flashing, and keep them hidden through Google's dynamic re-renders and SPA navigation.
- Neighboring header icons **shift to fill the space** — no empty gap is left behind.
- Applies to **already open tabs** right after install, no reload needed.
- Toggling a setting applies **live** to every open tab.
- After installation, a short **onboarding page** shows what was hidden, lets you enable Google Calendar in one click and shows how to pin the extension. Reopen it any time from **How it works** in the popup.

## How it stays safe

The extension finds buttons without CSS class names. It uses accessible labels, roles, header scope and structural signals that work across languages.

In My Drive, the extension also hides the layout cell around the hidden chips, but only when its structure shows nothing inside except those chips and empty decoration. If anything else appears there, the cell stays and a gap can remain before the filters.

When a match is ambiguous, it **does nothing** rather than hide the wrong thing. If Google changes the markup beyond recognition, the worst case is that the buttons come back — nothing breaks. When that happens, hiding will be restored by an extension update; the popup links to the [issue tracker](https://github.com/maximtop/hide-gmail-upgrade-button/issues) so reappearing buttons get noticed quickly.

## Install

Install the extension from the [Chrome Web Store](https://chromewebstore.google.com/detail/hide-upgrade-button-for-g/flakajdfnklpgiefoffmecgbfbckmpcb), [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/hide-upgrade-button-for-g/oifpjlhikjiifjlcihandpghdiechhik) or [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/hide-upgrade-gmail-drive-docs/).

Safari 16.4+ WebExtension resources can be built with `pnpm release safari`.
The resulting `build/release/safari.zip` needs Apple's Safari Web Extension
Packager before installation; a Safari App Store listing is not available yet.
See [Safari packaging](DEVELOPMENT.md#safari-packaging-and-publication).

For local development, install from source:

```bash
make install
make dev chrome
```

Then open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and pick `build/dev/chrome/`. See [DEVELOPMENT.md](DEVELOPMENT.md) for Firefox/Edge and all other commands.

## Permissions

| Permission | Why |
| --- | --- |
| `storage` | Persist your button choices locally |
| `scripting` | Apply the extension to supported tabs that were already open when access was granted |
| `mail.google.com`, `drive.google.com`, `docs.google.com` | Required access for the extension's original supported sites |
| `calendar.google.com` (optional) | Works automatically after you enable Calendar once on the onboarding page or in the popup |

Nothing else. The extension makes no network requests and collects no data of any kind — see the [privacy policy](PRIVACY.md).

## Remove

`chrome://extensions` (or `edge://extensions` in Edge, `about:addons` in Firefox) → find *Hide Upgrade Button for Gmail, Drive & Docs* → **Remove**. The extension stores only its three checkbox values, which are deleted together with it. Reload open supported tabs to bring the hidden buttons back instantly (they also reappear on the next natural page re-render).

## Support & contributing

- Bugs and ideas: [GitHub issues](https://github.com/maximtop/hide-gmail-upgrade-button/issues). If a button stopped being hidden, Google likely changed the markup — please attach the button's `outerHTML` if you can.
- PRs are welcome: read [AGENTS.md](AGENTS.md) for conventions and run `pnpm check` before submitting.

## License

[MIT](LICENSE). This project is not affiliated with, endorsed by, or sponsored by Google. Gmail, Google Drive, Google Docs, Google Calendar and Gemini are trademarks of Google LLC, referenced only to describe compatibility.

## Developer workflow

Use `make install`, `make build`, `make start`, `make check`, and
`make package`. Builds default to Chrome; packaging is local only. See
[development guide](DEVELOPMENT.md) for browser targets, output paths,
and the equivalent pnpm commands.
