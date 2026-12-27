$ErrorActionPreference = "Stop"

$python = Join-Path $PSScriptRoot "backend\.venv\Scripts\python.exe"

if (-not (Test-Path $python)) {
    throw "Backend environment is missing."
}

& $python (Join-Path $PSScriptRoot "runtime.py") @args

exit $LASTEXITCODE
