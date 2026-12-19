# Development dependencies

The monorepo root `yarn.lock` controls library development. Compatible Simulator packages resolve to local workspaces. Keep public dependency and peer ranges usable by registry consumers.

The standalone example uses `docs/examples/editor/package-lock.json` to verify published packages independently. Regenerate its lockfile from registry metadata in the example directory. Packed smoke tests also use clean npm consumers and prefer online metadata so a stale cache cannot hide newly published peer versions.
