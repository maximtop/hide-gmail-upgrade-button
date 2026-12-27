# Releasing

The deploy files and the values specific to this repository are described in [Store deployment](STORE_DEPLOYMENT.md).

- [Cut a release](#cut-a-release)
- [Store deployment](#store-deployment)
  - [Chrome Web Store](#chrome-web-store)
  - [Edge Add-ons](#edge-add-ons)
  - [Firefox Add-ons](#firefox-add-ons)
    - [Firefox listing texts](#firefox-listing-texts)
- [Store configuration](#store-configuration)
- [Local store commands](#local-store-commands)
- [Failure playbook](#failure-playbook)
- [CI and branch protection](#ci-and-branch-protection)
- [Deploy one store or all three](#deploy-one-store-or-all-three)

## Cut a release

Use the manual `Please release` workflow for the normal path:

```sh
gh workflow run please-release.yml -f version=X.Y.Z
```

The requested version must be a stable `X.Y.Z` newer than `package.json`.
Release Please creates or updates a release PR that changes `package.json` and
`CHANGELOG.md`. Merging that PR is the release approval: `release.yml` runs the
full checks, builds the archives, creates `vX.Y.Z`, and publishes the GitHub
Release. Nothing is sent to a browser store. Use `-f mode=validate` to check a
version without creating a branch or PR.

With the built-in `GITHUB_TOKEN`, GitHub asks a maintainer to select
**Approve workflows to run** on the release PR. Then wait for its required
`check` before merging. An optional `RELEASE_PLEASE_TOKEN` (GitHub App token or
PAT) lets GitHub start PR CI without that approval; no extra token is required
for the default flow. A separate manual CI run does not replace approval of
the PR workflow. See [GitHub workflow triggers](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow).

The release workflow reuses
the same CI workflow and publishes its verified artifacts without rebuilding.

The manual version-and-tag fallback remains available:

1. Bump `version` in `package.json` (semantic `X.Y.Z`) in a normal pull
   request and merge it to `master`.
2. Tag the merged commit and push the tag:

   ```sh
   git tag vX.Y.Z && git push origin vX.Y.Z
   ```

3. `.github/workflows/release.yml` rejects a tag that does not match
   `package.json`, is not reachable from `master`, or already has a release,
   then runs the CI workflow, which checks the code, builds the extension for
   every browser and verifies the manifest versions, and publishes a GitHub
   Release with:
   - `hide-gmail-upgrade-button-<version>-chrome.zip`,
     `hide-gmail-upgrade-button-<version>-edge.zip`, and
     `hide-gmail-upgrade-button-<version>-firefox.zip`, the store-ready
     archives
   - `hide-gmail-upgrade-button-<version>-safari.zip`, WebExtension resources
     for Safari Web Extension Packager in App Store Connect; see
     [Safari packaging and publication](../DEVELOPMENT.md#safari-packaging-and-publication)
   - `hide-gmail-upgrade-button-<version>-source.zip`, the tagged repository
     state, which Firefox submissions attach as the reviewable source
   - `SHA256SUMS.txt`, GNU `sha256sum` lines with the bare asset names

Release notes are a fixed text followed by the notes GitHub generates from
the pull requests merged since the previous tag. Edit them afterwards with
`gh release edit vX.Y.Z --notes-file notes.md` when needed.

Running `release.yml` by hand from the Actions tab (or
`gh workflow run release.yml`) is a dry run: it builds and verifies everything
and uploads workflow artifacts, but publishes nothing.

`gh release create` uploads the assets to a draft and publishes it last; a
failed upload deletes the draft again, so a failed run normally leaves no
release behind and can simply be re-run. If a draft survives a cancelled run,
delete it with `gh release delete vX.Y.Z --yes` before re-running.

## Store deployment

Nothing is sent to a store automatically. Each store has its own manual
workflow that takes an already published GitHub Release:

```sh
gh workflow run deploy-chrome-store.yml -f tag=vX.Y.Z
gh workflow run deploy-edge-addons.yml -f tag=vX.Y.Z
gh workflow run deploy-firefox-amo.yml -f tag=vX.Y.Z
```

The `tag` input is optional; blank deploys the latest published release,
resolved once at the start of the run. The `mode` input defaults to `submit`;
`validate` verifies the release archive and stops if a store ID or credential
is missing, without touching the store, which is the way to test a workflow. It
does not check that the credentials work. Each store has its own concurrency
group, so simultaneous runs for the same store are serialized.

Every deploy workflow runs `scripts/deploy/cli.ts` first, which refuses tags
that do not match `vX.Y.Z`, draft and pre-release releases, release commits
that are not reachable from `master`, and a tagged `package.json` version that
differs from the tag. It then downloads the release assets, never a fresh
rebuild, verifies their SHA-256 checksums against `SHA256SUMS.txt`, and checks
the manifest inside the archive: exactly one root `manifest.json`, manifest
version 3, the release version, and the background format of the target
browser (Firefox additionally the Gecko ID and the source archive metadata).
What users can verify is exactly what the store receives. Only then does the
store-specific part start. The validation code lives in `scripts/deploy`, its
tests in `tests/deploy`; the repository specifics live in
`scripts/deploy/constants.ts`.

### Chrome Web Store

`deploy-chrome-store.yml` uploads the archive through Chrome Web Store API v2
with the `go-webext` version pinned by `GO_WEBEXT_VERSION` in the workflow,
refuses to continue unless the store confirms the upload of that exact version
(`Upload State: SUCCEEDED`), submits the draft for review, and writes store
status to the job summary. With the default `publish_policy=auto`, Google
publishes the approved version to 100%. A successful `submit` reports
whether Google returned pending review, staged, or published. Verify public
availability separately.

Choose `publish_policy=staged` to publish the approved version yourself in the
Chrome Web Store Developer Dashboard within 30 days of approval. If the
staged version expires back to draft, re-run the workflow with the same tag
to submit it for review again. The store status covers published and submitted state. View
draft processing in the Developer Dashboard.

Update descriptions, screenshots and promotional images in the Developer
Dashboard. Before every submission, run `pnpm store:descriptions` and follow
the [Chrome Web Store checklist](store/STORE_LISTING.md#chrome-web-store-checklist).
Compare each listing with `build/store-descriptions/chrome/<locale>.txt`
and verify that the single-purpose and privacy answers match
[STORE_LISTING.md](store/STORE_LISTING.md#privacy-answers-copy-ready).

### Edge Add-ons

`deploy-edge-addons.yml` updates a product that already exists in Partner
Center. The Microsoft Edge Add-ons API can neither create a product nor change
listing metadata, so the first submission, and every later change to
Availability, Properties, Privacy or Store listings, is done by hand in Partner
Center. The first-submission checklist and the copy-ready privacy answers live
in [docs/store/STORE_LISTING.md](store/STORE_LISTING.md). **Before every
submission in Partner Center, set the
[question about credentials and other info](store/STORE_LISTING.md#submission-form-credentials-question)
to "No" and verify that the single-purpose and privacy text matches
STORE_LISTING.md.**

Modes:

- `submit` (default): upload the release's Edge archive to the draft
  submission, wait until Partner Center reports the package as processed,
  then request certification.
- `upload`: only upload the package to the draft. Use it when the release
  changes permissions or anything else the Privacy or Store listings pages
  must reflect: finish those pages in Partner Center, then click **Publish**
  there.

The workflow uploads the archive with `go-webext` through the Edge Add-ons API
v1.1 (API key). `go-webext` v0.4.4 waits one minute for package processing
to reach `Succeeded` and fails the upload step if that does not happen.
In `submit` mode it then requests certification and polls the publish
operation. If the operation is still `InProgress` after one minute, the
workflow reports that Partner Center accepted the publish request. Check
Partner Center for the outcome. A refusal reported during polling fails the
workflow. After Partner Center creates the submission, Microsoft reviews it.
The certification verdict arrives in Partner Center and by email, usually
within seven business days. Microsoft publishes a certified update according
to the listing's availability settings.

There is no deferred publishing on Edge. The manual gates are running the
workflow itself, the `upload` mode for releases that need listing or privacy
changes, and the account owner's confirmations inside Partner Center.
No certification notes are sent: `go-webext` does not pass them in `submit`
mode, and "No" locks the field in the form. Microsoft accepts one submission at
a time, and each update needs a higher package version than the one in the
store.

The initial Edge v0.2.0 was submitted through Partner Center on 2026-09-05
and certified on 2026-09-06; it is listed at
<https://microsoftedge.microsoft.com/addons/detail/hide-upgrade-button-for-g/oifpjlhikjiifjlcihandpghdiechhik>.
Later versions go through the workflow.

### Firefox Add-ons

`deploy-firefox-amo.yml` has four store modes:

- `submit` (default): validate the Firefox archive and the matching source
  archive, check the authenticated AMO API for that exact version, then
  submit only if absent. Existing versions are never uploaded again. If an
  existing version has no source attached, fix it in the Developer Hub using
  the matching release source archive before continuing.
- `status`: read review/publication status without uploading. Once AMO offers
  the signed XPI, download it, check the AMO SHA-256, manifest version, Gecko
  ID and Mozilla signature envelope, then retain it as an Actions artifact
  for 14 days. The AMO hash authenticates the download; this is not a separate
  cryptographic verification of Mozilla's signing certificate chain.
- `listing-diff`: show how the summary and description on AMO differ from the
  release. Nothing is sent.
- `listing`: show the same, then update the texts that differ. See
  [Firefox listing texts](#firefox-listing-texts).

Firefox publishes automatically after Mozilla approval. The summary separates
submission, pending review, approval and current publication. Signing does not
keep the job running: run `status` again later. A status API failure after a
successful upload produces a warning without invalidating that submission. In
status-only mode, the same failure fails the run. Never retry an upload merely
because status is temporarily unavailable.

The helper (`scripts/deploy/firefox.ts`) reads AMO JSON directly because
`go-webext v0.4.2` cannot parse some current `categories` responses.
`go-webext update firefox` still handles listed uploads and matching source
attachment; it does not wait for signing.

A new submission requires `docs/AMO_REVIEW.md` inside that same release's
source archive. Update these [reviewer instructions](AMO_REVIEW.md) whenever
build requirements change or the extension hides something new: they are the
only text for Mozilla with the full list of hidden controls, and they have no
length limit. The approval notes sent to AMO are not that file: `prepare.ts`
builds a short fixed text from the summary in `scripts/deploy/constants.ts` and
a link to `docs/AMO_REVIEW.md` pinned to the release tag, and says the same
file is in the source archive. AMO rejects notes longer than 3000 characters,
so the generated notes are checked against our own limit of 2500 (surrounding
whitespace trimmed, Unicode code points counted). `validate` and `submit`
enforce it and the tests check it; the other modes never send notes and skip
it.

#### Firefox listing texts

AMO has an API for listing texts, so they need no browser. Update them after
Mozilla approves the version:

```sh
gh workflow run deploy-firefox-amo.yml -f tag=vX.Y.Z -f mode=listing-diff
gh workflow run deploy-firefox-amo.yml -f tag=vX.Y.Z -f mode=listing
```

`listing` first prints the changed lines to the log, then sends only the texts
that differ, reads the listing again and fails if AMO has anything else. The
summary and the description go in separate requests: if AMO rejects one, the
other is still sent. The run then fails, even if AMO turns out to have every
text, and names the languages that are left, unless the listing cannot be read
again. It refuses to run unless the selected version is the one AMO offers to users.
`listing-diff` stops after printing and also works before the approval.

The texts come from the source archive of the selected release, never from
`master`, which may already describe the next version. Descriptions are built
from `docs/store` with the Firefox overrides, exactly as
`pnpm store:descriptions` does, and summaries come from `src/_locales`. To
correct a text between releases, edit it in the Developer Hub and in the
repository, or ship a patch release.

- Only languages that AMO already has are updated. New ones are never added:
  on 2026-12-22 AMO had 33 languages, without ar, bg, ca, da, fil, hi, id, lt
  and th. The run names the ones that are missing.
- es-AR, es-CL and es-MX use the `es_419` text. The other language names that
  differ on AMO are in `AMO_LANGUAGE_CATALOGS` in `scripts/deploy/constants.ts`.
- AMO turns addresses into links, escapes HTML and drops invisible characters,
  such as the joiners in Persian. The comparison ignores all of these.
- Leave a space after a site name when a full-width colon follows in the same
  phrase, as in `www.youtube.com 网站：`. Without the space AMO can take the rest
  of the phrase for a part of the address and fail. `pnpm store:descriptions`
  and the tests refuse such a text. Texts of published releases are not checked,
  so the rest of a release can still be sent.
- The name, the screenshots and their descriptions are still changed by hand in
  the Developer Hub.

To compare on your own computer, download the source archive of the release and
run the same check with the [local credentials](#local-store-commands):

```sh
gh release download vX.Y.Z --dir store-upload --pattern '*-source.zip'
op run --env-file=.env.1password -- env VERSION=X.Y.Z AMO_OPERATION=listing-diff \
  pnpm exec tsx scripts/deploy/firefox-cli.ts
```

## Store configuration

The store items must exist before any deployment: no store API can create
the listing. One-time setup per store:

1. Create the item in the store console by uploading any release archive by
   hand and complete the listing, privacy, and distribution pages there
   (Chrome: leave the item as an unsubmitted draft; Edge: complete the first
   submission in Partner Center; Firefox: submit the first version in the
   Developer Hub with the matching source archive).
2. Copy the store's item identifier into the repository variable below.
3. Add the variables and secrets below.
4. Run the store's deploy workflow once with `mode: validate`, then with
   `mode: submit`.

Configure these in the GitHub repository under **Settings → Secrets and
variables → Actions**. Workflows reference them by name only; credentials are
never committed.

| Kind | Name | Description |
| --- | --- | --- |
| Variable | `CHROME_APP_ID` | Item ID from the Chrome Web Store Developer Dashboard item URL. Specific to this extension. |
| Variable | `CHROME_PUBLISHER_ID` | Publisher ID from the Developer Dashboard account page. |
| Secret | `CHROME_CLIENT_ID` | OAuth 2.0 client ID of the Google Cloud project with the Chrome Web Store API enabled. |
| Secret | `CHROME_CLIENT_SECRET` | Secret of that OAuth client. |
| Secret | `CHROME_REFRESH_TOKEN` | Refresh token granted for the `https://www.googleapis.com/auth/chromewebstore` scope. |
| Variable | `EDGE_PRODUCT_ID` | Product ID (GUID) from the extension overview page in Partner Center; not the public store ID. Specific to this extension. |
| Secret | `EDGE_CLIENT_ID` | Partner Center → Microsoft Edge → **Publish API** → Client ID (API-key experience). |
| Secret | `EDGE_API_KEY` | An active API key from the same page; Partner Center shows its expiry date. |
| Variable | `FIREFOX_AMO_ID` | AMO listing slug or numeric identifier. Specific to this extension. |
| Secret | `FIREFOX_CLIENT_ID` | JWT issuer from the [AMO API credentials](https://addons.mozilla.org/en-US/developers/addon/api/key/) page. |
| Secret | `FIREFOX_CLIENT_SECRET` | JWT secret from the same page; use the full original secret, AMO later shows only a masked value that cannot authenticate. |

The account-level values have one source of truth each in 1Password:
`chrome-web-store-api`, `edge-addons-api` (which also records the key name and
expiry date), and `firefox-amo-api`. Their notes hold the rotation steps.
Regenerating the AMO key or an Edge API key invalidates the previous one, so
update the repository secret right away. Push a value to the repository without
printing it:

```sh
(value="$(op read op://VAULT_NAME/chrome-web-store-api/CHROME_REFRESH_TOKEN)" && [ -n "$value" ] \
  && printf '%s' "$value" | gh secret set CHROME_REFRESH_TOKEN)
```

Replace `VAULT_NAME` with the vault that holds the store items. The outer
parentheses keep the value out of your shell after the command.

Do not pipe `op read` straight into `gh secret set`: if `op` fails, that stores
an empty secret without any error.

## Local store commands

The deploy workflows are the normal path. For a local fallback, copy
`1password.env.example` to `.env.1password` (gitignored) with the vault name
filled in, and resolve the credentials for one command with `op run`. The
Chrome commands need Go and `go-webext`
(`go install github.com/adguardteam/go-webext@v0.4.2`). The Firefox command
needs only the [development setup](../DEVELOPMENT.md) with `pnpm install`.

| Command | Result |
| --- | --- |
| `op run --env-file=.env.1password -- make chrome_status` | Print the published and submitted state of the Chrome item. |
| `op run --env-file=.env.1password -- make chrome_update` | Build the Chrome release archive and upload it as the store draft. |
| `op run --env-file=.env.1password -- make chrome_publish` | Submit the Chrome draft for review with deferred publishing. |
| `op run --env-file=.env.1password -- env VERSION=X.Y.Z pnpm exec tsx scripts/deploy/firefox-cli.ts` | Print the AMO review state of that version. Once AMO offers the signed package, also download it to `store-upload/signed` and verify it. |

There are no local commands for Edge. See the state of the product in
[Partner Center](https://partner.microsoft.com/en-us/dashboard/microsoftedge/).

Without 1Password, fill in a `.env` from `.env.example`. The `make` commands
work with it as they are, because `go-webext` reads it itself. For Firefox run
`VERSION=X.Y.Z pnpm exec tsx --env-file=.env scripts/deploy/firefox-cli.ts`.
Never commit either file.

## Failure playbook

Chrome Web Store:

- **`invalid_client`:** `CHROME_CLIENT_ID` or `CHROME_CLIENT_SECRET` is wrong;
  the refresh token is fine. Google no longer shows an existing client secret:
  add a new secret to the same OAuth client in the Google Cloud Console,
  store it in `chrome-web-store-api`, push it to the repository, and re-run.
- **`invalid_grant`:** the refresh token is dead and nothing was uploaded.
  Mint a new one for the existing OAuth client in the
  [OAuth Playground](https://developers.google.com/oauthplayground) with
  "Use your own OAuth credentials" and the
  `https://www.googleapis.com/auth/chromewebstore` scope, store it in
  `chrome-web-store-api`, push it to the repository, and re-run. The OAuth
  consent screen must be **In production**; refresh tokens issued while it is
  in **Testing** expire after seven days.
- **`deleted_client`:** the OAuth client itself is gone. Create a new Web
  application client in the Google Cloud project with
  `https://developers.google.com/oauthplayground` as an authorized redirect
  URI, then store the new client ID and secret and mint a new refresh token.
- **A 5xx from the token endpoint:** transient on Google's side; re-run.
- **Upload did not reach `SUCCEEDED`:** the store is still processing the
  draft. Wait, then re-run with the same tag; re-uploading the same version
  replaces the draft.
- **Submission failed after a successful upload:** the draft is still in
  place. Re-run with the same tag; the re-upload replaces it and the
  submission is repeated.
- **Upload rejected because the version is already published:** ship a new
  version.
- **Upload rejected because a submission is pending review:** the store
  refuses every package upload in that state regardless of version. Wait for
  the verdict or cancel the review in the Developer Dashboard, then re-run.
- **Upload rejected because an approved submission is staged:** publish the
  staged version in the Developer Dashboard, or let the 30-day expiry return
  it to a draft, then re-run.
- **Review rejected:** no workflow signal exists; the verdict arrives by
  e-mail. Address the feedback and ship a new version.

Edge Add-ons:

- **401 `API Key is Invalid`:** the key is missing, expired or belongs to
  another Client ID. Create a new key on the Publish API page, store it in
  `edge-addons-api`, push it to the repository, and re-run; nothing was
  uploaded.
- **403 `Client ID is Invalid`:** the Client ID comes from the retired v1
  experience. Take the one shown by the API-key experience of the Publish API
  page.
- **Upload step times out while processing stays `InProgress`:** check the
  draft in Partner Center, wait for processing to settle and re-run only if
  no package was accepted.
- **Submission already in review:** wait for certification to finish before
  deploying again.
- **Certification rejected:** the verdict arrives after the run; fix the
  cause, then ship a new release or update the metadata in Partner Center.

Firefox Add-ons:

- **`HTTP 401 (signature)`:** `FIREFOX_CLIENT_SECRET` is not the full JWT
  secret (AMO shows existing secrets masked). Push the value from
  `firefox-amo-api` and re-run.
- **Version already exists on AMO:** nothing is uploaded; use `status` mode
  to follow the review, or ship a new version.
- **Status endpoint unavailable after a successful upload:** the submission
  stands; re-run in `status` mode later.
- **`Listing not changed: … is not the current public version`:** the version
  is still in review, or the tag is not the newest approved release. Follow the
  review with `status`, then run `listing` again.
- **`AMO listing update failed: HTTP 400`:** AMO refused a text and changed
  nothing in the field named in the error; the message repeats its reason. The
  other field can already be updated.
- **`AMO listing update failed` with 429 or 5xx, or no answer from AMO:** run
  `listing` again later. It sends only what still differs. If the same
  languages are left after the second run, AMO probably cannot process one of
  the texts: look for a site name without a space after it and fix the text.
- **`AMO still has other texts after the update`:** run `listing-diff` to see
  the lines that differ and check them in the Developer Hub.

## CI and branch protection

CI runs for pull requests, master pushes, and manual dispatch, and is reusable
by `Release`. Lint, type checking, tests and packaging are separate jobs.
`check` aggregates their results and fails if any of them fails or is
cancelled.

All jobs have explicit timeouts, and the four that run the project's code use
the pinned package manager with the pnpm cache. Release candidates are retained
for 14 days. The common package action verifies actual ZIP integrity, version,
background entry points, icons, and presence of source locale catalogs; it
does not re-review translations or require byte identity with source JSON.

Master requires a pull request, resolved review conversations, and the green
`check` against an up-to-date branch. No second-person approval is required.
Force pushes and deleting master are disabled. Feature branches can be deleted
after merge.

## Deploy one store or all three

Run **Deploy stores**, select `chrome`, `firefox`, `edge`, or `all`, choose a
release tag (blank selects the latest stable release once), and choose
`validate` or `submit`. Every selected store must pass validation before any
submission begins. Submission results and moderation remain independent;
successful submissions are not rolled back if another store later fails.

```sh
gh workflow run deploy-stores.yml -f target=all -f tag=vX.Y.Z -f mode=submit
```

The individual store workflows remain available, including Edge upload-only,
Firefox status and the Firefox listing modes. To defer Chrome publishing for
either the `chrome` or `all` target, set `chrome_publish_policy=staged`.
