# Security policy

## Supported scope

SYNAPSE v0.1.0 is a local Windows release candidate. Security reporting is welcome for this version and current development. The current architecture is not designed for exposure to untrusted networks or multi-user hosting.

## Reporting vulnerabilities

Use the repository's private vulnerability reporting feature if enabled; otherwise contact the HR-Presents maintainers privately and request a secure channel. Do not post credentials, learner information, working exploit details or sensitive logs in public issues. Include affected version, environment, reproduction, impact and safe mitigation when possible. No response SLA is promised.

## Security controls

- Bind SYNAPSE and Ollama to loopback by default. Loopback is not an authentication boundary against other local processes.
- Keep development and installed databases separate. Preserve learner data before upgrades.
- Do not include local databases, .env files, model caches, secrets, logs or unreviewed build outputs in source commits.
- Review dependencies and lockfiles; run secret scanning on source and history before a release.
- Do not rely on generated tutor content for authoritative assessments; validate model output and preserve curated fallback.
- Verify installer hashes from a trusted release channel; a checksum alone is not publisher authentication.
- Do not expose the local API or Ollama port to a network without independent security architecture review.

## Reported findings and disposition

| Check | Supplied December 26 audit |
|---|---|
| Gitleaks | 278 source files and 59 commits scanned; no leaks reported |
| npm audit | Production dependency audit reported zero findings |
| Python | orjson removed from lockfile and environments; backend and lockfile re-audit reported zero known vulnerabilities |
| Packaging | Pillow 13.0.0 CVE-2026-137940 remained in packaging environment; affected ImageMath modules reportedly excluded from hardened candidate |
| Installer signature | NotSigned; signing and publisher trust remain open |
| Network | Observed services bound to 127.0.0.1 |

The Pillow advisory is not an upstream fix; exclusion evidence is not proof against all vulnerabilities. The application's own unpublished package was skipped by pip-audit. Findings are point-in-time, not a security certification. Re-scan and review current advisories and packaged contents before distribution.

See [privacy and data handling](docs/PRIVACY.md) and [release gates](docs/RELEASE.md).
