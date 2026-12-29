#!/usr/bin/env bash
# Exercise normal npm resolution without workspaces, aliases or dependency overrides.
set -euo pipefail
candidate=$(cd "${1:?provide a directory of per-package archives}" && pwd)
react=${2:?provide a supported React version}
consumer=$(mktemp -d)
trap 'rm -rf "$consumer"' EXIT
for folder in "$candidate"/*; do
  (cd "$folder" && shasum -a 256 -c SHA256SUMS)
done
export PACKAGE_ROOT=$PWD CANDIDATE_ROOT=$candidate
locations=$(node scripts/workspaces.mjs)
export WORKSPACE_PATHS=$locations
cd "$consumer"
echo '{"private":true,"type":"module"}' > package.json
# Exercise intrinsic element refs against each actual consumer type definition.
set -- "$candidate"/*/*.tgz "react@$react" "react-dom@$react"
if [[ -d "$candidate/simulator-react" ]]; then
  case "$react" in
    18.*) set -- "$@" @types/react@18.3.3 ;;
    19.*) set -- "$@" @types/react@19.3.4 ;;
    *) echo "Unsupported React peer $react" >&2; exit 1 ;;
  esac
fi
npm install --no-audit --strict-peer-deps --engine-strict --ignore-scripts --no-fund "$@"
npm ls --all > graph.txt
npm audit --audit-level=info --include=peer --include=optional --include=dev
node --input-type=module <<'NODE'
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const manifest = JSON.parse(readFileSync('package.json'));
const lock = JSON.parse(readFileSync('package-lock.json'));
const root = process.env.PACKAGE_ROOT;
const locations = JSON.parse(process.env.WORKSPACE_PATHS);
const owners = Object.keys(locations);
const selected = JSON.parse(process.env.PACKAGES ?? JSON.stringify(owners));
assert.ok(selected.length && selected.every(name => owners.includes(name)));
const expected = selected.map(name => '@signalsafe/' + name).sort();
const actual = Object.keys(manifest.dependencies).filter(key => manifest.dependencies[key].startsWith('file:'));
assert.deepEqual(actual.sort(), expected);
for (const [name, spec] of Object.entries(manifest.dependencies)) {
  if (!spec.startsWith('file:')) continue;
  const paths = Object.keys(lock.packages).filter(path => path.endsWith('node_modules/' + name));
  assert.deepEqual(paths, ['node_modules/' + name], name);
  assert.match(lock.packages[paths[0]].resolved, /^file:/);
  const pkg = JSON.parse(readFileSync(paths[0] + '/package.json'));
  assert.equal(pkg.name, name);
  const slug = name.split('/')[1];
  const source = JSON.parse(readFileSync(root + '/' + locations[slug] + '/package.json'));
  assert.equal(pkg.version, source.version);
  const file = join(process.env.CANDIDATE_ROOT, slug, 'signalsafe-' + slug + '-' + source.version + '.tgz');
  const integrity = 'sha512-' + createHash('sha512').update(readFileSync(file)).digest('base64');
  assert.equal(lock.packages[paths[0]].integrity, integrity, 'Unexpected installed archive for ' + name);
  assert.deepEqual(pkg.exports, source.exports);
  for (const entry of Object.keys(pkg.exports)) {
    const path = name + entry.slice(1);
    const target = fileURLToPath(import.meta.resolve(path));
    assert.ok(readFileSync(target).length, path);
    if (/\.[cm]?js$/.test(target)) await import(path);
  }
  console.log(name, pkg.version, 'verified in a clean consumer');
}
NODE

if [[ -d "$candidate/simulator-react" ]]; then
  cat > history-focus.tsx <<'TSX'
import { usePhoneHistoryFocus } from '@signalsafe/simulator-react/views/phone/usePhoneHistoryFocus';
export function History() {
  const { rootRef, titleRef } = usePhoneHistoryFocus(null);
  return <div ref={rootRef}><h1 ref={titleRef}>History</h1></div>;
}
TSX
  "$PACKAGE_ROOT/node_modules/.bin/tsc" --noEmit --strict --jsx react-jsx --module nodenext --target es2022 history-focus.tsx
fi
