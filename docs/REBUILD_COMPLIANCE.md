# Rebuild and corresponding-source acceptance

## Known build configuration

Reported environment: Python 3.12.10, PyInstaller 6.22.3, NSIS 3.13, Node 26.14.0 and npm 11.21.3. Source repo backend/requirements.lock.txt and frontend/package-lock.json; desktop/SYNAPSE.spec; installer/SYNAPSE.nsi. The hardened desktop excluded orjson and affected Pillow ImageMath modules. The security finding is not an upstream vulnerability fix.

## Prepare source materials

1. Identify the exact source snapshot matching the reviewed final application, including desktop launcher, frontend, backend, curriculum materials, spec, installer, launcher scripts, lockfiles and build dependencies. Record Git HEAD and clean/dirty state. Include intended uncommitted content if needed; do not publish a dirty working tree blindly.
2. Verify all third-party source packages and licenses against exact versions and recorded checksums. In a separate controlled environment, an example acquisition command is:
   python -m pip download --no-deps --no-binary=:all: pystray==0.19.5
   This is an acquisition starting point, not proof of source correspondence. Review upstream source, any patches and provenance, and verify the package contains the matching library source. Repeat for covered MPL components and any other covered source.
3. Record the exact native toolchain, versions, platform and package sources; include build scripts, patch files and instructions for substituting the covered library. Keep corresponding source and application code accessible by the selected distribution method.
4. Exclude .git credentials, private configuration, databases, caches, logs, model weights and unauthorized content from release sources; scan for secrets.

## Rebuild procedure (to be validated against the actual spec)

- Recreate clean Python and npm environments using reviewed lockfiles; pin packaging-only tools and preserve the actual dependency resolution record.
- Run backend lint/tests and frontend typecheck/lint/tests/build.
- Inspect desktop/SYNAPSE.spec for correct source paths and exclusions. Use the exact packaging Python to run PyInstaller with the reviewed spec in an isolated dist/work directory. Confirm the resulting archive contains the intended Pystray library and not a different installed package.
- Build a second candidate after a documented, harmless, interface-compatible Pystray source modification in the isolated build environment. Confirm the modified code actually appears/operates, tray lifecycle works and health/persistence are intact. Keep the original candidate unchanged.
- Reconcile the final binary's native and frontend dependency inventory against original notices and source availability. Recollect notices from the actual environments; do not treat the old audit as new evidence.
- Record all resulting artifact hashes and tool versions. Reproducible build instructions mean a reproducible process; byte-identical binary reproducibility is not claimed without measurement.

## Installer test build

The upgrade supplies a guarded NSIS patch and Build-InternalInstaller.ps1 that stages the *previously audited* desktop candidate in a new isolated directory. It does not rebuild the desktop or overwrite existing installer artifacts. It is suitable for checking that notices install/uninstall with the app. It is not a public release build.

A reviewed public build requires updated notices, source-compliance evidence and an explicit maintainer decision to enable the public-review define. Do not pass that define merely to bypass the guard.

## Lifecycle verification

Use a disposable Windows VM for clean-machine testing (and an existing backed-up synthetic database for upgrade tests). Validate installed license files byte-for-byte, executable identity, health, curated fallback and local inference when available, tray exit, single instance, uninstall/reinstall, state preservation and database integrity. Do not uninstall a real learner installation without a consistent backup and deliberate approval. Verify that uninstall deletes only application-owned files, not learner data. Update the manifest only with newly measured results.
