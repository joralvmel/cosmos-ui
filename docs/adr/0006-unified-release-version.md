# ADR 0006: One version and one release for all packages

- Status: accepted
- Date: 2026-12-01

## Context

Cosmos publishes 14 npm packages. Each package was versioned independently and Changesets created
one GitHub Release per package, so a single change could produce many releases with different
versions. Consumers had to work out which versions of tokens, elements, wrappers and native
packages were compatible.

A single npm package would hide that problem, but it would force React, Angular and React Native
dependencies and peer ranges on consumers that use only one platform.

## Decision

- Keep separate npm packages, so each platform keeps its own dependencies and peer ranges.
- Version every public package together with a Changesets `fixed` group. A release moves all
  packages to the same version, including packages without changes.
- Disable the per-package GitHub Releases from Changesets. After a successful publish, the release
  workflow creates one GitHub Release, `cosmos-ui@v<version>`, with combined notes
  (`tools/release/github-release.mjs`). It skips an existing release and never republishes.
- Package Git tags (`@joralvmel/cosmos-<name>@<version>`) remain for traceability.
- A test keeps the `fixed` list equal to the public packages.

## Consequences

- Consumers install one version across all Cosmos packages, e.g. `@joralvmel/cosmos-*@0.4.0`.
- Packages without changes get a version bump and a changelog entry for the alignment.
- An umbrella web package with subpath exports remains possible later without changing this model.
