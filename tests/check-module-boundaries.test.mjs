import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';

const script = resolve('scripts/check-module-boundaries.mjs');

function check(t, owner, files, expectFailure = false) {
    const cwd = mkdtempSync(join(tmpdir(), 'module-boundaries-'));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    writeFileSync(join(cwd, 'package.json'), JSON.stringify({ name: '@signalsafe/' + owner }));
    for (const [file, source] of Object.entries(files)) {
        const path = join(cwd, 'src', file);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, source);
    }
    const result = spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' });
    assert.equal(result.status, expectFailure ? 1 : 0, result.stderr);
    return expectFailure ? result.stderr : result.stdout;
}

test('checks owner imports, declaration files, barrels and loose UI modules', (t) => {
    const errors = check(t, 'simulator-react', {
        'index.ts': 'export const value = 1;',
        'apps/loose.tsx': "import '../index.js';",
        'components/loose.ts': "import '@signalsafe/simulator-react';",
        'contract.d.ts': "export type { X } from 'external';",
        'view.tsx': "import '@signalsafe/simulator-react/view'; import './missing.js';",
        'ignored.js': "import './missing';",
        'ignored.jsx': "import './missing';",
        'ignored.mjs': "import './missing';",
    }, true);
    assert.match(errors, /index.ts: internal barrel files/);
    assert.match(errors, /loose.tsx: do not import the public package entry/);
    assert.match(errors, /contract.d.ts: .*forwarding exports/);
    assert.match(errors, /unresolved source import .\/missing.js/);
    assert.equal(errors.match(/owners directly/g).length, 2);
    assert.equal(errors.match(/feature directory/g).length, 2);
    assert.doesNotMatch(errors, /ignored/);
});

test('rejects explicit forwarding but permits locally owned exports', (t) => {
    const samples = [
        "export * from './owner.js';",
        "export * as namespace from './owner.js';",
        "export type * from './owner.js';",
        "export type * as namespace from './owner.js';",
        "export { x } from './owner.js';",
        "export { x as renamed } from './owner.js';",
        "export type { X } from './owner.js';",
        'export\n{\n x, type X\n}\nfrom\n"./owner.js";',
        "export {} from './owner.js';",
        "export/* annotation */ { x } from './owner.js';",
        "// export * from './owner.js';",
    ];
    const errors = check(t, 'simulator-react', {
        'owner.ts': "/* export * from './owner.js'; */ export const x = 1;",
        'local.ts': "import { x } from './owner.js'; export { x };",
        'text.ts': "export const text = 'from owner';",
        'noFrom.ts': "export * as namespace './owner.js';",
        'substring.ts': "reexport { x } from './owner.js';",
        'empty.ts': "export { x } from '';",
        ...Object.fromEntries(samples.map((text, i) => [`bad${i}.tsx`, text])),
    }, true);
    assert.deepEqual(errors.trim().split('\n').sort(), samples.map((_, i) =>
        `bad${i}.tsx: import from the owning module instead of forwarding exports`,
    ).sort());
});

test('core rejects UI dependencies, including dynamic and type-only imports', (t) => {
    const errors = check(t, 'simulator-core', {
        'model.ts': "import type { ReactNode } from 'react'; import('@signalsafe/simulator-device/phone');",
        'wire.ts': "import '@signalsafe/tree-spec'; import 'zod';",
    }, true);
    assert.equal(errors.match(/outside the headless core/g).length, 2);
    assert.doesNotMatch(errors, /wire.ts/);
});

test('editor shell composes features with direct imports and no reverse dependency', (t) => {
    const result = check(t, 'simulator-editor-react', {
        'shell/Editor.tsx': "import '../email/Body.js'; import './State'; import 'react';",
        'shell/State.ts': "import './Editor'; /* fetch('ignored') */",
        'email/Body.tsx': "import '@signalsafe/simulator-device-tools'; import '../shells/data';",
        'shells/data.ts': 'export const value = 1;',
        'README.md': 'Documentation',
    });
    assert.match(result, /4 source modules/);
});

test('editor rejects host behavior, runtime imports and misplaced modules', (t) => {
    const errors = check(t, 'simulator-editor-react', {
        'loose.ts': "import '@signalsafe/simulator-device';",
        'loose.tsx': "import('@signalsafe/simulator-device/phone');",
        'mail/Body.tsx': "import '../mail/../shell/Editor.js';",
        'shell/Editor.tsx': 'localStorage.getItem("x");',
        'shells/Feature.ts': "import '../shell/Editor';",
        'media/Api.ts': "fetch('url');",
        'hooks/Host.ts': "import '@shared/host';",
    }, true);
    assert.equal(errors.match(/feature directory/g).length, 2);
    assert.equal(errors.match(/inject the device preview/g).length, 2);
    assert.equal(errors.match(/must not depend on the shell/g).length, 2);
    assert.equal(errors.match(/host imports, HTTP and persistence/g).length, 3);
    assert.doesNotMatch(errors, /unresolved/);
});
