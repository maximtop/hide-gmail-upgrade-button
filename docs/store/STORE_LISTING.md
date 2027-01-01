# Store listing

Operational notes for the Chrome Web Store, Edge Add-ons and Firefox AMO
listings. Keep store-only copy in this directory so published listings never
drift silently from the repository.

## Where each field comes from

| Field | Source of truth | Limit |
| --- | --- | --- |
| Title | `name` in `src/_locales/<locale>/messages.json` (identical in all 40 locales, 43 chars) | Chrome 75 · AMO 50 · Edge 45 — guarded by a unit test (≤45) |
| Summary / short description | `description` in `src/_locales/<locale>/messages.json` | 132 chars (Chrome) — guarded by a unit test |
| Full description | [STORE_DESCRIPTIONS.md](STORE_DESCRIPTIONS.md) → `pnpm store:descriptions` → `build/store-descriptions/<store>/<locale>.txt` | Edge accepts 250–10,000 characters. The project checks 501–10,000 for all three stores. |
| Privacy policy URL | `https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md` (public once the repo is public) | — |
| Icon | `assets/icon/` master + `src/assets/icons/` PNGs (`pnpm icons`) | Edge: 128×128 minimum (300×300 recommended); AMO listing guidance uses 32×32 and 64×64 |
| Screenshots | `assets/store/screenshots/<locale>/screenshot-{1..4}.png`, drawn by `pnpm store:assets` with the built popup, the captions in `scripts/store/screenshot-captions.json` and texts of the extension from `src/_locales/<locale>/messages.json` (no personal data) | Edge: up to 6 at 640×480 or 1280×800; AMO: one shared set, 1280×800 recommended |
| Promo tiles | `assets/store/small-promo-tile.png` (440×280), `assets/store/marquee-promo-tile.png` (1400×560, optional), same generator | Edge exact sizes; not used by AMO |

Edge reads the title and short description from the uploaded package, so they
change only with a new package version. AMO exposes name and summary as listing
fields; keep them identical to the localized package strings. The `listing` mode
described below does it for the summary.

## Generate store descriptions

Edit [STORE_DESCRIPTIONS.md](STORE_DESCRIPTIONS.md) for shared changes. When one
store needs different wording, put only its affected locales in
`overrides/chrome.md`, `overrides/edge.md` or `overrides/firefox.md` next to
this file. Use the same headings as the shared document, such as
`## English (en)`. Each section replaces the full text for that locale in
that store. Review overrides when the shared text changes. Remove a section
to restore the default and delete the file when no overrides remain.

Run `pnpm store:descriptions` and copy the output for the target store, for
example `build/store-descriptions/chrome/en.txt`. The flat files directly
under `build/store-descriptions/` contain only the shared defaults.

