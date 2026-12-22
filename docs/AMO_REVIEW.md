# Firefox Add-ons reviewer notes

The extension hides Upgrade and Ask Gemini in Gmail, Drive, Docs, Sheets and
Slides headers. On Drive Home, in My Drive and in folders, it hides Ask Gemini
and Catch me up for selected files and Catch up in file rows. My Drive and
folders also support hiding Ask Gemini and Suggest file moves prompts. It hides the
Docs subscription banner, the Gemini menu in Docs and Sheets and the Sheets range
command Analyze with Gemini. Separate optional permissions
enable Upgrade hiding in Google Calendar and hide Ask YouTube next to search and
Ask below videos on desktop YouTube.

On docs.google.com a `keydown` listener makes arrow keys skip hidden menu items.
When an arrow key stops on a hidden item, the script sends the same key to that
menu once more. It ignores all other keys and stores nothing.

No extension account, payment, analytics, telemetry, remote code or network
requests. Preferences, announcement state and access recovery flags remain local.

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

`storage` keeps preferences, announcement state and recovery flags local.
`scripting` applies packaged scripts to matching tabs already open at install
or when optional access is granted. The required hosts are mail.google.com,
drive.google.com and docs.google.com (Docs, Sheets and Slides). Calendar and desktop
YouTube each have an optional grant requested by a user action in the popup
or on the onboarding page. The onboarding page
opens in a new tab once after installation, loads nothing remote and can be
reopened through **How it works**. `tabs.create` and
`action.getUserSettings` (used to show whether the toolbar icon is pinned)
require no permission.

1. In Firefox Desktop, open Gmail, Drive, Docs, Sheets and Slides, sign in and
   install the extension. The onboarding page opens. Already-open tabs are
   handled when Firefox grants access.
2. Where Google shows Upgrade or Ask Gemini in the header, confirm they hide.
   Check Ask Gemini and Suggest file moves in My Drive and a folder. In both
   views and on Drive Home, look for Catch up on file rows. Select a file and
   check Ask Gemini and Catch me up. Check the Gemini menu in Docs and Sheets and
   Analyze with Gemini when right-clicking a selected range in Sheets. Open
   **Tools** in Docs or Sheets and press the Right arrow key. It skips the hidden
   Gemini menu and opens **Extensions**.
3. Open **Buttons to hide** and expand **Details** without changing the selection.
   Uncheck Gemini to restore these actions. Check it again and verify adjacent
   controls remain usable with no empty spaces. **Hide all available buttons**
   changes the authorized choices without requesting access.
   Reload or navigate within a supported site and verify the setting persists.
4. In Calendar, confirm the extension leaves the Upgrade button visible before
   access is granted. Choose **Enable in Google Calendar** in the popup or on
   the onboarding page. Confirm the button hides in the existing tab. Turn off
   Calendar access using the switch or **Turn off** on the onboarding page and
   confirm the button returns and the permission is removed.
5. With YouTube hiding off and a signed-in account, open desktop
   `www.youtube.com` and a video watch page. Establish that **Ask YouTube**
   is visible next to search and **Ask** is visible below a video before
   testing removal. Availability varies by account and rollout. Try another
   eligible video or account if either control is missing. Record any control
   that never appeared as unverified.
6. Choose **Ask YouTube** under **Buttons to hide** or select **Enable on
   YouTube** on the onboarding page. Accept the browser prompt for YouTube.
   Confirm both controls disappear in their open tabs without reloading.
   Uncheck **Ask YouTube** and confirm both controls and their original layout
   return. Recheck it to confirm hiding resumes without a permission prompt.
   Remove YouTube access through Firefox's extension permissions to confirm
   the controls return. Calendar access is independent.

Source: https://github.com/maximtop/hide-gmail-upgrade-button (MIT).
Support: me@maximtop.dev
