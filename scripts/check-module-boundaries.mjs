import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';

// Each package runs this command in its own workspace, regardless of nesting.
const packageName = JSON.parse(readFileSync('package.json', 'utf8')).name;
const editor = packageName === '@signalsafe/simulator-editor-react';
const sourceRoot = resolve('src');
const files = readdirSync(sourceRoot, { recursive: true }).filter((file) => /\.tsx?$/.test(file));
const sources = new Set(files.map((file) => join(sourceRoot, file)));
const failures = [];
const forwarding = [
    /\bexport\s+(?:type\s+)?\*(?:\s+as\s+\w+)?\s+from\s+['"][^'"]+['"]/,
    /\bexport\s+(?:type\s+)?\{[^}]*\}\s+from\s+['"][^'"]+['"]/,
];
const imports = /\b(?:from\s*|import\s*\(\s*|import\s*)['"]([^'"]+)['"]/g;

function checkImport(file, specifier) {
    if (specifier === packageName || specifier.startsWith(`${packageName}/`)) {
        failures.push(`${file}: package internals must import their owners directly`);
    }
    if (editor && /^@signalsafe\/simulator-device(?:\/|$)/.test(specifier)) {
        failures.push(`${file}: inject the device preview through the host`);
    }
    if (packageName === '@signalsafe/simulator-core' &&
        /^(?:react|react-dom|lucide-react|@angular|@signalsafe\/simulator-[^/]+)(?:\/|$)/.test(specifier)) {
        failures.push(`${file}: keep UI dependencies outside the headless core`);
    }
    if (!specifier.startsWith('.')) return;
    const target = resolve(sourceRoot, dirname(file), specifier).replace(/\.js$/, '');
    const resolved = [target, `${target}.ts`, `${target}.tsx`].find((path) => sources.has(path));
    if (!resolved) failures.push(`${file}: unresolved source import ${specifier}`);
    if (resolved === join(sourceRoot, 'index.ts')) {
        failures.push(`${file}: do not import the public package entry from inside the package`);
    }
    if (editor && !file.startsWith('shell/') && target.startsWith(join(sourceRoot, 'shell') + sep)) {
        failures.push(`${file}: editor features must not depend on the shell`);
    }
}

for (const path of files) {
    const file = path.split(sep).join('/');
    const text = readFileSync(join(sourceRoot, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    if (editor && /@shared\/|DeliveryPlus|PhoneMe|\bfetch\s*\(|\blocalStorage\b/.test(text)) {
        failures.push(`${file}: host imports, HTTP and persistence belong outside the editor package`);
    }
    if (forwarding.some((pattern) => pattern.test(text))) {
        failures.push(`${file}: import from the owning module instead of forwarding exports`);
    }
    if (/(?:^|\/)index\.tsx?$/.test(file)) {
        failures.push(`${file}: internal barrel files are not allowed`);
    }
    if ((editor && !file.includes('/')) ||
        (packageName === '@signalsafe/simulator-react' && /^(?:apps|components)\/[^/]+$/.test(file))) {
        failures.push(`${file}: place app or UI modules in their feature directory`);
    }
    for (const [, specifier] of text.matchAll(imports)) checkImport(file, specifier);
}
if (failures.length) {
    console.error(failures.join('\n'));
    process.exitCode = 1;
} else {
    console.log(`Module boundaries: ${files.length} source modules verified in ${packageName}.`);
}
