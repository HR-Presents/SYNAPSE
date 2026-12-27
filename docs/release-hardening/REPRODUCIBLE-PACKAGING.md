# Reproducible packaging and public release hold

## Preserve the baseline

The audited executable hash is EBCE46DB9F33170F0CD2DC0A09C59A58E165B392379A4A57E928A5DF2E7129A9 and the last internal setup hash is D3DEA9E13E18EBE3656EBE23319D70029962EEF3E52FEF56C049BC1DADB116BC. On Haziq's laptop 198 app files, 565 licensing-directory files and three root notices passed install/uninstall/reinstall, with learner DB bytes unchanged. These are historical results for the old runtime. Do not use them to certify a new binary.

The exact audited packaging freeze is provided as packaging-requirements-audited.txt (historical, not a safe updated lock). native-evidence.json records the hashes of the actual spec, NSIS script and both source lockfiles. Do not publish an old Git HEAD as exact source if intended worktree changes were not committed. Never stage or publish learner databases, secrets, logs, model caches or unapproved assets.

## New candidate procedure

1. Review a clean source snapshot and source ownership; record Git commit/worktree state and source archive hash. Create a new isolated Windows build directory and supported Python runtime. Save actual version and dependency/source hashes. Do not alter the existing Python environments or learner data.
2. Resolve compatible audited dependencies in isolation, pin exact versions and wheel/source hashes, verify actual SSL/SQLite runtime, review native provenance and repeat pip-audit and npm audit. Use the recorded freeze only as baseline; update it explicitly after verification.
3. From backend run Ruff check, Ruff format check and pytest with isolated Python. From frontend run npm ci, typecheck, lint, tests and production build. Regenerate OpenAPI from the reviewed runtime and validate docs. Use fresh synthetic learner data only.
4. Verify desktop/SYNAPSE.spec uses the intended repository root and frontend dist, curriculum banks, appropriate hooks, and exclusions. Run the reviewed spec with the new packaging Python, explicit isolated dist/work paths, and no copy of old build artifacts. Capture build logs, complete file SHA-256 inventory and frozen archive listing. Check actual packaged native dependency versions and all notices.
5. Follow SOURCE-COMPLIANCE.md for modified-library rebuild, actual source and applicable notice evidence. Update notices and source access information with evidence, then repeat packaged AI, browser, persistence, install/upgrade/uninstall/reinstall, and clean-machine acceptance.
6. Stage installer from the *new* audited desktop, copy LICENSE, NOTICE, THIRD_PARTY_NOTICES.md and the **complete reviewed licenses tree**, including licenses/native-runtime. Copy the reviewed installer/SYNAPSE.nsi into sibling installer directory and the candidate into release-artifacts/desktop/SYNAPSE. Use an isolated staging directory, compare every copy byte/hash, record all inputs and compile in internal mode for acceptance only.

The older Build-InternalInstaller.ps1 copies the old license manifest only and targets the old executable. **Do not use it to build a new candidate or assume it includes this supplement.** No public compile invocation is supplied by this patch. The existing guard is left unchanged. A maintainer can only authorize a new public build after actual source, dependency and release review; setting a compiler flag is not a clearance mechanism.

## Release gate

Fill a copy of release-review-template.json outside the repo in a dedicated reviewed evidence directory. Each gate requires real evidence files and SHA-256; the gate script checks structure, artifact binding and hashes and fails while the template is pending. Human review and authorization are still required; it does not validate legal conclusions or establish security clearance. Never mark a failed or unverified gate complete.

Record fresh CI status from the intended commit, signed/unsigned decision, final source and artifact hashes and actual release lifecycle. Signing and clean-machine compatibility still need verification. No automatic commit, push, tagging, publication or guard bypass.
