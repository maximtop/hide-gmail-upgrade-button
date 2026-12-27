# Firefox Add-ons reviewer notes

The extension hides Upgrade and Ask Gemini in Gmail, Drive, Docs, Sheets and
Slides headers. In every Drive section it hides Ask Gemini and Catch me up in the
toolbar for selected files, Catch up in file rows, and Ask Gemini in the menus of
files and folders and in the card that opens over a file or folder icon. My Drive
and folders also support hiding Ask Gemini and Suggest file moves prompts.
It hides the Docs subscription banner, the Gemini menu in Docs and Sheets and the Sheets range
command Analyze with Gemini. Separate optional permissions
let it hide Upgrade and Ask Gemini in the Google Calendar header, and hide
Ask YouTube next to search and Ask below videos on desktop YouTube.

On docs.google.com a `keydown` listener makes arrow keys skip hidden menu items.
When an arrow key stops on a hidden item, the script sends the same key to that
menu once more. On drive.google.com a `keydown` listener moves the focus past
hidden items in the menus of files and folders. Both listeners ignore all other
keys and store nothing.

No extension account, payment, analytics, telemetry, remote code or network
requests. Preferences, the state of the NEW badge and access recovery flags remain local.

## Reproduce this release

The attached source ZIP is the committed repository state from the same GitHub
Release as the submitted Firefox ZIP, lockfile included. Use Ubuntu 24.04 or
macOS, Node.js 24.x and pnpm 11.18.0:

```sh
npm install --global pnpm@11.18.0
pnpm install --frozen-lockfile
pnpm release firefox
```

Compare the extracted `build/release/firefox.zip` with the submitted package;
ZIP timestamps may differ. TypeScript is bundled with Rspack; output is not
minified. No Git checkout is needed.

## Permissions and test steps

`storage` keeps preferences, the state of the NEW badge and recovery flags local.
`scripting` applies packaged scripts to matching tabs that are already open at
install, after an update, when access is granted and when Ask YouTube hiding is
turned back on. It also registers packaged scripts for
Calendar while the extension has access and for YouTube while it has access and
hiding is enabled. The required hosts are mail.google.com, drive.google.com and
docs.google.com (Docs, Sheets and Slides). Calendar and desktop YouTube each
have an optional grant requested by a user action in the popup or on the
onboarding page. The onboarding page
opens in a new tab once after installation, loads nothing remote and can be
reopened through **How it works**. `tabs.create` and
`action.getUserSettings` (used to show whether the toolbar icon is pinned)
require no permission.

1. In Firefox Desktop, open Gmail, Drive, Docs, Sheets and Slides, sign in and
   install the extension. The onboarding page opens. The buttons disappear in
   the open tabs without reloading.
2. Where Google shows Upgrade or Ask Gemini in the header, confirm they hide.
   Where Google shows a subscription banner in Docs, confirm it hides too. Check
   Ask Gemini and Suggest file moves in My Drive and a folder. In any Drive
   section, look for Catch up on file rows. Select a file and check Ask Gemini
   and Catch me up. Right-click a file, then a folder, and confirm that each
   menu has no Ask Gemini and no double separator, and that the Up and Down
   arrow keys move through all the enabled items left. The menu of a folder can
   have its own **Suggest file moves** item, which the extension keeps. Point at
   the icon of a file, then of a folder, and confirm that the card has no Ask
   Gemini. Select a file in Recent, Shared with me, Starred and search results
   and check that Ask Gemini and Catch me up are hidden there too. Check the
   Gemini menu in Docs and Sheets and Analyze with Gemini when right-clicking a
   selected range in Sheets. Open **Tools** in Docs or Sheets and press the
   Right arrow key. It skips the hidden Gemini menu and opens **Extensions**.
3. Open the popup and press the arrow next to **Ask Gemini**. The list of what
   is hidden opens and the switch stays as it was. Turn the switch off to
   restore these actions. Turn it on again and verify adjacent controls remain
   usable with no empty spaces. One exception: in My Drive and folders a gap can
   stay before the filters if Google puts anything else next to the hidden
   buttons. Where Google shows Suggest file moves in My Drive or a folder, turn
   the separate **Suggest file moves** switch off and on. Confirm that only this
   button above the files returns and hides again. Turn **Hide buttons** off to
   restore every button and on to hide the same ones again. It never requests
   access. Reload or navigate within a supported site and verify the setting
   persists.
4. In Calendar, where Google shows Upgrade or Ask Gemini in the header, confirm
   the extension leaves them visible before access is granted. Check
   **Calendar** next to Upgrade in the popup or turn on **Hide in Google
   Calendar** on the onboarding page, and accept the browser prompt for
   Calendar. Confirm every button that was visible hides in the existing tab.
   Turn either control off and confirm the same buttons return and the
   permission is removed.
5. With YouTube hiding off and a signed-in account, open desktop
   `www.youtube.com` and a video watch page. Establish that **Ask YouTube**
   is visible next to search and **Ask** is visible below a video before
   testing removal. Availability varies by account and rollout. Try another
   eligible video or account if either control is missing. Record any control
   that never appeared as unverified.
6. Turn on the **Ask YouTube** switch in the popup or **Hide Ask YouTube** on the
   onboarding page. Accept the browser prompt for YouTube.
   Confirm both controls disappear in their open tabs without reloading.
   Turn the switch off and confirm both controls and their original layout
   return. Turn it on again to confirm hiding resumes without a permission prompt.
   Remove YouTube access through Firefox's extension permissions to confirm
   the controls return. Calendar access is independent.

Source: https://github.com/maximtop/hide-gmail-upgrade-button (MIT).
Support: me@maximtop.dev
