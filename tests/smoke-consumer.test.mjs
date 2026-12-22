import { systemTarCommand, verifyTarballContents, runExampleChecks } from '../scripts/smoke-package-checks.mjs';
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import childProcess from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import { syncBuiltinESMExports } from 'node:module';
import {
    packageCommand,
    resolveImportSpecifier,
    createSmokeTest,
    smokeConsumerManifest,
} from '../scripts/smoke-consumer.mjs';

const root = import.meta.dirname;
const tgzPath = path.join(root, 'candidate.tgz');
const pkg = { name: '@signalsafe/fixture', version: '1.0.0' };

test('isolates the candidate and overrides only local sibling and peer archives', () => {
    const local = `file:${path.join(root, 'local.tgz')}`;
    const manifest = smokeConsumerManifest({
        root,
        tgzPath,
        pkg: {
            ...pkg,
            dependencies: {
                '@signalsafe/local': 'file:local.tgz',
                '@signalsafe/core': '^1',
                other: '^2',
            },
            peerDependencies: { react: '^18', peer: 'file:local.tgz' },
            devDependencies: {
                react: '18.3.1',
                typescript: '7.0.2',
                '@types/react': '18.3.0',
                '@types/react-dom': '18.3.0',
            },
        },
        resolveFilePeers: true,
        typecheck: true,
    });
    assert.deepEqual(manifest, {
        name: 'smoke-consumer',
        private: true,
        type: 'module',
        dependencies: {
            [pkg.name]: `file:${tgzPath}`,
            '@signalsafe/local': local,
            '@signalsafe/core': '^1',
            react: '18.3.1',
            peer: local,
        },
        overrides: { '@signalsafe/local': '$@signalsafe/local', peer: '$peer' },
        devDependencies: {
            typescript: '7.0.2',
            '@types/react': '18.3.0',
            '@types/react-dom': '18.3.0',
        },
    });
});

test('only installs compiler and React type defaults for the probes that need them', () => {
    const options = { root, tgzPath, pkg };
    assert.deepEqual(smokeConsumerManifest(options).devDependencies, {});
    const typed = { ...options, typecheck: true };
    assert.deepEqual(smokeConsumerManifest(typed).devDependencies, { typescript: '^5.4.2' });
    const react = {
        ...typed,
        pkg: { ...pkg, peerDependencies: { react: '^18' } },
    };
    assert.equal(smokeConsumerManifest(react).dependencies.react, '^18');
    assert.deepEqual(smokeConsumerManifest(react).devDependencies, {
        typescript: '^5.4.2',
        '@types/react': '^18.2.66',
        '@types/react-dom': '^18.2.22',
    });
});

test('resolves platform tools and public specifiers', () => {
    assert.equal(packageCommand('win32'), 'npm.cmd');
    assert.equal(packageCommand('linux'), 'npm');
    assert.equal(packageCommand(), process.platform === 'win32' ? 'npm.cmd' : 'npm');
    assert.equal(resolveImportSpecifier('owner'), 'owner');
    assert.equal(resolveImportSpecifier('owner', ''), 'owner');
    assert.equal(resolveImportSpecifier('owner', '.'), 'owner');
    assert.equal(resolveImportSpecifier('owner', './feature'), 'owner/feature');
    assert.equal(resolveImportSpecifier('owner', 'feature'), 'owner/feature');
});

function fixture(t, execute, checks = {}) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'smoke-test-'));
    t.after(() => {
        t.mock.restoreAll();
        syncBuiltinESMExports();
        fs.rmSync(dir, { recursive: true, force: true });
    });
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(pkg));
    t.mock.method(childProcess, 'execFileSync', execute);
    syncBuiltinESMExports();
    const run = createSmokeTest(dir, {
        verifyTarballContents(file, candidate) {
            assert.equal(path.basename(file), 'fixture.tgz');
            assert.deepEqual(candidate, pkg);
        },
        ...checks,
    });
    return { dir, run };
}

