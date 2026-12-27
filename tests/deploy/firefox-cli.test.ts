// @vitest-environment node

/**
 * @file Verify Firefox preflight and status orchestration with simulated AMO responses.
 */

import { createHash, createHmac } from 'node:crypto';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import AdmZip from 'adm-zip';
import {
    afterAll,
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { AMO_REVIEW_NOTES_PATH, GECKO_ID } from '../../scripts/deploy/constants';
import { AMO_STATUS } from '../../scripts/deploy/firefox';
import { AMO_OPERATION, run } from '../../scripts/deploy/firefox-cli';

vi.mock('node:fs', async (original) => ({
    ...await original<Record<string, unknown>>(),
    appendFileSync: vi.fn(),
    mkdirSync: vi.fn(),
    readFileSync: vi.fn(),
    writeFileSync: vi.fn(),
}));
const env = {
    FIREFOX_CLIENT_ID: 'fixture-issuer',
    FIREFOX_CLIENT_SECRET: 'fixture-secret',
    FIREFOX_AMO_ID: 'fixture',
    VERSION: '1.2.3',
    GITHUB_OUTPUT: 'fixture-output',
    GITHUB_STEP_SUMMARY: 'fixture-summary',
};
const addon = {
    guid: GECKO_ID,
    slug: 'fixture',
    status: AMO_STATUS.Unreviewed,
    categories: ['appearance'],
};
const pending = {
    id: 123,
    version: '1.2.3',
    channel: 'listed',
    source: 'https://example.test/source.zip',
    file: { status: AMO_STATUS.Unreviewed },
};
const request = vi.fn<typeof fetch>();
const json = (value: unknown): Response => {
    return new Response(JSON.stringify(value));
};

const signedXpiFixture = (): { bytes: Buffer; hash: string } => {
    const zip = new AdmZip();
    zip.addFile('manifest.json', Buffer.from(JSON.stringify({
        manifest_version: 3,
        version: '1.2.3',
        browser_specific_settings: { gecko: { id: GECKO_ID } },
        background: { scripts: ['background.js'] },
    })));
    zip.addFile('META-INF/mozilla.rsa', Buffer.from('synthetic signature envelope'));
    const bytes = zip.toBuffer();
    const hash = `sha256:${createHash('sha256').update(bytes).digest('hex')}`;
    return { bytes, hash };
};

const pack = (files: Record<string, string>): Buffer<ArrayBuffer> => {
    const zip = new AdmZip();
    Object.entries(files).forEach(([name, value]) => {
        zip.addFile(name, Buffer.from(value));
    });
    return Buffer.from(zip.toBuffer());
};

beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal('fetch', request);
    vi.mocked(readFileSync).mockReturnValue('Reproduce with pnpm install; pnpm release firefox');
    request.mockResolvedValueOnce(json(addon));
});
afterEach(() => {
    vi.unstubAllGlobals();
});

