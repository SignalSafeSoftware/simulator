// @vitest-environment node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { runSmokePackage } from '../scripts/smoke-package-lib.mjs';
import { verifyTarballContents } from '../scripts/smoke-package-checks.mjs';

vi.mock('node:child_process', () => ({ execFileSync: vi.fn() }));
const execute = vi.mocked(execFileSync);
const roots = [];
const members = [
    'package/package.json',
    'package/README.md',
    'package/LICENSE',
    'package/gallery-dist/THIRD-PARTY-NOTICES.txt',
    'package/dist/index.js',
    'package/dist/index.d.ts',
];
function fixture(pkg = {}) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'device-tooling-'));
    roots.push(root);
    fs.writeFileSync(
        path.join(root, 'package.json'),
        JSON.stringify({ name: 'device-fixture', version: '1.0.0', ...pkg }),
    );
    return root;
}
afterEach(() => {
    vi.restoreAllMocks();
    execute.mockReset();
    for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});
function respond(command, args) {
    if (args[0] === '-tf') return members.join('\n');
    if (args[0] === 'pack') return '\n  device-fixture-1.0.0.tgz  \n';
    return '';
}

describe('standalone package tooling', () => {
    it('rejects missing declarations and private members while honoring declared export entries', () => {
        execute.mockReturnValue(members.join('\n'));
        verifyTarballContents('fixture.tgz', {
            main: './dist/index.js',
            types: './dist/index.d.ts',
            exports: {
                '.': { import: './dist/index.js', types: './dist/index.d.ts' },
                './string': './dist/index.js',
                './null': null,
                './empty': {},
            },
        });
        verifyTarballContents('fixture.tgz', {});
        vi.stubGlobal('process', { ...process, platform: 'win32' });
        try {
            verifyTarballContents('fixture.tgz', {});
            expect(execute).toHaveBeenLastCalledWith(
                String.raw`C:\Windows\System32\tar.exe`,
                ['-tf', 'fixture.tgz'],
                { encoding: 'utf8' },
            );
        } finally {
            vi.unstubAllGlobals();
        }
        execute.mockReturnValue(members.filter((name) => !name.endsWith('.d.ts')).join('\n'));
        expect(() => verifyTarballContents('fixture.tgz', { types: './dist/index.d.ts' })).toThrow(
            'missing required path',
        );
        for (const member of [
            'tests/private.ts',
            'coverage/lcov.info',
            'node_modules/private.js',
            '.env',
            'src/private.ts',
            'scripts/private.mjs',
            '.github/private.yml',
            'README.standalone.md',
            'prompts/private.md',
            'logs/PROMPT_LOG.txt',
        ]) {
            execute.mockReturnValue([...members, `package/${member}`].join('\n'));
            expect(() => verifyTarballContents('fixture.tgz', {})).toThrow('unwanted path');
        }
    });
    it('verifies exact packed consumer manifests and generated runtime/type probes', () => {
        const root = fixture({
            dependencies: {
                '@signalsafe/owner': '^1.0.0',
                '@signalsafe/local': 'file:vendor/owner.tgz',
                unrelated: '^2.0.0',
            },
            peerDependencies: { react: '^18', 'react-dom': '^18' },
            devDependencies: {
                react: '18.3.1',
                typescript: '7.0.2',
                '@types/react': '18.3.0',
                '@types/react-dom': '18.3.0',
            },
        });
        let consumer;
        let manifest;
        const probes = [];
        execute.mockImplementation((command, args, options) => {
            if (args[0] === 'install') {
                consumer = options.cwd;
                manifest = JSON.parse(fs.readFileSync(path.join(consumer, 'package.json'), 'utf8'));
            }
            if (command === process.execPath || command === 'npx') {
                const probe = args[0].endsWith('verify-runtime.mjs')
                    ? args[0]
                    : path.join(consumer, 'consumer.ts');
                probes.push(fs.readFileSync(probe, 'utf8'));
            }
            return respond(command, args);
        });
        runSmokePackage(
            {
                runtimeChecks: [
                    { exports: ['default', 'TreeSpecDecisionView'] },
                    { subpath: './feature', exports: ['named'] },
                ],
                typecheckSubpaths: ['.', './feature'],
            },
            root,
        );
        expect(manifest.dependencies).toEqual({
            'device-fixture': expect.stringContaining('file:'),
            '@signalsafe/owner': '^1.0.0',
            '@signalsafe/local': `file:${path.join(root, 'vendor/owner.tgz')}`,
            react: '18.3.1',
            'react-dom': '^18',
        });
        expect(manifest.overrides).toEqual({ '@signalsafe/local': '$@signalsafe/local' });
        expect(manifest.devDependencies).toEqual({
            typescript: '7.0.2',
            '@types/react': '18.3.0',
            '@types/react-dom': '18.3.0',
        });
        expect(probes[0]).toContain('await import("device-fixture/feature")');
        expect(probes[0]).toContain('missing export TreeSpecDecisionView');
        expect(probes[1]).toContain('import type * as Smoke1 from "device-fixture/feature"');
        expect(fs.existsSync(consumer)).toBe(false);
    });
});
