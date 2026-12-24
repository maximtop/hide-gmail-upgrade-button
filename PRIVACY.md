# Privacy Policy

**Hide Upgrade Button for Gmail, Drive & More**

Effective date: December 24, 2026

## Summary

Hide Upgrade Button for Gmail, Drive & More makes no network requests.
It does not collect, transmit, sell or share data. Preferences and the internal
state described below stay on your device.

## What the extension processes

- **Button choices.** Your on/off choices for Upgrade, Ask Gemini, Suggest
  file moves and Ask YouTube are stored in `chrome.storage.local` in your
  browser profile. The popup keeps a local copy to display them promptly.
  When you turn **Hide buttons** off, it also remembers which buttons were
  hidden so that the same switch can hide them again.
- **NEW badge.** After the update that added YouTube hiding, the toolbar icon
  shows a NEW badge until you open the popup. The extension stores whether
  the badge is still due. Versions 0.6 and 0.7 could store the time of the
  first opening instead. The update removes that time.
- **Access and settings recovery.** The extension stores local markers for
  optional-site access failures and pending restoration, plus the unsuccessful
  on/off choice if saving a YouTube preference fails. The markers help restore
  the controls or retry the operation.
- **Page markup in memory.** The extension checks controls in the headers of
  Gmail, Google Drive, Docs, Sheets, Slides and, with permission, Google Calendar.
  In every Drive section it matches Ask Gemini and Catch me up in the toolbar
  for selected files, Catch up in file rows, and Ask Gemini in the menus of
  files and folders and in the card that opens over a file or folder icon. In My
  Drive and folders it matches the prompt chips. It also matches the Docs
  subscription banner, the Gemini menu in Docs and Sheets and the Analyze with
  Gemini command in the Sheets range menu.
  With optional YouTube access and hiding enabled, it inspects markup around
  search and the actions below videos to find the two Ask controls.
  It never stores page HTML, viewed URLs, search
  queries, video titles or account details.
- **Arrow keys in menus.** On docs.google.com and drive.google.com, the
  extension listens for arrow keys so that menus skip hidden items. It ignores
  all other keys and never records or stores key presses.

The extension uses device-local storage. It leaves email, file, document and
calendar contents alone.

## What is not collected

- No accounts, sign-in or identifiers of any kind
- No analytics, telemetry or crash reporting
- No browsing history, email contents, document contents or form input
- No advertising, and no sharing or sale of data to third parties
- No remote code: every script the extension runs ships inside the package
  (Manifest V3), nothing is loaded from the network

## Permissions and why they are needed

| Permission | Why it is required |
| --- | --- |
| `storage` | Keep preferences, the state of the NEW badge and recovery flags on your device |
| `scripting` | Apply the extension to supported tabs that are already open. Register its packaged scripts for Google Calendar while it has access, and for YouTube while it has access and hiding is enabled |
| `mail.google.com`, `drive.google.com`, `docs.google.com` | Required access for the extension's original supported sites |
| `calendar.google.com` (optional) | Hide Upgrade and Ask Gemini when you grant access on the onboarding page or in the popup. Turning off Calendar support removes this permission. |
| `www.youtube.com` (optional) | Hide Ask YouTube next to search and Ask below videos when you grant access on the onboarding page or in the popup. Turning the Ask YouTube switch off restores both controls and keeps the permission. Revoke access in your browser’s extension settings. |

## Removing your data

Uninstall the extension (`chrome://extensions` → Remove, or `about:addons` in
Firefox). The browser deletes the extension's local storage. Reload
supported pages to restore any hidden buttons.

## Changes to this policy

Any change will be published in this file in the project repository, with the
effective date above updated accordingly.

## Contact

Questions or concerns: open an issue at
<https://github.com/maximtop/hide-gmail-upgrade-button/issues> or email
<me@maximtop.dev>.

## Affiliation

This project is independent. It is not affiliated with, endorsed by, or
sponsored by Google. Gmail, Google Drive, Google Docs, Google Sheets, Google Slides, Google Calendar, Gemini and YouTube
are trademarks of Google LLC, referenced only to describe compatibility.