describe('Firefox deployment orchestration', () => {
    it.each(['', 'prefligth'])(
        'rejects invalid operation %j before contacting AMO',
        async (operation) => {
            await expect(run({ ...env, AMO_OPERATION: operation })).rejects
                .toThrow('Invalid AMO_OPERATION');
            expect(request).not.toHaveBeenCalled();
            expect(appendFileSync).not.toHaveBeenCalled();
            expect(writeFileSync).not.toHaveBeenCalled();
        },
    );
    it('permits one new version only when source reviewer notes are ready', async () => {
        request.mockResolvedValueOnce(new Response(null, { status: 404 }));
        await run({ ...env, AMO_OPERATION: AMO_OPERATION.Preflight });
        expect(appendFileSync).toHaveBeenCalledWith('fixture-output', 'submit=true\n');
        expect(request).toHaveBeenCalledTimes(2);
    });
    it('refuses new submission without reviewer notes', async () => {
        request.mockResolvedValueOnce(new Response(null, { status: 404 }));
        vi.mocked(readFileSync).mockReturnValue('');
        await expect(run({ ...env, AMO_OPERATION: AMO_OPERATION.Preflight })).rejects
            .toThrow(AMO_REVIEW_NOTES_PATH);
        expect(appendFileSync).not.toHaveBeenCalled();
    });
    it('skips an existing historical version without requiring new source notes', async () => {
        request.mockResolvedValueOnce(json(pending));
        await run({ ...env, AMO_OPERATION: AMO_OPERATION.Preflight });
        expect(readFileSync).not.toHaveBeenCalled();
        expect(appendFileSync).toHaveBeenCalledWith('fixture-output', 'submit=false\n');
    });
    it.each([undefined, AMO_OPERATION.Status])(
        'reports pending review in status mode %j',
        async (operation) => {
            request.mockResolvedValueOnce(json(pending));
            await run({ ...env, AMO_OPERATION: operation });
            expect(request).toHaveBeenCalledTimes(2);
            expect(writeFileSync).not.toHaveBeenCalled();
            expect(appendFileSync).toHaveBeenCalledWith(
                'fixture-summary',
                expect.stringContaining('awaiting Mozilla'),
            );
        },
    );
    it('never treats a status outage as permission to upload', async () => {
        request.mockResolvedValueOnce(new Response(null, { status: 503 }));
        await expect(run({ ...env, AMO_OPERATION: AMO_OPERATION.Preflight })).rejects
            .toThrow('HTTP 503');
        expect(appendFileSync).not.toHaveBeenCalled();
    });
    it('rejects an unexpected listing identity before looking up versions', async () => {
        request.mockReset().mockResolvedValueOnce(json({ ...addon, guid: 'wrong@test' }));
        await expect(run({ ...env, AMO_OPERATION: AMO_OPERATION.Preflight })).rejects
            .toThrow('Gecko ID mismatch');
        expect(request).toHaveBeenCalledTimes(1);
    });
    it('downloads, verifies and writes the signed XPI once AMO publishes the version', async () => {
        const { bytes, hash } = signedXpiFixture();
        request.mockResolvedValueOnce(json({
            ...pending,
            file: { status: AMO_STATUS.Public, url: 'https://addons.mozilla.org/files/fixture.xpi', hash },
        }));
        request.mockResolvedValueOnce(new Response(new Uint8Array(bytes)));

        await run({ ...env, AMO_OPERATION: AMO_OPERATION.Status });

        expect(writeFileSync).toHaveBeenCalledWith(expect.stringContaining('firefox-1.2.3.xpi'), bytes);
        expect(writeFileSync).toHaveBeenCalledWith(
            expect.stringContaining('SHA256SUMS.txt'),
            `${hash.slice('sha256:'.length)}  firefox-1.2.3.xpi\n`,
        );
        expect(appendFileSync).toHaveBeenCalledWith('fixture-output', 'signed=true\n');
    });
    it('refuses a download URL that is not an AMO HTTPS host, without fetching it', async () => {
        request.mockResolvedValueOnce(json({
            ...pending,
            file: { status: AMO_STATUS.Public, url: 'https://evil.example.test/fixture.xpi', hash: 'sha256:aa' },
        }));

        await expect(run({ ...env, AMO_OPERATION: AMO_OPERATION.Status })).rejects
            .toThrow('Unexpected AMO download URL');
        expect(request).toHaveBeenCalledTimes(2);
        expect(writeFileSync).not.toHaveBeenCalled();
    });
    it('reports an approved version with no signed artifact yet, without downloading', async () => {
        request.mockResolvedValueOnce(json({ ...pending, file: { status: AMO_STATUS.Public } }));

        await expect(run({ ...env, AMO_OPERATION: AMO_OPERATION.Status })).rejects
            .toThrow('no downloadable signed artifact');
        expect(writeFileSync).not.toHaveBeenCalled();
    });
    it('refuses a signed download whose hash does not match the AMO-supplied one', async () => {
        const { bytes } = signedXpiFixture();
        request.mockResolvedValueOnce(json({
            ...pending,
            file: {
                status: AMO_STATUS.Public,
                url: 'https://addons.mozilla.org/files/fixture.xpi',
                hash: `sha256:${'0'.repeat(64)}`,
            },
        }));
        request.mockResolvedValueOnce(new Response(new Uint8Array(bytes)));

        await expect(run({ ...env, AMO_OPERATION: AMO_OPERATION.Status })).rejects
            .toThrow('hash does not match');
        expect(writeFileSync).not.toHaveBeenCalled();
    });
});

