# Dependency maintenance

The initial repository setup retained the app's existing dependency versions. A clean npm ci, type checks, logic tests and web export were validated.

npm audit during setup reported 28 dependency advisories, comprising 22 moderate and 6 high findings. There were no critical findings. The high findings involved the Expo CLI / Expo and Expo Router dependency trees, including decode-uri-component, query-string and zod. Counts reflect affected packages and may include the same underlying advisory at multiple dependency levels.

The suggested fixes included major Expo or Expo Router changes. They were not applied during repository preparation because they require compatibility and device testing. Do not run npm audit fix --force without reviewing the proposed dependency changes.

To investigate current findings, run npm audit and review each advisory, its dependency path and whether the affected code is reachable in the shipped app or only in development. Upgrade Expo dependencies together according to their SDK compatibility requirements, then rerun the checks in CONTRIBUTING.md and verify the native app.

The CI workflow checks correctness and buildability. A green run does not mean that the dependency audit has no findings.
