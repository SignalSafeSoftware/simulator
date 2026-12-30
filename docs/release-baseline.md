# Simulator release baseline

[Core 0.8.0](https://www.npmjs.com/package/@signalsafe/simulator-core/v/0.8.0) was published on 2026-12-29 from [the monorepo workflow](https://github.com/SignalSafeSoftware/simulator/actions/runs/52565815446). The public archive matched the approved stage. The npm registry signature, publication attestation and signed build provenance were verified.

[Bootstrap theme 0.14.0](https://www.npmjs.com/package/@signalsafe/simulator-theme-bootstrap/v/0.14.0) was published on 2026-12-29 from [the monorepo workflow](https://github.com/SignalSafeSoftware/simulator/actions/runs/52602321190). The archive and signed build provenance matched the approved stage. The npm registry signature and publication attestation were verified.

[Simulator React 0.23.0](https://www.npmjs.com/package/@signalsafe/simulator-react/v/0.23.0) was published on 2026-12-29 from [the monorepo workflow](https://github.com/SignalSafeSoftware/simulator/actions/runs/52618300119). The archive and signed build provenance matched the approved stage. The npm registry signature and publication attestation were verified.

[Simulator Device 0.23.0](https://www.npmjs.com/package/@signalsafe/simulator-device/v/0.23.0) was published on 2026-12-29 from [the monorepo workflow](https://github.com/SignalSafeSoftware/simulator/actions/runs/52629003340). The archive and signed build provenance matched the approved stage. The npm registry signature and publication attestation were verified.

[Simulator Editor 0.2.0](https://www.npmjs.com/package/@signalsafe/simulator-editor-react/v/0.2.0) was published on 2026-12-30 from [the monorepo workflow](https://github.com/SignalSafeSoftware/simulator/actions/runs/52641914550). The archive and signed build provenance matched the approved stage. The npm registry signature and publication attestation were verified.

The [reviewed baseline](release-baseline.json) pins the published archive SHA-256 and source commit for each `@signalsafe` package. The [import revisions](../upstreams.json) identify a different point in each repository's history.

## Original publisher snapshot

On 2026-12-19 the five workspace versions matched the original publishers and npm’s `latest` tags.

| Original publisher run | Published | Patch available at the time |
| --- | --- | --- |
| [Core](https://github.com/SignalSafeSoftware/simulator-core/actions/runs/45306093648/attempts/1) | 0.7.4 | 0.7.5 |
| [Bootstrap theme](https://github.com/SignalSafeSoftware/simulator-theme-bootstrap/actions/runs/47253780803/attempts/1) | 0.13.7 | 0.13.8 |
| [React UI](https://github.com/SignalSafeSoftware/simulator-react/actions/runs/49931272768/attempts/1) | 0.22.4 | 0.22.5 |
| [Device](https://github.com/SignalSafeSoftware/simulator-device/actions/runs/49940065915/attempts/1) | 0.22.3 | 0.22.4 |
| [React editor](https://github.com/SignalSafeSoftware/simulator-editor-react/actions/runs/49946239814/attempts/1) | 0.1.6 | 0.1.7 |

These patch numbers were available at review time. Recheck npm and immutable tags before selecting a version. The standalone releases used `v<version>` in each original repository. Reserve `<package-slug>/v<version>` for a future authorized cutover.

## Coordinating a new set

1. Verify Core and the theme first. The theme tests against Device, which consumes the theme. Keep this test dependency out of the publication order and verify the complete cohort together.
2. Update the UI's exact Core pin and its development theme pin. Check the optional theme peer and the changed focus-hook and contact-form declarations against React 18 and 19.
3. Update Device's exact Core, UI and theme pins. Run `check:gallery` and `build:gallery` before packing. Verify the packaged `gallery-dist/index.html` and its assets.
4. The editor can follow the UI independently of Device. Align its development pins and verify the supported peer ranges. Exercise the existing public subpaths after the internal module moves. TreeSpec and the TreeSpec editor theme remain external.

Update the root Yarn lock with the selected manifests, verify an immutable install and test the packed versions in clean consumers. Reassess any breaking declaration change before selecting a patch.

## Reviewing the evidence

In a clean npm consumer, install the exact baseline versions with strict peers and scripts disabled. Run `npm audit signatures --json --include-attestations`. For each package, verify the npm publish and SLSA subjects against the downloaded tarball's SHA-512 and npm integrity. Check its SHA-256 against this baseline. Match the signed repository, workflow, ref, run and resolved commit to the release evidence. Check the commit against the baseline and any npm `gitHead`. Monorepo releases use `ci.yml` on protected `main`. For standalone releases check the original GitHub tag and workflow (`release.yml` for the editor and `ci.yml` for the others).

All five passed these checks with npm 11.21.2. The original workflows were active. This evidence covers past releases only. Recheck current trusted-publisher grants separately and review each new archive before publication.
