# Native runtime security assessment — 2026-12-26

Evidence: the uploaded native archive (see native-evidence.json), the prior licensing and installer audits, and upstream advisory pages reviewed on this date. This is a selective version-based assessment; not an exhaustive binary vulnerability scan or exploitability determination.

| Component | Audited version | Decision |
|---|---|---|
| OpenSSL | 3.0.16 | **Release hold.** 3.0 public support ended 2026-09-07. The library's advisory identifies CVE-2025-15467 as affecting 3.0 before 3.0.19; fix in 3.0.19 alone is not sufficient to restore public support. Migrate to a supported patched runtime. |
| Python | 3.12.10 | **Release hold.** This was the last 3.12 binary installer; later 3.12 security releases are source-only. 3.12.15 is a later security release. Select a currently patched Windows distribution or a reviewed source-built runtime and check its bundled dependencies. |
| SQLite | 3.49.1 | **Release hold pending update and applicability review.** Upstream lists CVE-2025-6965 (fixed 3.50.2), CVE-2025-7709 (fixed 3.50.3) and later 2026 FTS5-related findings (fixed 3.53.2). Review database access, compile options and remediation; do not assume these paths are reachable in SYNAPSE. |
| libffi | Version unknown | Identify exact build/version and review upstream advisories; DLL identity alone is not version evidence. |
| VC runtime | 14.42.34438.0 | Verify approved redistributable origin and vendor support/security updates. |
| Pillow | 13.0.0 | Earlier packaging audit flagged CVE-2026-137940; reported affected ImageMath modules excluded. This is mitigation evidence, not proof of an upstream fix. Reassess every included native codec and current advisory. |
| Python/npm packages | Audited lockfiles | Earlier scans reported zero backend/lockfile findings after removal of orjson and zero production npm findings. Re-run on actual new build; scans do not cover CPython/OpenSSL/SQLite DLLs. |
| NSIS/PyInstaller | 3.13 / 6.22.3 | Review release advisories, bootloader/runtime hooks and included files after changing runtime. |

## Safe remediation

Do not replace DLLs in the working installed or audited candidate. Use a separate x64 Python installation/build environment with current supported fixes; inspect actual OpenSSL and SQLite versions, not just Python version. Verify runtime installer signature and official checksums, confirm dependencies/wheels are supported, and create fresh lockfiles only after testing. Rebuild frontend and desktop with known source and preserve old release artifacts. If a new Python minor version changes support, verify every API, SQLite migration, local AI and tray behavior.

No automatic upgrade is performed by this patch. The local service binds loopback and optional Ollama is local in the observed configuration, but that is not blanket protection against vulnerable parsing paths, local processes or imported content. Exact exposure has not been established. Keep public distribution blocked pending security review and new evidence.

## Primary references

- OpenSSL 3.0 end of public support: https://openssl-library.org/post/2026-09-16-eol30/
- OpenSSL advisory list and affected versions: https://www.openssl-library.org/news/vulnerabilities-3.0/index.html
- OpenSSL 3.0 release changes: https://openssl-library.org/news/openssl-3.0-notes/index.html
- CPython 3.12 security release and source-only policy: https://www.python.org/downloads/release/python-31215/
- CPython Windows distributions: https://www.python.org/downloads/windows/
- SQLite upstream version/advisory table: https://www.sqlite.org/cves.html
- Microsoft redistribution guidance: https://learn.microsoft.com/en-us/cpp/windows/redistributing-visual-cpp-files

Recheck official advisories immediately before approving a new candidate. Do not infer vulnerability absence from a successful health check or pip-audit.
