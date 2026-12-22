import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fixNodeEsmRelativeImports } from './node-esm.mjs';

function consumerRange(root, range) {
    return range.startsWith('file:') ? `file:${path.resolve(root, range.slice(5))}` : range;
}

function consumerDependencies(pkg, root, tgzPath, resolveFilePeers) {
    const dependencies = { [pkg.name]: `file:${tgzPath}` };
    for (const [name, range] of Object.entries(pkg.dependencies ?? {})) {
        if (name.startsWith('@signalsafe/')) dependencies[name] = consumerRange(root, range);
    }
    for (const [name, fallback] of Object.entries(pkg.peerDependencies ?? {})) {
        const range = pkg.devDependencies?.[name] || fallback;
        dependencies[name] = resolveFilePeers ? consumerRange(root, range) : range;
    }
    return dependencies;
}

// Use the candidate archive and the package's own peer selections in a clean consumer.
export function smokeConsumerManifest({ pkg, root, tgzPath, resolveFilePeers, typecheck }) {
    const dependencies = consumerDependencies(pkg, root, tgzPath, resolveFilePeers);
    const overrides = {};
    for (const [name, range] of Object.entries(dependencies)) {
        if (name !== pkg.name && range.startsWith('file:')) overrides[name] = `$${name}`;
    }

    const devDependencies = {};
    if (typecheck) {
        devDependencies.typescript = pkg.devDependencies?.typescript || '^5.4.2';
        if (pkg.peerDependencies?.react) {
            devDependencies['@types/react'] = pkg.devDependencies?.['@types/react'] || '^18.2.66';
            devDependencies['@types/react-dom'] =
                pkg.devDependencies?.['@types/react-dom'] || '^18.2.22';
        }
    }

    return {
        name: 'smoke-consumer',
        private: true,
        type: 'module',
        dependencies,
        overrides,
        devDependencies,
    };
}

export function packageCommand(platform = process.platform) {
    return platform === 'win32' ? 'npm.cmd' : 'npm';
}

function buildStandalone(root, npm, requireDist) {
    const options = { cwd: root, stdio: 'inherit' };
    execFileSync(npm, ['run', 'build'], options);
    if (!fs.existsSync(path.join(root, 'tsconfig.build.json'))) return;

    const config = path.join(root, '.smoke-tsconfig.build.json');
    fs.writeFileSync(
        config,
        JSON.stringify({ extends: './tsconfig.build.json', compilerOptions: { paths: {} } }),
    );
    try {
        execFileSync(npm, ['exec', '--', 'tsc', '-p', config], options);
        fixNodeEsmRelativeImports(path.join(root, 'dist'), { allowMissing: !requireDist });
        const script = path.join(root, 'scripts/fix-node-esm-relative-imports.ts');
        if (!requireDist && fs.existsSync(script)) {
            execFileSync(npm, ['exec', '--', 'tsx', script, 'dist'], options);
        }
    } finally {
        fs.unlinkSync(config);
    }
}

export function createSmokeTest(packageRoot, checks) {
    return function runSmokePackage(config, root = packageRoot) {
        const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
        const npm = packageCommand();
        buildStandalone(root, npm, checks.requireDist);
        const packDir = fs.mkdtempSync(path.join(os.tmpdir(), 'smoke-pack-'));
        let consumerDir;
        try {
            const output = execFileSync(
                npm,
                ['pack', '--ignore-scripts', '--pack-destination', packDir],
                { cwd: root, encoding: 'utf8' },
            );
            const name = output
                .trim()
                .split('\n')
                .map((line) => line.trim())
                .findLast(Boolean);
            if (!name) throw new Error('npm pack did not return a tarball name');
            const tgzPath = path.join(packDir, name);
            checks.verifyTarballContents(tgzPath, pkg);
            consumerDir = fs.mkdtempSync(path.join(os.tmpdir(), 'smoke-consumer-'));
            const manifest = smokeConsumerManifest({
                pkg,
                root,
                tgzPath,
                resolveFilePeers: checks.resolveFilePeers,
                typecheck: config.typecheckSubpaths?.length,
            });
            fs.writeFileSync(
                path.join(consumerDir, 'package.json'),
                `${JSON.stringify(manifest, null, 2)}\n`,
            );
            execFileSync(npm, ['install', '--ignore-scripts', '--no-fund', '--no-audit'], {
                cwd: consumerDir,
                stdio: 'inherit',
            });
            execFileSync(
                npm,
                ['audit', '--package-lock-only', '--include=dev', '--include=optional', '--include=peer', '--audit-level=info'],
                { cwd: consumerDir, stdio: 'inherit' },
            );
            if (config.runtimeChecks?.length)
                runRuntimeChecks(consumerDir, pkg.name, config.runtimeChecks);
            if (config.typecheckSubpaths?.length)
                runTypeChecks(consumerDir, pkg.name, config.typecheckSubpaths);
            if (config.examples?.length && checks.runExampleChecks)
                checks.runExampleChecks(root, consumerDir, config.examples);
            console.log(`smoke-package: OK (${pkg.name}@${pkg.version})`);
        } finally {
            fs.rmSync(packDir, { recursive: true, force: true });
            if (consumerDir) fs.rmSync(consumerDir, { recursive: true, force: true });
        }
    };
}

export function resolveImportSpecifier(packageName, subpath = '.') {
    if (!subpath || subpath === '.') {
        return packageName;
    }
    return `${packageName}/${subpath.replace(/^\.\//, '')}`;
}

function runRuntimeChecks(consumerDir, packageName, runtimeChecks) {
    const lines = ['import assert from "node:assert";', ''];
    runtimeChecks.forEach((check, index) => {
        const spec = resolveImportSpecifier(packageName, check.subpath);
        const alias = `mod${index}`;
        lines.push(`const ${alias} = await import(${JSON.stringify(spec)});`);
        for (const exportName of check.exports) {
            const message = JSON.stringify(`missing export ${exportName} from ${spec}`);
            lines.push(`assert.ok(typeof ${alias}.${exportName} !== "undefined", ${message});`);
        }
        lines.push('');
    });
    lines.push('console.log("runtime import checks OK");');

    const verifyPath = path.join(consumerDir, 'verify-runtime.mjs');
    fs.writeFileSync(verifyPath, lines.join('\n'));
    execFileSync(process.execPath, [verifyPath], { cwd: consumerDir, stdio: 'inherit' });
}

function runTypeChecks(consumerDir, packageName, subpaths) {
    const importLines = subpaths.map((subpath, index) => {
        const spec = resolveImportSpecifier(packageName, subpath);
        return `import type * as Smoke${index} from ${JSON.stringify(spec)};`;
    });

    fs.writeFileSync(
        path.join(consumerDir, 'consumer.ts'),
        `${importLines.join('\n')}\nexport {};\n`,
    );
    fs.writeFileSync(
        path.join(consumerDir, 'tsconfig.json'),
        `${JSON.stringify(
            {
                compilerOptions: {
                    module: 'NodeNext',
                    moduleResolution: 'NodeNext',
                    strict: true,
                    noEmit: true,
                    skipLibCheck: true,
                },
                include: ['consumer.ts'],
            },
            null,
            2,
        )}\n`,
    );

    const compiler = path.join(consumerDir, 'node_modules/typescript/bin/tsc');
    execFileSync(process.execPath, [compiler, '-p', 'tsconfig.json'], {
        cwd: consumerDir,
        stdio: 'inherit',
    });
    console.log('type declaration checks OK');
}
