/**
 * @file Firefox deployment preflight, post-submit/status reporting and listing text updates.
 * Repository specifics live in ./constants.
 */

import {
    appendFileSync,
    mkdirSync,
    readFileSync,
    writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import {
    AMO_APPROVAL_NOTES_FILENAME,
    AMO_REVIEW_NOTES_PATH,
    GECKO_ID,
    RELEASE_TAG_PATTERN,
    STORE_UPLOAD_DIRECTORY,
} from './constants';
import {
    AMO_REQUEST_TIMEOUT_MS,
    AMO_STATUS,
    amoToken,
    describeAmoStatus,
    isPublished,
    readAmo,
    shouldSubmit,
    updateAmo,
    verifySignedXpi,
} from './firefox';
import {
    describeDifferences,
    findDifferences,
    listLanguages,
    matchLanguages,
    readListing,
    readReleaseTexts,
} from './firefox-listing';
import { requireConfiguration, sourceArchiveName } from './release';

import type { AmoAddon, AmoVersion } from './firefox';

const HUB_URL = 'https://addons.mozilla.org/en-US/developers/addon/';

/**
 * Supported AMO_OPERATION values; omitted configuration defaults to status reporting. Only
 * `Listing` changes anything on AMO.
 */
export const AMO_OPERATION = {
    Preflight: 'preflight',
    Status: 'status',
    ListingDiff: 'listing-diff',
    Listing: 'listing',
} as const;

/**
 * Sign a token for one AMO request; it expires within a minute.
 *
 * @param env Deployment configuration.
 *
 * @returns Signed JWT.
 */
const createToken = (env: NodeJS.ProcessEnv): string => {
    return amoToken(env.FIREFOX_CLIENT_ID ?? '', env.FIREFOX_CLIENT_SECRET ?? '');
};

/**
 * Read the message of a caught value.
 *
 * @param error Caught value.
 *
 * @returns Its message, or the value as text if it is not an error.
 */
const messageOf = (error: unknown): string => {
    return error instanceof Error ? error.message : String(error);
};

/**
 * Compare the listing texts with the release. When asked to update, send only the ones that differ,
 * read the listing again and confirm that it has the release texts. Every field goes in a request of
 * its own, so a text that AMO cannot process does not keep the other field from being updated.
 * Languages are not split further, because AMO limits the number of requests.
 *
 * @param env Deployment configuration.
 * @param version Release version.
 * @param status One-line review status of the version.
 * @param update Whether to change the listing.
 *
 * @throws If AMO does not accept one of the fields, cannot be read again or has other texts after
 * the update.
 */
const compareListing = async (
    env: NodeJS.ProcessEnv,
    version: string,
    status: string,
    update: boolean,
): Promise<void> => {
    const id = env.FIREFOX_AMO_ID ?? '';
    const report = (line: string): void => {
        process.stdout.write(`${line}\n`);
        if (env.GITHUB_STEP_SUMMARY) {
            appendFileSync(env.GITHUB_STEP_SUMMARY, `- ${line}\n`);
        }
    };
    if (env.GITHUB_STEP_SUMMARY) {
        appendFileSync(env.GITHUB_STEP_SUMMARY, `## Firefox AMO listing — v${version}\n\n`);
    }
    report(status);
    const source = readFileSync(path.join(STORE_UPLOAD_DIRECTORY, sourceArchiveName(version)));
    const listing = await readListing(id, createToken(env));
    const { expected, withoutText, notListed } = matchLanguages(listing, readReleaseTexts(source));
    if (notListed.length) {
        report(`Not on AMO, never added: ${notListed.join(', ')}`);
    }
    if (withoutText.length) {
        report(`No text in the release, left unchanged: ${withoutText.join(', ')}`);
    }
    const differences = findDifferences(listing, expected);
    if (Object.keys(differences).length === 0) {
        report('AMO already has the release texts; nothing to update');
        return;
    }
    process.stdout.write(`\n${describeDifferences(listing, differences)}\n\n`);
    report(`Different on AMO: ${listLanguages(differences)}`);
    if (!update) {
        report('Nothing was sent to AMO');
        return;
    }
    const problems: string[] = [];
    for (const [field, texts] of Object.entries(differences)) {
        try {
            await updateAmo(id, { [field]: texts }, createToken(env));
            report(`AMO accepted the new texts: ${field}`);
        } catch (error) {
            problems.push(`${field}: ${messageOf(error)}`);
        }
    }
    // AMO can save a part of the languages before it fails, so read the listing after a failure too.
    try {
        const left = findDifferences(await readListing(id, createToken(env)), expected);
        if (Object.keys(left).length) {
            problems.push(`AMO still has other texts after the update: ${listLanguages(left)}`);
        } else {
            report('Read again: AMO has the release texts');
        }
    } catch (error) {
        problems.push(`The listing could not be read again: ${messageOf(error)}`);
    }
    if (problems.length) {
        throw new Error(problems.join('; '));
    }
};

/**
 * Check exact-version state, without ever submitting a second copy, or bring the listing texts in
 * line with the release.
 *
 * @param env Deployment configuration without logging credential values.
 *
 * @throws If identity cannot be established, a signed package fails verification or the listing
 * cannot be updated.
 */
export const run = async (env: NodeJS.ProcessEnv = process.env): Promise<void> => {
    requireConfiguration(
        ['FIREFOX_CLIENT_ID', 'FIREFOX_CLIENT_SECRET', 'FIREFOX_AMO_ID', 'VERSION'],
        env,
    );
    const version = env.VERSION ?? '';
    const listing = env.FIREFOX_AMO_ID ?? '';
    if (!RELEASE_TAG_PATTERN.test(`v${version}`)) {
        throw new Error('Invalid version');
    }
    const operation = env.AMO_OPERATION ?? AMO_OPERATION.Status;
    if (!Object.values(AMO_OPERATION).some((supported) => supported === operation)) {
        const expected = Object.values(AMO_OPERATION).join(' or ');
        throw new Error(`Invalid AMO_OPERATION; expected ${expected}`);
    }
    const addon = await readAmo<AmoAddon>(listing, '', createToken(env));
    if (!addon || addon.guid !== GECKO_ID || addon.is_disabled) {
        throw new Error('AMO listing missing, disabled, or Gecko ID mismatch');
    }
    const result = await readAmo<AmoVersion>(listing, `versions/${version}/`, createToken(env));
    if (result && (result.version !== version || result.channel !== 'listed')) {
        throw new Error('AMO returned a different version or channel');
    }
    if (operation === AMO_OPERATION.Preflight) {
        const submit = shouldSubmit(result);
        const notesPath = path.join(STORE_UPLOAD_DIRECTORY, AMO_APPROVAL_NOTES_FILENAME);
        if (submit && !readFileSync(notesPath, 'utf8').trim()) {
            throw new Error(`New submissions require ${AMO_REVIEW_NOTES_PATH} in the release source ZIP`);
        }
        if (env.GITHUB_OUTPUT) {
            appendFileSync(env.GITHUB_OUTPUT, `submit=${submit}\n`);
        }
        process.stdout.write(result
            ? 'Version already exists; upload skipped\n'
            : 'Version absent; safe to submit once\n');
        return;
    }
    const status = describeAmoStatus(addon, result);
    if (operation === AMO_OPERATION.Listing || operation === AMO_OPERATION.ListingDiff) {
        const update = operation === AMO_OPERATION.Listing;
        if (update && !isPublished(addon, result)) {
            throw new Error(`Listing not changed: v${version} is not the current public version (${status})`);
        }
        await compareListing(env, version, status, update);
        return;
    }
    const hub = `${HUB_URL}${encodeURIComponent(addon.slug)}/versions`;
    const report = `## Firefox AMO — v${version}\n\n- ${status}\n- [Developer Hub](${hub})\n`
        + '- Firefox publishes automatically after approval. '
        + 'GitHub Release creation never submits a version.\n';
    process.stdout.write(`${status}\n`);
    if (env.GITHUB_STEP_SUMMARY) {
        appendFileSync(env.GITHUB_STEP_SUMMARY, report);
    }
    if (result?.file.status !== AMO_STATUS.Public || result.is_disabled) {
        return;
    }
    if (!result.file.url || !result.file.hash) {
        throw new Error(
            'Approved version has no downloadable signed artifact/hash yet; run status again later',
        );
    }
    const url = new URL(result.file.url);
    if (url.protocol !== 'https:' || url.hostname !== 'addons.mozilla.org') {
        throw new Error('Unexpected AMO download URL');
    }
    // Public signed downloads do not need credentials. Never forward the JWT to a CDN.
    const response = await fetch(url, { signal: AbortSignal.timeout(AMO_REQUEST_TIMEOUT_MS) });
    if (!response.ok) {
        throw new Error(`Signed artifact download failed: HTTP ${response.status}`);
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    verifySignedXpi(bytes, result.file.hash, version);
    const output = path.join(STORE_UPLOAD_DIRECTORY, 'signed');
    mkdirSync(output, { recursive: true });
    writeFileSync(path.join(output, `firefox-${version}.xpi`), bytes);
    const checksum = `${result.file.hash.slice('sha256:'.length)}  firefox-${version}.xpi\n`;
    writeFileSync(path.join(output, 'SHA256SUMS.txt'), checksum);
    if (env.GITHUB_OUTPUT) {
        appendFileSync(env.GITHUB_OUTPUT, 'signed=true\n');
    }
    if (env.GITHUB_STEP_SUMMARY) {
        appendFileSync(
            env.GITHUB_STEP_SUMMARY,
            '- Signed XPI verified against AMO SHA-256, version and Gecko ID.\n',
        );
    }
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    run().catch((error: unknown) => {
        const message = messageOf(error);
        process.stderr.write(`${message}\n`);
        if (process.env.GITHUB_STEP_SUMMARY) {
            appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\nAMO check failed: ${message}\n`);
        }
        process.exitCode = 1;
    });
}
