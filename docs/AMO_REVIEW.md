# Firefox Add-ons reviewer notes

The extension hides Upgrade and Ask Gemini in the headers of Gmail, Google Drive
and Google Docs. In My Drive, it also hides the Ask Gemini and Suggest file moves
chips and the Ask Gemini action for selected files. Separate optional permissions
enable Upgrade hiding in Google Calendar and hide Ask YouTube next to search and
Ask below videos on desktop YouTube.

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
or when optional access is granted. Gmail, Drive and Docs are the required
hosts. Calendar and desktop YouTube each have an optional grant requested by
a user action in the popup or on the onboarding page. The onboarding page
opens in a new tab once after installation, loads nothing remote and can be
reopened through **How it works**. `tabs.create` and
`action.getUserSettings` (used to show whether the toolbar icon is pinned)
require no permission.

1. In Firefox Desktop, open Gmail, Drive and Docs with a Google account, then
   install the extension. The onboarding page opens. Already-open tabs are
   handled when Firefox grants access.
2. Where Google shows Upgrade or Ask Gemini in the header, confirm they hide.
   In My Drive, check the Ask Gemini and Suggest file moves chips in the toolbar.
   Select a file and check the Ask Gemini action in the selection toolbar.
3. Under **Buttons to hide** in the popup, uncheck a choice and confirm the
   relevant control returns. Check it again and confirm the control hides.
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
