# Development

## Shared developer commands

| Make | pnpm | Meaning |
| --- | --- | --- |
| `make install` | `pnpm install` | Install dependencies; `make setup` and `make init` are aliases. |
| `make build [browser]` | `pnpm build [browser]` | Build once in development mode; Chrome by default. |
| `make dev [browser]` | `pnpm dev [browser]` | Alias for the one-shot development build. |
| `make start [browser]` | `pnpm start [browser]` | Watch development files; Chrome by default. |
| `make release [browser]` | `pnpm release [browser]` | Build local production archives; all browser targets by default. |
| `make package [browser]` | `pnpm package [browser]` | Alias for local release packaging. |
| `make check` | `pnpm check` | Static checks and automated tests, without store submission. |

`make` defaults to `make build`. Pass at most one supported browser as an
extra goal, for example `make build firefox`. Unknown targets fail before
building. `lint`, `typecheck`, and `test` also have matching Make targets;
`make validate` is a compatibility alias for `make check`.
Store upload/publish commands and CI deployment workflows are separate:
`release` and `package` never submit to a store or create a GitHub release.

Rspack supports Chrome, Edge, Firefox, and Safari and writes
`build/dev/<browser>` or `build/release/<browser>`, with matching ZIPs.
Safari targets Safari 16.4 or newer and produces WebExtension resources for
Apple's packager; the ZIP itself is not an installable Safari app.


## Prerequisites

- Node.js 24 (see `.nvmrc`; `engines` enforces `>=24 <25`)
- pnpm 11.18.0 installed separately (the expected version is pinned in the
  `packageManager` field)

## Commands

| Command | Description |
| --- | --- |
| `make install` | Install dependencies |
| `make dev chrome` | Build an unpacked development extension for Chrome |
| `make release chrome` | Build a production extension and ZIP archive for Chrome |
| `make lint` | Run ESLint; use `make typecheck` for TypeScript |
| `make test` | Run unit tests (Vitest, DOM tests via happy-dom) |

The build commands also accept `edge`, `firefox`, and `safari`; omit the browser to build
Chrome for development, every target for release. Lower-level `pnpm dev [browser]`, `pnpm release [browser]`,
`pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm check` scripts remain
available. Run `pnpm dev chrome --watch` for a watched Chrome development build.

Use `pnpm icons` to re-render icon PNGs from `assets/icon/*.svg` after changing
the master artwork.

Use `pnpm store:assets` to redraw the pictures of the store pages after changing
the popup, its texts, the extension icon, the captions in
`scripts/store/screenshot-captions.json` or the onboarding texts
`onboarding_before`, `onboarding_after` and `onboarding_privacy_text`. To redraw
only some languages, name their folders in `src/_locales`, for example
`pnpm store:assets en pt_BR`. An installed Chrome draws the pictures with the
built popup. Set `CHROME_PATH` to its executable if it is not in the usual place.

## Build output

```
build/<channel>/<browser>/      # unpacked extension
build/<channel>/<browser>.zip   # archive for the store; Safari's goes to Apple's packager
```

Channels: `dev` (unminified, inline source maps, "(Dev)" name suffix) and `release`. The extension `version` is stamped into every manifest from `package.json` — the single source of truth.

Browser differences are applied by `scripts/build/helpers.ts`: Chrome/Edge get `background.service_worker`, Firefox gets `background.scripts` (event page) plus `browser_specific_settings.gecko`, and Safari gets `background.scripts` plus `browser_specific_settings.safari.strict_min_version`. The pre-hide stylesheet `prehide.css` is generated at build time from the feature registry (`src/content-script/features.ts`), so its selectors can never drift from the detector's. The optional YouTube script and its generated `youtube-prehide.css` share the layout selectors in `src/youtube/prehide.ts`.

### Safari packaging and publication

```sh
pnpm release safari
# Equivalent: make release safari or pnpm package safari
```

