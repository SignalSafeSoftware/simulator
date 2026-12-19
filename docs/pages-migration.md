# Simulator Pages handoff

The two original repositories still serve the public demos. Keep both URLs and
their HTTPS settings. Core, React UI and the Bootstrap theme link to the Device
demo and have no Pages sites of their own. The packaged Device gallery
(`gallery-dist`) is separate from the live demo.

| Public URL | Production owner | Staging source |
| --- | --- | --- |
| [Device](https://signalsafesoftware.github.io/simulator-device/) | [demo-pages.yml](https://github.com/SignalSafeSoftware/simulator-device/blob/908e277c9cb686fa1911260ab5262338a417f374/.github/workflows/demo-pages.yml) deploys `docs/examples/local-apps/dist` on manual dispatch from main | [Local apps](../packages/device/react/docs/examples/local-apps/) |
| [Editor](https://signalsafesoftware.github.io/simulator-editor-react/) | [gh-pages branch root](https://github.com/SignalSafeSoftware/simulator-editor-react/tree/95f4c39c18b9582d7da440fb66d9ab819fc60aa4) contains the static build, `.nojekyll` and [provenance](https://signalsafesoftware.github.io/simulator-editor-react/provenance.json). The source workflow `example.yml` only tests. | [Editor example](../packages/editor/react/docs/examples/editor/) |

## Rehearse without deploying

Run from the root with Node 24 and npm 11.21.2. The two standalone examples
install published packages from their own locks. Run the [packed release checks](release-baseline.md)
separately for candidate packages.

```sh
set -e
for example in packages/device/react/docs/examples/local-apps packages/editor/react/docs/examples/editor
do
  (
    cd "$example"
    npm ci --engine-strict --strict-peer-deps --ignore-scripts
    node node_modules/@playwright/test/cli.js install chromium
    if [ "$example" = packages/editor/react/docs/examples/editor ]
    then
      export PAGES_BASE=/simulator-editor-react/
    fi
    npm run test:browser
  )
done
```

Each suite builds its own `dist/` before previewing. Device uses relative
assets under `/simulator-device/`. Editor needs its trailing-slash base during
both build and preview. Serve each output at its URL path with no fallback to
the site root. Check HTTP status and content for all files, including split
chunks, photos and icon fonts. Verify demo reset, editor navigation and preview.

On 2026-12-19, at staging revision `2ad7d67`, all 16 Device and 5 Editor browser
tests passed. All 11 Device and 17 Editor files loaded from local static hosting.
Both live pages and their four direct asset links returned HTTP 200. The builds
differ from production. Both Vite configurations changed chunking and the Editor
example moved from React 18.3.1 to 19.3.1. Both builds reported Rolldown warnings
about `"use client"` in `lucide-react` 1.93.0. These browser checks cover the
client-only demos.

## Phase 4E switch and rollback

1. Obtain separate Pages approval. Recheck the current deployment, source,
   public URL and serving mode for each site. Save each last good static tree,
   source revision and digest before switching. The observed baselines were
   [Device 908e277c](https://github.com/SignalSafeSoftware/simulator-device/actions/runs/49942821503)
   and [Editor 95f4c39c](https://github.com/SignalSafeSoftware/simulator-editor-react/actions/runs/49949555241)
   built from Editor source `d8bfc1f9`.
2. Keep each original repository as the serving endpoint. Review the exact
   approved build and digest for one site at a time. Transfer only public
   static files from the verified revision. Regenerate Editor provenance for
   the actual source and dependencies and retain `.nojekyll`. Keep the
   production write step in the owning repository, with a single approved
   writer per site. Staging requires no deployment credentials.
3. Recheck the public URL, assets and browser flows before proceeding to the
   other site. On failure, stop the handoff. Redeploy the retained Device
   artifact through its original Pages owner or restore the saved Editor
   branch tree in a new commit, including its matching provenance. Verify the
   restored site and keep npm publishing independent throughout.
