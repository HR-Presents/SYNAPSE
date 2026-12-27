# Release engineering and distribution

## Release gates

```mermaid
flowchart LR
    A[Reviewed source] --> B[Lint and unit tests]
    B --> C[Frontend build]
    C --> D[Contract and docs checks]
    D --> E[Dependency and secret review]
    E --> F[Build desktop and installer]
    F --> G[Manual runtime and lifecycle acceptance]
    G --> H[Maintainer sign-off]
    H --> I[Manual tag and release]
```

CI performs verification only. Packaging, signing, lifecycle tests and publication remain explicit maintainer tasks.

## Windows build

The audited packaging used Python 3.12.10, PyInstaller 6.22.3 and NSIS 3.13. Use the reviewed desktop/SYNAPSE.spec and installer/SYNAPSE.nsi, the locked Python and npm dependencies, and a clean isolated build environment. Build the frontend first; confirm the spec includes dist and curriculum banks and excludes unnecessary/affected modules. Inspect the actual spec and installer relative paths before executing compilation; do not reuse old artifacts or assume the build path.

Record source commit and whether the working tree was clean, tool versions, package inventory, build output, installer length, SHA-256, signature status and test results. Preserve the existing LICENSE and NOTICE; review dependency/model/font/installer attribution separately. Update manifests only with new measured results.

## Manual acceptance

1. Verify local health and correct executable path.
2. Run full browser and packaged tutor learning workflows on synthetic fixtures.
3. Backup learner data, test upgrade and verify all installed files and state.
4. Test clean-machine install, missing model fallback, exit/restart, uninstall/reinstall and data preservation.
5. Review vulnerability triage and signature status; do not present unsigned checksum as verification of publisher identity.
6. Review public-facing documentation and release notes.

## Publication checklist

After both maintainers review changes, commit and push deliberately, run GitHub CI, confirm green gates, then create a deliberate versioned tag and release only for the matching reviewed build. Upload installer, checksums, release manifest and appropriate notices. Verify downloads. Do not silently overwrite previously published artifacts with different hashes. This documentation upgrade performs none of those actions.