This produces `build/release/safari/` and `build/release/safari.zip`, with a root
`manifest.json` stamped from `package.json`. No Xcode project or native layer is
needed for this resource build. The publication path is ZIP → Safari Web
Extension Packager in App Store Connect → TestFlight → App Review. There is no
Safari store submission workflow here.

The Safari package keeps the permissions and optional site access from
`src/manifest.json`. What only it contains is in `src/safari/`: a 512 px icon,
which the packager needs for a sharp app icon, and catalogs that override or
extend `src/_locales`. App Store Connect rejects an extension (error 90862) whose
name is longer than 40 characters or whose description is longer than 112 in any
language. Developers report these limits; Apple does not document them. Tests
check the built texts against them.

Safari grants no sites at install and puts the extension's button on the toolbar
itself. The onboarding page therefore asks for Gmail, Drive and Docs, says that
the extension works only after the browser confirms access, and has no pinning
section. It has no link to rate the extension until there is a Safari listing
(`STORE_LISTING_URLS`).

To package the resources locally:

```sh
xcrun safari-web-extension-packager build/release/safari --macos-only --copy-resources --project-location build/safari-app
```

Keep the project under `build/`: elsewhere in the repository it is not ignored
and fails the lint. Without `--copy-resources` it refers to `build/release/safari`,
which every release build cleans.

The bundle identifiers come from two options. The app takes its prefix from
`--bundle-identifier` and its last part from `--app-name`, with spaces and
punctuation replaced by hyphens. The extension gets `--bundle-identifier` plus
`.Extension`. The last part of `--bundle-identifier` must therefore repeat the
app name, including its case: `--app-name "Hide Upgrade"` needs
`dev.example.Hide-Upgrade`. On a mismatch the packager still exits with 0, and
the Xcode build fails later with "Embedded binary's bundle identifier is not
prefixed with the parent app's bundle identifier". The packager sets the app
version to `1.0` instead of reading the manifest.

Packaging and CI do not prove that the extension works in Safari. Before the
first release, check by hand:

- the web packager accepts the archive and keeps the extension version;
- in Safari 16.4 and in the current version: hiding and restoring, the request on
  the onboarding page (allowed, declined, allowed from the toolbar button), both
  optional sites from the popup and from the onboarding page, and open tabs after
  granting access;
- open tabs after an update and after turning the extension off. In Chrome the old
  script stops because `chrome.runtime.id` is gone. WebKit 26.6.2 keeps the id, so
  there the old script stops when the new one starts and sends `TAKEOVER_EVENT`.
  Nothing starts after the extension is turned off, so buttons stay hidden until
  the tab is reloaded;
- add Safari to the removal steps in `README.md` and `PRIVACY.md`, and its listing
  to `STORE_LISTING_URLS`.

## Loading unpacked builds

