import assert from 'node:assert/strict';

export const successor = {name: 'SignalSafeSoftware/simulator', id: 1513343448, selector: ''};
export const repo = '.';

export function archiveSeal(pkg, file) {
    assert.equal(pkg.filename, file);
    return pkg;
}

export function checkManifest(packed) {
    // Legacy npm-only build hooks stay inert. Reject any change to their commands.
    assert([undefined, 'npm run build', 'npm run build && npm run check:gallery && npm run build:gallery']
        .includes(packed.scripts.prepare), 'Unexpected prepare hook');
    assert([undefined, 'npm run check:release && npm run build',
        'node scripts/check-release.mjs && npm run typecheck && npm run lint && npm test && npm run build']
        .includes(packed.scripts.prepublishOnly), 'Unexpected prepublishOnly hook');
    assert.deepEqual(packed.publishConfig, {access: 'public'}, 'Unexpected publish configuration');
}

export function retainEvidence(directory) {
    assert.equal(directory, undefined, 'Unexpected evidence directory');
}