describe('Firefox listing texts', () => {
    const published = { ...addon, status: AMO_STATUS.Public, current_version: { version: '1.2.3' } };
    const approved = { ...pending, file: { status: AMO_STATUS.Public } };
    const matching = {
        summary: { 'en-US': 'Summary', fr: 'Résumé' },
        description: { 'en-US': 'Text', fr: 'Texte' },
    };
    const outdated = { ...matching, description: { 'en-US': 'Text', fr: 'Ancien texte' } };
    const old = {
        summary: { 'en-US': 'Old summary', fr: 'Ancien résumé' },
        description: { 'en-US': 'Old text', fr: 'Ancien texte' },
    };
    const catalog = (summary: string): string => {
        return JSON.stringify({ description: { message: summary } });
    };
    const source = pack({
        'docs/store/STORE_DESCRIPTIONS.md': '## English (en)\nText\n## French (fr)\nTexte\n## Arabic (ar)\nنص',
        'src/_locales/en/messages.json': catalog('Summary'),
        'src/_locales/fr/messages.json': catalog('Résumé'),
        'src/_locales/ar/messages.json': catalog('ملخص'),
    });
    const diff = { ...env, AMO_OPERATION: AMO_OPERATION.ListingDiff };
    const update = { ...env, AMO_OPERATION: AMO_OPERATION.Listing };

    /**
     * Queue the AMO answers of one run: the add-on, the version and whatever the test needs next.
     *
     * @param state Listing state.
     * @param version Version state, or null for an absent one.
     * @param responses Answers to the requests that follow.
     */
    const answer = (state: unknown, version: unknown, ...responses: Response[]): void => {
        request.mockReset().mockResolvedValueOnce(json(state));
        request.mockResolvedValueOnce(version ? json(version) : new Response(null, { status: 404 }));
        responses.forEach((response) => {
            request.mockResolvedValueOnce(response);
        });
    };
    const methods = (): string[] => {
        return request.mock.calls.map(([, init]) => init?.method ?? 'GET');
    };
    const sent = (): unknown[] => {
        return request.mock.calls
            .filter(([, init]) => init?.method === 'PATCH')
            .map(([, init]) => JSON.parse(init?.body as string) as unknown);
    };
    const failed = (): Response => {
        return new Response(null, { status: 500 });
    };
    const summary = (): string => {
        return vi.mocked(appendFileSync).mock.calls
            .filter(([file]) => file === 'fixture-summary')
            .map(([, text]) => String(text))
            .join('');
    };
    const log = vi.spyOn(process.stdout, 'write');
    const printed = (): string => {
        return log.mock.calls.map(([text]) => String(text)).join('');
    };

    beforeEach(() => {
        log.mockReturnValue(true);
        vi.mocked(readFileSync).mockReturnValue(source);
    });
    afterAll(() => {
        log.mockRestore();
    });

    it('compares without sending anything', async () => {
        answer(published, approved, json(outdated));
        await run(diff);
        expect(methods()).toEqual(['GET', 'GET', 'GET']);
        expect(readFileSync).toHaveBeenCalledWith(expect.stringContaining('-1.2.3-source.zip'));
        expect(printed()).toContain('description fr\n- Ancien texte\n+ Texte\n');
        expect(summary()).toContain('v1.2.3');
        expect(summary()).toContain('- Not on AMO, never added: ar\n');
        expect(summary()).toContain('- Different on AMO: description: fr\n');
        expect(summary()).toContain('- Nothing was sent to AMO\n');
    });
    it('compares before the approval too and reports the review state', async () => {
        answer(addon, pending, json(outdated));
        await run(diff);
        expect(methods()).toEqual(['GET', 'GET', 'GET']);
        expect(summary()).toContain('awaiting Mozilla');
    });
    it.each([
        ['absent', published, null],
        ['in review', published, pending],
        ['disabled', published, { ...pending, file: { status: AMO_STATUS.Disabled } }],
        ['no longer current', { ...published, current_version: { version: '1.2.4' } }, approved],
    ])('changes nothing while the version is %s', async (_, state, version) => {
        answer(state, version);
        await expect(run(update)).rejects.toThrow('v1.2.3 is not the current public version');
        expect(methods()).toEqual(['GET', 'GET']);
    });
    it('shows the difference, sends only what differs and reads the listing again', async () => {
        let shownBeforeUpdate = '';
        answer(published, approved, json(outdated));
        request.mockImplementationOnce(async () => {
            shownBeforeUpdate = printed();
            return json({});
        });
        request.mockResolvedValueOnce(json(matching));
        await run(update);
        expect(methods()).toEqual(['GET', 'GET', 'GET', 'PATCH', 'GET']);
        expect(sent()).toEqual([{ description: { fr: 'Texte' } }]);
        expect(shownBeforeUpdate).toContain('+ Texte');
        expect(summary()).toContain('- Read again: AMO has the release texts\n');
    });
    it('signs every request with a token of its own', async () => {
        answer(published, approved, json(old), json({}), json({}), json(matching));
        await run(update);
        const tokens = request.mock.calls.map(([, init]) => new Headers(init?.headers).get('Authorization') ?? '');
        expect(tokens).toHaveLength(6);
        expect(new Set(tokens).size).toBe(6);
        tokens.forEach((token) => {
            const [, message = '', signature] = /^JWT (.+)\.(.+)$/.exec(token) ?? [];
            const expected = createHmac('sha256', env.FIREFOX_CLIENT_SECRET).update(message).digest('base64url');
            expect(signature).toBe(expected);
        });
    });
    it('sends nothing when AMO already has the texts', async () => {
        answer(published, approved, json(matching));
        await run(update);
        expect(methods()).toEqual(['GET', 'GET', 'GET']);
        expect(summary()).toContain('nothing to update');
    });
    it('leaves a language without a release text alone and names it', async () => {
        const basque = {
            summary: { ...matching.summary, eu: 'Laburpena' },
            description: { ...outdated.description, eu: 'Testua' },
        };
        answer(published, approved, json(basque), json({}), json({
            ...basque,
            description: { ...matching.description, eu: 'Testua' },
        }));
        await run(update);
        expect(sent()).toEqual([{ description: { fr: 'Texte' } }]);
        expect(summary()).toContain('- No text in the release, left unchanged: eu\n');
    });
    it('fails when AMO rejects the only field that differs', async () => {
        answer(published, approved, json(outdated), failed(), json(outdated));
        await expect(run(update)).rejects.toThrow(
            /^description: AMO listing update failed: HTTP 500; AMO still has other texts after the update: description: fr$/,
        );
        expect(methods()).toEqual(['GET', 'GET', 'GET', 'PATCH', 'GET']);
        expect(summary()).not.toContain('accepted');
        expect(summary()).not.toContain('Read again');
    });

    describe('when both fields differ', () => {
        it('sends each field with all its languages in a request of its own', async () => {
            answer(published, approved, json(old), json({}), json({}), json(matching));
            await run(update);
            expect(methods()).toEqual(['GET', 'GET', 'GET', 'PATCH', 'PATCH', 'GET']);
            expect(sent()).toEqual([{ summary: matching.summary }, { description: matching.description }]);
            expect(summary()).toContain('- AMO accepted the new texts: summary\n');
            expect(summary()).toContain('- AMO accepted the new texts: description\n');
            expect(summary()).toContain('- Read again: AMO has the release texts\n');
        });
        it.each([400, 401, 403, 429, 500, 503])(
            'updates the description when AMO answers the summary with HTTP %d',
            async (status) => {
                const after = { ...matching, summary: old.summary };
                answer(published, approved, json(old), new Response(null, { status }), json({}), json(after));
                await expect(run(update)).rejects.toThrow(
                    `summary: AMO listing update failed: HTTP ${String(status)}; `
                    + 'AMO still has other texts after the update: summary: en-US, fr',
                );
                expect(sent()).toEqual([{ summary: matching.summary }, { description: matching.description }]);
                expect(summary()).toContain('- AMO accepted the new texts: description\n');
                expect(summary()).not.toContain('accepted the new texts: summary');
            },
        );
        it('updates the summary when the description fails and names the languages that are left', async () => {
            answer(published, approved, json(old), json({}), failed(), json(outdated));
            await expect(run(update)).rejects.toThrow(
                /^description: AMO listing update failed: HTTP 500; AMO still has other texts after the update: description: fr$/,
            );
            expect(summary()).toContain('- AMO accepted the new texts: summary\n');
            expect(summary()).not.toContain('accepted the new texts: description');
        });
        it('names both fields when both fail', async () => {
            answer(published, approved, json(old), failed(), failed(), json(old));
            await expect(run(update)).rejects.toThrow(
                'summary: AMO listing update failed: HTTP 500; description: AMO listing update failed: HTTP 500; '
                + 'AMO still has other texts after the update: summary: en-US, fr; description: en-US, fr',
            );
        });
        it.each([
            ['an error', new Error('network unavailable')],
            ['a value that is not an error', 'network unavailable'],
        ])('sends the other field after a network failure with %s', async (_, reason) => {
            answer(published, approved, json(old));
            request.mockRejectedValueOnce(reason);
            request.mockResolvedValueOnce(json({}));
            request.mockResolvedValueOnce(json({ ...matching, summary: old.summary }));
            await expect(run(update)).rejects.toThrow('summary: network unavailable; AMO still has other texts');
            expect(sent()).toHaveLength(2);
        });
        it('fails after a rejected field even if AMO has every text', async () => {
            answer(published, approved, json(old), json({}), failed(), json(matching));
            await expect(run(update)).rejects.toThrow(/^description: AMO listing update failed: HTTP 500$/);
            expect(summary()).toContain('- Read again: AMO has the release texts\n');
        });
        it('keeps the rejected field in the error when the listing cannot be read again', async () => {
            answer(published, approved, json(old), json({}), failed(), new Response(null, { status: 503 }));
            await expect(run(update)).rejects.toThrow(
                'description: AMO listing update failed: HTTP 500; '
                + 'The listing could not be read again: AMO status request failed: HTTP 503',
            );
        });
    });

    describe('when started from the command line', () => {
        const script = path.resolve(import.meta.dirname, '../../scripts/deploy/firefox-cli.ts');
        const errors = vi.spyOn(process.stderr, 'write');
        const [node = '', ...rest] = process.argv;

        beforeEach(() => {
            errors.mockReturnValue(true);
            vi.resetModules();
            process.argv = [node, script];
            Object.entries(update).forEach(([name, value]) => {
                vi.stubEnv(name, value);
            });
        });
        afterEach(() => {
            process.argv = [node, ...rest];
            process.exitCode = undefined;
            vi.unstubAllEnvs();
        });
        afterAll(() => {
            errors.mockRestore();
        });

        it('fails the step and puts the whole error in the log and the summary', async () => {
            answer(published, approved, json(old), failed(), failed(), json(old));
            await import('../../scripts/deploy/firefox-cli');
            await vi.waitFor(() => {
                expect(process.exitCode).toBe(1);
            });
            const message = 'summary: AMO listing update failed: HTTP 500; '
                + 'description: AMO listing update failed: HTTP 500; '
                + 'AMO still has other texts after the update: summary: en-US, fr; description: en-US, fr';
            expect(errors).toHaveBeenCalledWith(`${message}\n`);
            expect(summary()).toContain(`\nAMO check failed: ${message}\n`);
        });
    });
    it.each([
        ['keeps the old text', outdated],
        ['loses a language', { ...matching, description: { 'en-US': 'Text' } }],
    ])('fails when AMO accepts the update but %s', async (_, after) => {
        answer(published, approved, json(outdated), json({}), json(after));
        await expect(run(update)).rejects.toThrow('still has other texts after the update: description: fr');
        expect(summary()).not.toContain('Read again');
    });
    it('fails when the updated listing cannot be read again', async () => {
        answer(published, approved, json(outdated), json({}), new Response(null, { status: 503 }));
        await expect(run(update)).rejects.toThrow('HTTP 503');
        expect(summary()).toContain('- AMO accepted the new texts: description\n');
        expect(summary()).not.toContain('Read again');
    });
    it('sends nothing when the listing cannot be read', async () => {
        answer(published, approved, new Response(null, { status: 500 }));
        await expect(run(update)).rejects.toThrow('HTTP 500');
        expect(methods()).not.toContain('PATCH');
    });
    it('sends nothing when the release has no descriptions', async () => {
        vi.mocked(readFileSync).mockReturnValue(pack({ 'package.json': '{}' }));
        answer(published, approved, json(outdated));
        await expect(run(update)).rejects.toThrow('No language sections');
        expect(methods()).not.toContain('PATCH');
    });
    it('works outside GitHub Actions', async () => {
        answer(published, approved, json(outdated));
        await run({ ...diff, GITHUB_STEP_SUMMARY: undefined, GITHUB_OUTPUT: undefined });
        expect(appendFileSync).not.toHaveBeenCalled();
        expect(printed()).toContain('Nothing was sent to AMO');
    });
});
