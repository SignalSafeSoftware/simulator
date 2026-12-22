import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSync, Visitor } from 'vite';

export function checkDependencies(root: URL) {
    const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
    const allowed = new Set([
        pkg.name,
        ...Object.keys(pkg.dependencies ?? {}),
        ...Object.keys(pkg.peerDependencies ?? {}),
    ]);
    for (const name of ['bootstrap', 'react-bootstrap']) {
        assert.ok(!allowed.has(name), `${pkg.name} must not depend on ${name}`);
    }
    const dist = fileURLToPath(new URL('dist/', root));
    const files = readdirSync(dist, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.js'));
    assert.ok(files.length, `Empty distribution at ${dist}`);
    for (const name of files) {
        const path = join(dist, name);
        const check = (specifier: string) => {
            if (specifier.startsWith('.') || specifier.startsWith('node:')) return;
            const count = specifier.startsWith('@') ? 2 : 1;
            const dependency = specifier.split('/').slice(0, count).join('/');
            assert.ok(allowed.has(dependency), `${path} imports undeclared ${dependency}`);
        };
        const { program, errors } = parseSync(path, readFileSync(path, 'utf8'));
        assert.deepEqual(errors, [], path);
        new Visitor({
            ImportDeclaration: (node) => check(node.source.value),
            ExportAllDeclaration: (node) => check(node.source.value),
            ExportNamedDeclaration(node) {
                if (node.source) check(node.source.value);
            },
            ImportExpression(node) {
                assert.ok(node.source.type === 'Literal' && typeof node.source.value === 'string',
                    `Expected a static import target in ${path}`);
                check(node.source.value);
            },
        }).visit(program);
    }
}
