# Releasing `@signalsafe/simulator-editor-react`

The [Simulator workflow](https://github.com/SignalSafeSoftware/simulator/blob/main/.github/workflows/ci.yml) uses Yarn 4 and GitHub Actions OIDC. The [npm environment](https://github.com/SignalSafeSoftware/simulator/blob/main/.github/stage-policy.json) permits staging only.

For a stable release, verify the package and consumers, merge the reviewed change and use the `release:stable` label. The owner must authorize the exact version and protected main revision before dispatch. Verify the staged archive and signed provenance before separate approval in npm. After publication, verify registry signatures and the published archive before updating the [release baseline](https://github.com/SignalSafeSoftware/simulator/blob/main/docs/release-baseline.md).
