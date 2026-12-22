import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { runSmokePackage } from '../scripts/smoke-package-lib.mjs';

vi.mock('node:child_process', () => ({ execFileSync: vi.fn() }));
const execute = vi.mocked(execFileSync);
const roots = [];
const members = [
    'package/package.json',
    'package/README.md',
    'package/LICENSE',
    'package/dist/index.js',
    'package/dist/index.d.ts',
];
function fixture(pkg = {}) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'react-tooling-'));
    roots.push(root);
    fs.writeFileSync(
        path.join(root, 'package.json'),
        JSON.stringify({ name: 'core-fixture', version: '1.0.0', ...pkg }),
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
    if (args[0] === 'pack') return '\n  core-fixture-1.0.0.tgz  \n';
    return '';
}

describe('standalone package tooling', () => {
    it('verifies exact packed consumer manifests and generated runtime/type probes', () => {
        const root = fixture({
            dependencies: {
                '@signalsafe/owner': '^1.0.0',
                '@signalsafe/local': 'file:vendor/owner.tgz',
                unrelated: '^2.0.0',
            },
            peerDependencies: {
                react: '^18',
                'react-dom': '^18',
                'local-peer': 'file:vendor/peer.tgz',
            },
            devDependencies: {
                react: '18.3.1',
                typescript: '7.0.2',
                '@types/react': '18.3.0',
                '@types/react-dom': '18.3.0',
            },
        });
        fs.mkdirSync(path.join(root, 'docs/examples'), { recursive: true });
        fs.writeFileSync(path.join(root, 'docs/examples/first.ts'), 'export const first = 1;');
        fs.writeFileSync(path.join(root, 'docs/examples/second.ts'), 'export const second = 2;');
        let consumer;
        let manifest;
        const probes = [];
        execute.mockImplementation((command, args, options) => {
            if (args[0] === 'install') {
                consumer = options.cwd;
                manifest = JSON.parse(fs.readFileSync(path.join(consumer, 'package.json'), 'utf8'));
            }
            if (command === process.execPath) {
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
                    { exports: ['default', 'SimulatorWithSession'] },
                    { subpath: './feature', exports: ['named'] },
                ],
                typecheckSubpaths: ['.', './feature'],
                examples: ['first.ts', 'second.ts'],
            },
            root,
        );
        expect(manifest.dependencies).toEqual({
            'core-fixture': expect.stringContaining('file:'),
            '@signalsafe/owner': '^1.0.0',
            '@signalsafe/local': `file:${path.join(root, 'vendor/owner.tgz')}`,
            react: '18.3.1',
            'react-dom': '^18',
            'local-peer': `file:${path.join(root, 'vendor/peer.tgz')}`,
        });
        expect(manifest.overrides).toEqual({
            '@signalsafe/local': '$@signalsafe/local',
            'local-peer': '$local-peer',
        });
        expect(execute).toHaveBeenCalledWith(
            process.execPath,
            [path.join(consumer, 'examples-dist/first.js')],
            expect.objectContaining({ cwd: consumer }),
        );
        expect(execute).toHaveBeenCalledWith(
            process.execPath,
            [path.join(consumer, 'examples-dist/second.js')],
            expect.objectContaining({ cwd: consumer }),
        );
        expect(manifest.devDependencies).toEqual({
            typescript: '7.0.2',
            '@types/react': '18.3.0',
            '@types/react-dom': '18.3.0',
        });
        expect(probes[0]).toContain('await import("core-fixture/feature")');
        expect(probes[0]).toContain('missing export SimulatorWithSession');
        expect(probes[1]).toContain('import type * as Smoke1 from "core-fixture/feature"');
        expect(execute).toHaveBeenCalledWith(
            process.execPath,
            [path.join(consumer, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.json'],
            expect.objectContaining({ cwd: consumer }),
        );
        expect(fs.existsSync(consumer)).toBe(false);
    });
});
