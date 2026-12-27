& {
    $ErrorActionPreference = "Stop"

    $repo = "HR-Presents/SYNAPSE"
    $file = "$HOME\Downloads\README.md"

    if (-not (Test-Path $file)) {
        throw "Download README.md first."
    }

    $expectedHash = "0D304A8A778DBA2B4BBCEEB03B56893BF6F010724A823ED033A231CBEBBF8839"

    if ((Get-FileHash $file).Hash -ne $expectedHash) {
        throw "README checksum mismatch."
    }

    gh auth status

    if ($LASTEXITCODE -ne 0) {
        throw "GitHub authentication required."
    }

    $work = Join-Path $env:TEMP (
        "SYNAPSE-README-" + (Get-Date -Format "yyyyMMdd-HHmmss")
    )

    git clone --branch main "https://github.com/$repo.git" $work

    if ($LASTEXITCODE -ne 0) {
        throw "Clone failed."
    }

    Set-Location $work

    $tag = git rev-parse "v0.1.0^{commit}"

    if ($tag -ne "c24e4199669aea9cf914a173049c55e0ea9ac645") {
        throw "Release identity mismatch."
    }

    $head = git rev-parse HEAD

    if ($head -ne "3e97bc2198710dbc31037f1467003901af4033bc") {
        throw "Remote main has changed since review."
    }

    Write-Host "`n===== REPLACE README ====="

    Copy-Item $file README.md -Force

    Write-Host "`n===== VALIDATE DOCUMENTATION ====="

    py -3.12 docs/tools/validate_docs.py

    if ($LASTEXITCODE -ne 0) {
        throw "Documentation validation failed."
    }

    git diff --check

    if ($LASTEXITCODE -ne 0) {
        throw "Git diff validation failed."
    }

    git add -- README.md

    $changed = @(git diff --cached --name-only)

    if ($changed.Count -ne 1 -or $changed[0] -ne "README.md") {
        throw "Unexpected staged changes."
    }

    Write-Host "`n===== COMMIT README ====="

    git commit -m "docs: finalize SYNAPSE README presentation"

    if ($LASTEXITCODE -ne 0) {
        throw "Commit failed."
    }

    Write-Host "`n===== PUBLISH README ====="

    git push origin HEAD:main

    if ($LASTEXITCODE -ne 0) {
        throw "Push failed."
    }

    $sha = git rev-parse HEAD

    Write-Host "`n===== WAIT FOR GITHUB ACTIONS ====="

    $runId = $null

    for ($i = 0; $i -lt 30; $i++) {

        $runId = gh run list `
            --repo $repo `
            --workflow synapse-quality.yml `
            --branch main `
            --commit $sha `
            --event push `
            --json databaseId `
            --jq '.[0].databaseId'

        if ($runId) {
            break
        }

        Start-Sleep -Seconds 5
    }

    if (-not $runId) {
        throw "Workflow not found yet."
    }

    gh run watch $runId --repo $repo --exit-status

    $watchExit = $LASTEXITCODE

    $result = gh run view $runId `
        --repo $repo `
        --json jobs,conclusion,headSha |
        ConvertFrom-Json

    $result.jobs |
        Select-Object name,status,conclusion |
        Format-Table -AutoSize

    if (
        $watchExit -ne 0 -or
        $result.headSha -ne $sha -or
        $result.conclusion -ne "success" -or
        @($result.jobs).Count -ne 4 -or
        @($result.jobs | Where-Object {
            $_.conclusion -ne "success"
        }).Count -gt 0
    ) {
        throw "Not all four quality gates passed."
    }

    Write-Host "`n[PASS] ALL FOUR QUALITY GATES PASSED" `
        -ForegroundColor Green

    Write-Host "[PASS] FINAL README PUBLISHED" `
        -ForegroundColor Green

    Write-Host "https://github.com/$repo"
}
