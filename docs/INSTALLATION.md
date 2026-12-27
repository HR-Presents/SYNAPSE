# Installation and operations

## Windows desktop

The tested upgrade installer was SYNAPSE-v0.1.0-Setup.exe (28,439,344 bytes). Obtain it from the maintainers, check its SHA-256 and signature, and close running SYNAPSE via the tray first. Do not disable Windows security controls. The audited installer was unsigned, so publisher trust is not established by Windows signing.

Default application directory: `%LOCALAPPDATA%\Programs\HR-Presents\SYNAPSE`.

Learner database: `%LOCALAPPDATA%\HR-Presents\SYNAPSE\data\synapse.db`. The installer is intended to preserve this separate directory; an in-place upgrade was verified, while uninstall/reinstall remains pending. Back up the database with SYNAPSE stopped or use SQLite's consistent backup API.

Use the Start menu or desktop shortcut. A browser opens at http://127.0.0.1:18765. Closing the browser is not application shutdown; exit via the tray.

## Health verification

```powershell
$base = 'http://127.0.0.1:18765/api/v1'
Invoke-RestMethod "$base/health"
Invoke-RestMethod "$base/health/intelligence"
Get-NetTCPConnection -State Listen | Where-Object {
    $_.LocalPort -in @(18765,11434)
}
```

Expected production health: status healthy, service SYNAPSE, version 0.1.0. Intelligence availability is optional for curated mode. Ollama must be running with the selected model for local inference; model weights are not guaranteed to be bundled.

## Development (Windows PowerShell 5.1)

From the repository root:

```powershell
Set-Location "$HOME\HR-Presents\SYNAPSE-RELEASE"
py -3.12 -m venv backend\.venv
& .\backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.lock.txt
Push-Location frontend
npm.cmd ci
npm.cmd run build
Pop-Location
```

Use the project's Start-SYNAPSE.cmd or Start-SYNAPSE.ps1 when present. The reported runtime supports inspection, no-browser, port and auto/lite/standard/performance mode options. Consult its actual --help; use curated mode if Ollama is not installed. Do not assume identical model selection logic across desktop and source launchers.

For separate development servers, run from the backend directory with the current backend environment and the project's documented startup configuration; the frontend Vite proxy targets loopback backend. The audit used port 8000 for backend and 5175 for frontend.

## Troubleshooting

| Symptom | Action |
|---|---|
| Port occupied | Identify owning process; exit old SYNAPSE using the tray |
| App opens but AI is unavailable | Check intelligence health, Ollama model list and server logs; use curated mode |
| Slow cold start | Allow model loading; assess timeout and fallback logs; do not assume model availability means inference succeeds |
| Progress missing | Check correct subject/session, origin and database path; do not delete data |
| Installer refuses to run while application is active | Exit through tray and retry after listener closes |
| Unexpected failure | Preserve logs and database backup; share redacted evidence privately |

The source database is normally backend/data/synapse.db. The installed log was reported under `%LOCALAPPDATA%\HR-Presents\SYNAPSE\logs\runtime.log`. Desktop packaging and Linux/macOS distribution outside the tested Windows scope are not validated.
