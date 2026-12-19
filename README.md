# Simulator

This repository groups related packages for coordinated changes and verification. Each package keeps its public npm identity, license and independent version. TreeSpec and TreeSpec Assessment remain independent. The original repositories still own releases and Pages.

| Package | Imported version | Imported toolchain | Upstream commit |
| --- | --- | --- | --- |
| [@signalsafe/simulator-core](packages/core/) | 0.7.4 | yarn@4.19.0 | [`2c5a6449`](https://github.com/SignalSafeSoftware/simulator-core/commit/2c5a6449fc5c55ac6a0586e4cbfb74464af824a8) |
| [@signalsafe/simulator-device](packages/device/react/) | 0.22.3 | yarn@4.19.0 | [`55bf39ec`](https://github.com/SignalSafeSoftware/simulator-device/commit/55bf39ec6e0647d1d5ee871ed0c58a97f75c8668) |
| [@signalsafe/simulator-editor-react](packages/editor/react/) | 0.1.6 | npm (CI 11.21.2) | [`f2dbca7b`](https://github.com/SignalSafeSoftware/simulator-editor-react/commit/f2dbca7beed3fd34febc18eafb019cfe8da05658) |
| [@signalsafe/simulator-react](packages/ui/react/) | 0.22.4 | yarn@4.19.0 | [`2c78d652`](https://github.com/SignalSafeSoftware/simulator-react/commit/2c78d65260d32557cb874a077d44e18c939bf02f) |
| [@signalsafe/simulator-theme-bootstrap](packages/theme/bootstrap/) | 0.13.7 | npm (CI 11.21.2) | [`a07c7806`](https://github.com/SignalSafeSoftware/simulator-theme-bootstrap/commit/a07c78060d0c1f30c3beacf57e437fadc86e6d30) |

The root workspace list defines the library directories. `node scripts/workspaces.mjs` resolves their stable package names for CI, coverage and consumer checks. Package selection and proposed tags use the npm name without its scope, independent of directory depth. Keep imports on published subpaths and avoid reaching into sibling source trees.

The [editor](packages/editor/react/src/) groups components, hooks and transforms with the features that own them. The shell coordinates sections and shared contracts describe host inputs. Device composition stays separate from reusable React screens.

## Verify changes

Use a full clone. The import commit has every recorded [source commit](upstreams.json) as a parent. The audit checks the original publisher policies from those objects. A shallow checkout cannot supply that evidence.

Use Node 24 and Corepack from this directory. Yarn 4.19.0 installs every library listed in the root `package.json` from the root lockfile. The node-modules linker resolves matching sibling versions locally. Keep registry-compatible ranges in published manifests. Build the prerequisites before running an individual package’s checks.

```sh
corepack enable
yarn install --immutable --mode=skip-build
yarn build:workspaces
yarn dedupe --check
yarn npm audit --all --recursive
npm run audit:dependencies
node --test tests/audit-dependencies.test.mjs scripts/plan.test.mjs
node scripts/plan.mjs changed "$(git merge-base HEAD main)"
node scripts/plan.mjs release
```

Use a full base commit ID in place of the merge-base expression when no local main exists. With no base, the planner selects the entire family. It follows direct, transitive, test and example consumers. Shared changes select all packages.

Run library scripts with `yarn workspace @signalsafe/simulator-core typecheck` or from the owning directory with `yarn typecheck`. The root npm audit adapter uses npm 11.21.2 to check every registry version in the Yarn lock, including optional packages for other platforms. It creates its advisory inventory in a temporary directory.

The Device and Editor examples verify published packages independently of local workspace links. Install each from its own npm lock with `npm ci --ignore-scripts --engine-strict --strict-peer-deps` inside `packages/device/react/docs/examples/local-apps` and `packages/editor/react/docs/examples/editor` before testing those owners. The theme’s browser fixture uses the built Device workspace.

The theme’s c8 coverage tool still pulls in test-exclude 8.0.0. Its glob and minimatch ranges resolve to vulnerable releases. The workspace retains the prior narrow security pins on that parent only. The theme owner should remove them when the coverage tool resolves patched versions directly, then repeat both audits and the full per-file coverage checks.

The [verification workflow](.github/workflows/ci.yml) builds each supported Node lane and passes the Node 24 archives to clean React 18 and 19 consumers. It checks installed identity, exports, runtime imports and dependency resolution. It verifies the reports against [the coverage inventory](sonar-coverage.json). Main pushes and manual branch runs require a provisioned SonarCloud project, the PACKAGES_SONAR_TOKEN scan secret and a project-specific SONAR_READ_TOKEN with Browse permission. Dispatch verification on a reviewed branch before merging. Pull request runs receive no scan credentials.

## Coordinate releases

Run `node scripts/plan.mjs release simulator-core` to inspect one package or omit the name to order the family. Select all changed prerequisites explicitly for a partial release. Check recorded dependency ranges against the candidate versions. The output describes independent proposed tags and always returns `publish: false`. A matching seal identity alone cannot verify an archive.

Before switching owners, reconcile any newer upstream commits. Verify full CI, exact-revision Sonar findings, package compatibility, protections and dependency alerts. Rehearse a release with fresh versions, immutable archive digests and the intended consumers. Never republish an existing version. Replace the standalone publisher binding only after explicit approval, using a reviewed npm OIDC inventory and a protected workflow. Verify registry provenance and consumer installation before retiring any old path.

For rollback before cutover, continue on the original repositories. The original tag and release instructions apply only there. No workflow here can publish or deploy.