Firefox needs no copying. After Mozilla approves the version, run
**Deploy Firefox Add-ons** with `mode=listing`: it updates the summary and
description in every language AMO has with the texts of that release
([RELEASE.md](../RELEASE.md#firefox-listing-texts)).

## Chrome Web Store checklist

Before submitting, review the **rendered text in every locale**, including
any Chrome overrides. In 0.6.0 Google flagged the six product names in the
trademark footer in 18 locales as [Yellow Argon](https://developer.chrome.com/docs/webstore/troubleshooting#keyword-stuffing).
The rejection identified the full description. Keep the short statement of
independence from Google and omit the repeated brand list.

- Keep the [title](https://developer.chrome.com/docs/extensions/reference/manifest/name)
  within 75 characters (45 in this project for Edge) and the plain-text
  [summary](https://developer.chrome.com/docs/extensions/reference/manifest/description)
  within 132. Chrome displays the summary above the full description.
- Explain what each control does and where the extension hides it. Avoid
  keyword lists, location lists and redundant brand names, including in
  translated footers. Google's [spam FAQ](https://developer.chrome.com/docs/webstore/program-policies/spam-faq#keyword-spam)
  limits a list to five sites or brands. Link to a longer compatibility
  list if needed.
- Aim for fewer than five uses of a keyword. Review repetitions in context.
  Google may scrutinize more than five uses but allows necessary references.
  `pnpm validate` catches the specific six-brand sequence above. Review other
  wording manually against the [listing requirements](https://developer.chrome.com/docs/webstore/program-policies/listing-requirements).
- Check that the screenshots and permission disclosures match the current
  behavior and privacy policy. Include a 128×128 icon and one to five
  [screenshots](https://developer.chrome.com/docs/webstore/cws-dashboard-listing#graphic-assets)
  at 1280×800 or 640×400. Chrome shares promotional tiles across locales.

## Listing metadata

- Product name: `Hide Upgrade Button for Gmail, Drive & More`
- Category: Productivity (Chrome: "Workflow & Planning"; Edge: "Productivity"; AMO: "Appearance")
- Website: `https://github.com/maximtop/hide-gmail-upgrade-button`
- Support URL: `https://github.com/maximtop/hide-gmail-upgrade-button/issues`
- Support email: `me@maximtop.dev`

## Review-form answers

- **Single purpose.** Hide selected promotional and assistant controls in Gmail,
  Drive, Docs, Sheets, Slides, Calendar and desktop YouTube. See the
  [copy-ready purpose and permission answers](#privacy-answers-copy-ready).
- **Data collection.** None. The extension makes no network requests and uses
  packaged scripts. Settings, the state of the NEW badge and access recovery flags
  stay on the device. See [PRIVACY.md](../../PRIVACY.md).

## Firefox AMO notes

- List only desktop platforms (Windows, macOS and Linux), not Android.
- The Firefox manifest declares
  `browser_specific_settings.gecko.data_collection_permissions.required = ["none"]`.
- Upload the matching `*-source.zip` from the same GitHub Release: Rspack
  bundles the TypeScript sources even though production output is not minified.
- Reviewer build: Node 24.x, pnpm 11.18.0,
  `pnpm install --frozen-lockfile`, then `pnpm release firefox`; expected output
  is `build/release/firefox.zip`.
- For release preparation, verify that the commit selected by
  `github.workflow_sha` for the Firefox deployment contains the current
  `AMO_APPROVAL_NOTES_SUMMARY` in `scripts/deploy/constants.ts`. The release
  source archive must also contain the matching [reviewer instructions](../AMO_REVIEW.md).
- Use the four English 1280×800 screenshots as AMO's one shared image set and
  localize their descriptions in the listing with the text drawn on them.
  `captions` below is `scripts/store/screenshot-captions.json` and `messages` is
  `src/_locales/<locale>/messages.json`:

  | Screenshot | Heading | Second line |
  | --- | --- | --- |
  | 1 | `captions`: `hide.0` | `captions`: `hide.1` |
  | 2 | `captions`: `hide.0`, naming Ask YouTube instead of Upgrade | `captions`: `optional.0` |
  | 3 | `captions`: `hide.0`, naming Ask Gemini instead of Upgrade | `messages`: `popup_drive`, `captions`: `colon.0`, then "Ask Gemini, Suggest file moves, Catch up" |
  | 4 | `captions`: `choose.0` | `messages`: `onboarding_privacy_text`, without the final full stop |

## Edge Add-ons

Status: published. v0.2.0 was submitted through Partner Center on
2026-09-05, passed certification on 2026-09-06 and is listed at
<https://microsoftedge.microsoft.com/addons/detail/hide-upgrade-button-for-g/oifpjlhikjiifjlcihandpghdiechhik>.
The public store ID in that URL is not the Product ID: the Product ID is
the GUID from the Partner Center overview page and lives only in the
`EDGE_PRODUCT_ID` repository variable. The Edge API cannot create a product
or edit listing metadata, so every change to Availability, Properties,
Privacy or Store listings is made in Partner Center; package updates go
through **Deploy Edge Add-ons** ([RELEASE.md](../RELEASE.md)). The checklist below
documents how the initial submission was assembled, in case the product
ever has to be recreated.

### First submission checklist (Partner Center, done for v0.2.0)

1. Microsoft Edge → **Create new extension** → upload
   `hide-gmail-upgrade-button-<version>-edge.zip` from the GitHub Release
   (verify it against `SHA256SUMS.txt`). Name and short description come from
   the package; Partner Center detects the 40 locales from `_locales` and
   requires a description and a logo for each of them.
2. **Availability**: Visibility Public; Markets: all current and future.
3. **Properties**: Category Productivity; Website
   `https://github.com/maximtop/hide-gmail-upgrade-button`; Support contact
   `https://github.com/maximtop/hide-gmail-upgrade-button/issues`; Mature
   content: no.
4. **Privacy**: the answers below; Privacy policy URL
   `https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md`.
5. **Store listings**, per language: Description from
   `build/store-descriptions/edge/<locale>.txt` (`pnpm store:descriptions`;
   250–10,000 chars, all 40 fit); Extension logo `src/assets/icons/icon-128.png`
   uploaded once, then "Duplicate this logo for all languages"; Screenshots
   `assets/store/screenshots/<locale>/screenshot-{1..4}.png` (1280×800, up to
   6, localized per language); Small promotional tile
   `assets/store/small-promo-tile.png` (440×280) and Large promotional tile
   `assets/store/marquee-promo-tile.png` (1400×560), each uploaded once and
   duplicated; YouTube video and Search terms left empty.
6. **Publish** → select **No** for the
   [credentials question](#submission-form-credentials-question) → **Publish**.
   Certification takes up to seven business days; a certified extension is
   published automatically and its status becomes **In the Store**.
7. Afterwards: copy the Product ID from the extension overview page into the
   `EDGE_PRODUCT_ID` repository variable and create the Publish API
   credentials (RELEASE.md), so later versions can use **Deploy Edge Add-ons**.

The privacy, certification and market confirmations are the account owner's
declarations: fill the forms with the texts below, but never tick those boxes
on the owner's behalf.

### Submission form: credentials question

The "Submit for certification" form asks **"Does a tester need credentials,
accounts, or any other info to test your extension?"** and opens with **Yes**.
Select **No** on every submission, as decided on 2026-12-23: the extension has
no accounts of its own, and Google sign-in is for the supported Google sites.

With **No** the notes field is locked, so Microsoft gets no notes. With **Yes**
it is required and holds 2000 characters.

### Privacy answers (copy-ready)

Single purpose

> Hides Upgrade and Ask Gemini in Gmail, Drive, Docs, Sheets and Slides headers.
> In every Drive section it hides Ask Gemini and Catch me up in the toolbar for
> selected files, Catch up in file rows, and Ask Gemini in the menus of files and
> folders and in the card over a file or folder icon.
> It hides Ask Gemini and Suggest file moves prompts in My Drive and folders,
> the Docs subscription banner, the Gemini menu in Docs and Sheets, and Analyze
> with Gemini in the Sheets range menu.
> Separate optional grants let users hide
> Upgrade and Ask Gemini in the Google Calendar header, and hide Ask YouTube
> next to search and Ask below videos on desktop YouTube. Choices are stored
> locally.

**Before every Edge or CWS submission, compare this text with the single-purpose statement in the Partner Center dashboard and the Chrome Web Store developer listing. If they differ, update the dashboard to match the text above.**

`storage`

> Stores local button preferences, whether the toolbar icon still shows its NEW
> badge, and flags used to recover from access or settings failures. This state
> stays in the browser.

`scripting`

> Applies packaged scripts to already-open supported tabs at installation,
> after an update, when access is granted and when Ask YouTube hiding is turned
> back on. Registers packaged scripts for Calendar while it has access and for
> YouTube while it has access and hiding is enabled.
> All executable code is included in the extension package.

Host permissions for `mail.google.com`, `drive.google.com` and `docs.google.com`

> Finds header controls in Gmail, Drive and the editors at docs.google.com.
> In every Drive section it checks the toolbar for selected files, file-row
> actions, the menus of files and folders and the card over a file or folder
> icon. It checks prompt chips in My Drive and folders.
> On docs.google.com it matches the Docs banner, the Gemini menu in Docs and
> Sheets and the Analyze with Gemini action in the Sheets range context menu.
> It listens for arrow keys there and on drive.google.com so that menus skip
> hidden items. It ignores all other keys and records none.
> Page markup is processed locally. The extension leaves email, file and
> document contents alone.

Optional host permission `calendar.google.com`

> Requested when the user checks "Calendar" next to Upgrade in the popup or
> turns on "Hide in Google Calendar" on the onboarding page, to hide Upgrade
> and Ask Gemini in the Calendar header. Turning it off restores the buttons
> and revokes Calendar access.

Optional host permission `www.youtube.com`

> Requested when the user turns on the Ask YouTube switch in the popup or on
> the onboarding page. It lets the extension identify Ask YouTube next to
> search and Ask below videos. Turning the switch off restores both controls
> while the browser retains access. Users can revoke access in the browser's
> extension settings. The extension stores no video titles, search queries,
> account details, viewed URLs or page HTML.

Remote code answer **No, I am not using remote code.**

For data usage, select no data category. The extension collects, transmits
and sells no data. If the older combined question "accesses, collects, or
transmits personal information" is shown, answer Yes for host access, provide
the privacy policy URL and describe the local processing of page markup and arrow
keys as above.

### Notes for certification (copy-ready)

Not sent with a submission: the
[credentials question](#submission-form-credentials-question) is answered
**No**. Keep them for the case when Microsoft asks how to test the extension.

```text
The extension requires no account, payment or paid feature.

Test steps
1. Open Gmail, Drive, Docs, Sheets and Slides, then install the extension. It works in these open tabs without reloading. An onboarding page opens once and can be reopened from "How it works" in the popup.
2. Upgrade and Ask Gemini disappear from the headers where Google shows them, as does the subscription banner in Docs. The Ask Gemini and Suggest file moves prompts disappear in My Drive and folders, Catch up on file rows, Ask Gemini in the right-click menu of a file or folder and in the card over its icon. Select a file in My Drive or Recent: Ask Gemini and Catch me up are not in the toolbar. The Gemini menu disappears in Docs and Sheets, and Analyze with Gemini after right-clicking a range in Sheets. With "Tools" open, the Right arrow key skips the hidden menu and opens "Extensions".
3. In the popup, the arrow next to a button lists what is hidden and where. Turn the Ask Gemini switch off: its controls return. Turn it on: they disappear without gaps. "Hide buttons" off shows every button, on hides the same ones again. It never asks for access.
4. Check "Calendar" next to Upgrade in the popup or turn on "Hide in Google Calendar" on the onboarding page, and accept the prompt. Upgrade and Ask Gemini disappear in open Calendar tabs. Turn it off: they return and the permission is removed.
5. Sign in on desktop www.youtube.com. Ask YouTube is next to search and Ask is below a video. YouTube shows them to some accounts only. Turn on "Ask YouTube" in the popup or "Hide Ask YouTube" on the onboarding page and accept the prompt. Both disappear without reloading. Turn it off: both return. Turn it on again: there is no second prompt.

No remote code, analytics, telemetry or network requests. Preferences, the state of the NEW badge and access recovery flags are stored locally. Source: https://github.com/maximtop/hide-gmail-upgrade-button (MIT). Support: me@maximtop.dev
```

## Release notes (v0.1.0)

**en:**
Initial release. Hides the Upgrade and Ask Gemini buttons in Gmail, Google
Drive and Google Docs. Per-button toggles, instant flicker-free hiding that
survives Google's re-renders, works in already open tabs, interface in 40
languages. No analytics, no network requests.

**ru:**
Первый выпуск. Скрывает кнопки Upgrade и Ask Gemini в Gmail, Google Диске и
Google Документах. Отдельные переключатели для каждой кнопки, мгновенное
скрытие без мелькания, устойчивое к перерисовкам Google, работа в уже
открытых вкладках, интерфейс на 40 языках. Без аналитики и сетевых запросов.

## Firefox release notes (v0.2.0)

First Firefox release. Hides Upgrade and Ask Gemini in Gmail, Google Drive
and Google Docs. Adds optional Upgrade hiding in Google Calendar, enabled
from the popup. Separate local toggles, live updates in open tabs, and an
interface in 40 languages. No data collection or network requests.

Initial version submitted on 2026-09-05 with the matching source ZIP, MIT
license, Appearance category, existing icon and four English screenshots.
Submission was confirmed as **Awaiting Review** in the Developer Hub.
Reviewer instructions: [AMO_REVIEW.md](../AMO_REVIEW.md).