test('builds without path aliases, normalizes output, then runs installed probes and examples', (t) => {
    const calls = [];
    let consumer;
    const { dir, run } = fixture(
        t,
        (command, args, { cwd }) => {
            calls.push(args);
            if (args[0] === 'exec' && args[2] === 'tsc') {
                assert.deepEqual(JSON.parse(fs.readFileSync(args[4], 'utf8')), {
                    extends: './tsconfig.build.json',
                    compilerOptions: { paths: {} },
                });
            }
            if (args[0] === 'pack') return '  fixture.tgz\n';
            if (args[0] === 'install') consumer = cwd;
            if (command === process.execPath) {
                assert.equal(cwd, consumer);
                if (args[0].endsWith('verify-runtime.mjs')) {
                    assert.match(fs.readFileSync(args[0], 'utf8'), /missing export default/);
                } else {
                    assert.deepEqual(args, [
                        path.join(consumer, 'node_modules/typescript/bin/tsc'),
                        '-p',
                        'tsconfig.json',
                    ]);
                    assert.match(
                        fs.readFileSync(path.join(consumer, 'consumer.ts'), 'utf8'),
                        /fixture\/feature/,
                    );
                }
            }
        },
        {
            runExampleChecks(source, installed, examples) {
                assert.equal(source, dir);
                assert.equal(installed, consumer);
                assert.deepEqual(examples, ['first.ts']);
                calls.push(['examples']);
            },
        },
    );
    fs.writeFileSync(path.join(dir, 'tsconfig.build.json'), '{}');
    fs.mkdirSync(path.join(dir, 'dist'));
    const output = path.join(dir, 'dist/value.js');
    fs.writeFileSync(output, "import './value';");
    run({
        runtimeChecks: [{ exports: ['default'] }, { subpath: './feature', exports: [] }],
        typecheckSubpaths: ['.', './feature'],
        examples: ['first.ts'],
    });
    assert.equal(fs.readFileSync(output, 'utf8'), "import './value.js';");
    assert.deepEqual(calls[0], ['run', 'build']);
    assert.equal(calls.length, 8);
    assert.ok(calls.some(([name, ...args]) => name === 'audit' && args.includes('--audit-level=info')));
    assert.deepEqual(calls.at(-1), ['examples']);
    assert.equal(fs.existsSync(consumer), false);
    assert.equal(fs.existsSync(path.join(dir, '.smoke-tsconfig.build.json')), false);
});

test('preserves optional normalization and cleans isolated config after compiler failure', (t) => {
    const calls = [];
    let fail = false;
    const { dir, run } = fixture(t, (_, args) => {
        if (args[0] === 'pack') return 'fixture.tgz';
        if (args[0] === 'exec' && fail) throw new Error('compiler failed');
        calls.push(args);
    });
    fs.writeFileSync(path.join(dir, 'tsconfig.build.json'), '{}');
    fs.mkdirSync(path.join(dir, 'scripts'));
    const script = path.join(dir, 'scripts/fix-node-esm-relative-imports.ts');
    fs.writeFileSync(script, '');
    run({});
    assert.deepEqual(calls[2], ['exec', '--', 'tsx', script, 'dist']);
    fail = true;
    assert.throws(() => run({}), /compiler failed/);
    assert.equal(fs.existsSync(path.join(dir, '.smoke-tsconfig.build.json')), false);
});

test('fails when a required build output directory is absent', (t) => {
    const { dir, run } = fixture(t, () => {}, { requireDist: true });
    fs.writeFileSync(path.join(dir, 'tsconfig.build.json'), '{}');
    assert.throws(() => run({}), /real dist/);
});

test('cleans temporary directories on malformed pack output and failed installation', (t) => {
    let pack, consumer;
    const { run } = fixture(t, (_, args, options) => {
        if (args[0] === 'pack') {
            const first = !pack;
            pack = args[3];
            return first ? '' : 'fixture.tgz';
        }
        if (args[0] === 'install') {
            consumer = options.cwd;
            throw new Error('install failed');
        }
    });
    assert.throws(() => run({}), /npm pack did not return a tarball name/);
    assert.equal(fs.existsSync(pack), false);
    assert.throws(() => run({}), /install failed/);
    assert.equal(fs.existsSync(consumer), false);
    assert.equal(fs.existsSync(pack), false);
});

test('requires declared archive paths, excludes private files and runs installed examples', (t) => {
    const calls = [];
    let listing = ['package/package.json', 'package/README.md', 'package/LICENSE',
        'package/dist/index.js', 'package/dist/index.d.ts'];
    const { dir } = fixture(t, (command, args) => {
        calls.push([command, args]);
        return listing.join('\n');
    });
    assert.equal(systemTarCommand('win32'), String.raw`C:\Windows\System32\tar.exe`);
    assert.equal(systemTarCommand('linux'), '/usr/bin/tar');
    const entry = { import: './dist/index.js', types: './dist/index.d.ts' };
    verifyTarballContents('fixture.tgz', {
        main: entry.import, types: entry.types,
        exports: { '.': entry, './string': entry.import, './null': null, './empty': {} },
    });
    assert.deepEqual(calls[0], [systemTarCommand(), ['-tf', 'fixture.tgz']]);
    verifyTarballContents('fixture.tgz', {});
    listing.pop();
    assert.throws(() => verifyTarballContents('fixture.tgz', { types: entry.types }), /missing required path/);
    for (const member of [
        'tests/private.ts', 'coverage/lcov.info', 'node_modules/private.js', '.env', 'src/private.ts',
        'scripts/private.mjs', '.github/private.yml', 'README.standalone.md', 'prompts/private.md', 'logs/PROMPT_LOG.txt',
    ]) {
        listing.push('package/' + member);
        assert.throws(() => verifyTarballContents('fixture.tgz', {}), /unwanted path/);
        listing.pop();
    }
    fs.mkdirSync(path.join(dir, 'docs/examples'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'docs/examples/example.ts'), 'export {};');
    runExampleChecks(dir, dir, ['example.ts']);
    assert.equal(calls.at(-2)[1][1], '-p');
    assert.equal(calls.at(-1)[1][0], path.join(dir, 'examples-dist/example.js'));
});
