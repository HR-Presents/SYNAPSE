# Testing and quality strategy

## Evidence already supplied

- Backend: 1041 tests passed after orjson removal; one Starlette TestClient/httpx deprecation warning; Ruff checks passed.
- Development browser suite: 30/30 passed in 34.3 seconds, including real Qwen.
- Desktop browser regression: 25/25 passed in 20.9 seconds; this subset is not additive to the 30-test suite.
- Real tutor: one earlier timeout/fallback, subsequently three cold starts passed; packaged inference 8.924 seconds reported. Results are hardware-specific.
- Two subject fixtures persisted across backend restart; completed mastery recovered with 36/36 fields and SQLite integrity ok.
- Installer upgrade: 198/198 installed files matched and 36/36 learner-state comparisons passed.

## CI gates

The proposed workflow runs backend lint, format and pytest, frontend dependency install, typecheck, lint, tests and production build, documentation validation, and dependency audits. CI runs on pull requests, pushes and manual dispatch; it has read-only repository permissions and no release publishing. Results are not established until GitHub runs it. Review actual package scripts before enabling branch protection.

## Reproduce local source checks

Use the repository's existing environments:

```powershell
Push-Location backend
& .\.venv\Scripts\python.exe -m ruff check app tests
& .\.venv\Scripts\python.exe -m ruff format --check app tests
& .\.venv\Scripts\python.exe -m pytest
Pop-Location
Push-Location frontend
npm.cmd ci
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
Pop-Location
& .\backend\.venv\Scripts\python.exe docs/tools/validate_docs.py
```

Stop on nonzero exit codes. Review CI changes if a script name differs; do not silently skip gates.

## Live browser and packaged acceptance (manual)

Use an isolated test database or backed-up synthetic learner data. Start the desired backend and frontend; set URLs to the actual running instances.

```powershell
Push-Location frontend
$env:SYNAPSE_E2E_FRONTEND_URL = 'http://127.0.0.1:5175'
$env:SYNAPSE_E2E_API_URL = 'http://127.0.0.1:8000/api/v1'
npm.cmd exec -- playwright test --workers=1
Pop-Location
```

For the actual packaged release, use both URLs on port 18765 (API includes /api/v1); run smoke, accessibility and frontend experience, plus live learning when a disposable learner and required model are available. Confirm process path, health, real model metadata, persistence, hash identity and data backup. Test without inference separately; curated fallback is not a substitute for a passing real-Qwen test.

## Evidence discipline

Record date, commit/worktree status, executable path and hash, environment, test counts, exit codes and limitations. Never sum repeated suites as unique coverage or equate passing tests with 100% product completion.