- **Chrome:** `chrome://extensions` → Developer mode → Load unpacked → pick `build/dev/chrome`.
- **Edge:** `edge://extensions` → Developer mode → Load unpacked → pick `build/dev/edge`.
- **Firefox:** `about:debugging#/runtime/this-firefox` → Load Temporary Add-on → pick any file inside `build/dev/firefox`.
- **Safari 18.4 or later on macOS:** Settings → Advanced → Show features for web developers, then Settings → Developer → Add Temporary Extension… → pick `build/dev/safari`. Safari removes it after 24 hours or when it quits. Earlier versions need the [packaged app](#safari-packaging-and-publication).

After a rebuild, hit the reload (⟳) button on the extension card; open Gmail/Drive/Docs tabs are re-injected automatically on extension updates.

## Structure

```
src/
  manifest.json           MV3 manifest (version and background shape stamped per browser at build)
  _locales/               40 locale catalogs (key parity enforced by tests)
  assets/icons/           icon PNG set, generated by `pnpm icons`
  assets/controls.css     look shared by the popup and the onboarding page: colours, switches, drawn buttons
  background/             settings writes, open tabs, onboarding, Calendar and YouTube registration
  common/                 settings contract + storage adapter, runtime constants, optional-site switches of both pages
  content-script/         detector, hide/restore, mutation watcher and Drive toolbar handling, contextual CSS, arrow keys in editor and Drive menus and pre-hide overrides
  safari/                 texts and the large icon that only the Safari package contains
  youtube/                detect and hide the two Ask controls and restore them on disable
  popup/                  a switch per button, one for all of them, what is hidden where, optional access
  onboarding/             first-install page with Calendar and YouTube access, pinning and support links; asks for the required sites in Safari
scripts/
  constants.ts            build constants (targets, channels, gecko id)
  build/                  Rspack pipeline: bundle CLI, manifest/locales transforms, zip, generated files
  icons/                  icon PNG generator (sharp)
  store/                  pictures and plain-text descriptions of the store pages
tests/                    Vitest suites: build transforms, content-script DOM behavior, popup cache
assets/icon/              master icon SVGs + design/export spec
rspack.config.ts          per-browser config factory
```

Styling note: there is no CSS pipeline. The popup and the onboarding page link the packaged `assets/controls.css` and keep their own layout in their HTML; the content script injects only tiny generated/inline styles.

What the onboarding page shows is resolved per build target in `scripts/constants.ts`: the store link (`STORE_LISTING_URLS`), the drawn toolbar (`ONBOARDING_TOOLBARS`) and the request for the required sites (`GRANTS_SITES_ON_INSTALL`). A browser with an empty value gets the page without that part.

## CI and releases

- **CI** (`.github/workflows/ci.yml`) runs on every push to `master` and every
  PR, and supports manual runs: separate lint, typecheck, test and package
  jobs, release builds for every browser, a manifest
  sanity check (version stamped, Chrome service worker, Firefox background
  scripts + gecko id, Safari background scripts) and retains every built ZIP,
  the source archive and checksums as `extension-archives`.
- **Please release** (`.github/workflows/please-release.yml`) is manual. It
  takes an exact newer `X.Y.Z` version and creates or updates the release PR.
- **Release** (`.github/workflows/release.yml`) runs after that PR is merged or
  on a manual-fallback `vX.Y.Z` tag. It verifies the version and `master`
  ancestry, reuses CI and its checked artifacts, and publishes a GitHub Release with the
  browser ZIPs, a source archive and `SHA256SUMS.txt`. Running it by hand
  is a dry run that publishes nothing.
- **Deploy Chrome Web Store**, **Deploy Edge Add-ons** and **Deploy Firefox
  Add-ons** run only when manually dispatched in GitHub Actions. A GitHub
  Release never submits to any store. All three validate the release with the
  `scripts/deploy` code and use existing release assets with matching checksums; the
  package is not rebuilt. They pick assets by exact name, so the Safari archive
  does not affect them. Every workflow offers a `validate` mode that stops
  before the store. **Deploy stores** runs them for one store or for all three
  with one release tag. Google publishes an approved Chrome version to 100% by
  default; with `publish_policy=staged` (`chrome_publish_policy=staged` in
  **Deploy stores**) you publish it by hand. Edge
  is published by Microsoft after certification and offers an upload-only
  mode for releases that need listing or privacy changes in Partner Center.
  Firefox publishes after Mozilla approval and offers a separate read-only
  status mode and two modes that compare and update the listing texts.
- To cut a release, run `Please release` with the desired `X.Y.Z` and merge its
  PR. The manual version-and-tag path remains available. Full process, store
  configuration and the failure playbook: [docs/RELEASE.md](docs/RELEASE.md).
- All GitHub Actions are pinned to commit SHAs.

## Testing notes

- DOM tests run in happy-dom (per-file `@vitest-environment` pragma) on minimal anonymized fixtures — never on copied Gmail markup.
- Test observable behavior; do not write tests that read source files and compare strings.
- Background logic is tested against mocked `chrome.*` APIs.
