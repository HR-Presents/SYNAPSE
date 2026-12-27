# SYNAPSE

<div align="center">
  <img src="frontend/public/synapse.svg" alt="SYNAPSE knowledge network logo" width="88" height="88">
  <p><strong>Beyond answers. Build understanding.</strong></p>
  <p>Local-first adaptive educational intelligence built by HR-Presents for ConstructEd 2026.</p>
  <p>
    <a href="https://github.com/HR-Presents/SYNAPSE/releases/tag/v0.1.0"><img alt="Source release v0.1.0" src="https://img.shields.io/badge/source_release-v0.1.0-6d5cae"></a>
    <a href="https://github.com/HR-Presents/SYNAPSE/actions/runs/52085004058"><img alt="Release commit CI: 4 jobs passed" src="https://img.shields.io/badge/release_CI-4%2F4_passed-238636"></a>
    <a href="LICENSE"><img alt="Project license Apache 2.0" src="https://img.shields.io/badge/project_license-Apache_2.0-475569"></a>
  </p>
  <p><a href="#how-it-works">Learning model</a> · <a href="#architecture">Architecture</a> · <a href="#getting-started">Get started</a> · <a href="#verification">Verification</a> · <a href="#documentation">Documentation</a></p>
</div>

---

## What is SYNAPSE?

SYNAPSE helps learners identify what they do not yet understand, follow a personalized path through prerequisite concepts, receive targeted instruction, and demonstrate mastery through independent assessments. It combines a structured curriculum, knowledge graphs, deterministic learning logic and optional local AI tutoring in one persistent learning workspace.

Unlike an AI chat session that ends after an explanation, SYNAPSE keeps track of learning evidence and uses it to guide the next step. **AI provides instructional assistance; independent assessment determines mastery.**

| 20 | 1,041 | 618 | 30 |
| :---: | :---: | :---: | :---: |
| Subjects available | Backend tests passed | Frontend tests passed | Live browser tests passed |

<sub>Historical local acceptance figures reported for v0.1.0; the test suites have different scopes. The subject count reflects the curriculum endpoint, not external accreditation. See [verification](#verification).</sub>

## How it works

![Learning cycle: diagnostics inform a prerequisite-aware roadmap, instruction precedes independent assessment, and passing unlocks eligible concepts and schedules review. Failed assessments lead back to targeted review.](docs/readme-assets/learning-cycle.svg)

| Capability | Learning experience |
| --- | --- |
| Diagnostic intelligence | Identify knowledge gaps, misconceptions and confidence-related needs. |
| Knowledge graph | Explore prerequisite relationships and see which concepts are eligible or locked. |
| Adaptive learning path | Prioritize concepts using diagnostic evidence and prerequisite rules. |
| Local AI and curated lessons | Explore explanations, examples, practice questions and hints; curated support remains available when inference fails or is absent. |
| Mastery and revision | Score independent assessments, unlock eligible concepts and schedule review. |
| Study Studio | Work with a notebook, concept exploration, decision exploration, learning evidence and pilot activities. |
| Persistent progress | Recover diagnostic results, mastery attempts, roadmap, revision and learner state across sessions. |
| Responsive workspace | Use the browser-based interface on desktop and narrow viewports; keyboard and reduced-motion scenarios were tested. |

### Curriculum

| Domain | Subjects |
| --- | --- |
| Computing | Linux Fundamentals, Networking Fundamentals, Programming, Data Structures, Algorithms |
| Mathematics | Algebra, Geometry, Statistics |
| Science | Physics, Chemistry, Biology |
| AI and security | AI Fundamentals, Machine Learning, Security Fundamentals, Network Security |
| Infrastructure | Cloud Computing, Docker, CI/CD |
| Business | Economics, Business Fundamentals |

See the [learning model and curriculum](docs/LEARNING_MODEL.md) for assessment design, coverage and limitations. Independent curriculum review and real learner outcome studies remain future work.

## Architecture

![Local architecture showing browser, FastAPI, deterministic learning services, tutor and optional Ollama, curated content and SQLite learner state.](docs/readme-assets/architecture.svg)

The production Windows application serves its bundled React frontend and FastAPI endpoints on the same loopback origin. The learning services evaluate diagnostic and mastery evidence, while the tutor may request local inference through Ollama or use curated content. SQLite persists authoritative learner state; browser draft state is separate.

| Layer | Technology |
| --- | --- |
| Interface | React, TypeScript, Vite |
| API and validation | Python, FastAPI, Pydantic, REST/OpenAPI |
| Learning engine | Curriculum banks, prerequisite graphs, diagnostic, mastery and revision services |
| Local intelligence | Ollama with Qwen; curated fallback and response validation |
| Persistence | SQLAlchemy, SQLite, asynchronous SQLite driver |
| Windows packaging | PyInstaller, NSIS (private acceptance; public binary pending) |
| Quality gates | pytest, Ruff, Vitest, Playwright, GitHub Actions |

The public interface is specified in the [API contract](API_CONTRACT.md). For implementation boundaries and deployment details, see [system architecture](ARCHITECTURE.md).

## Getting started

> [!IMPORTANT]
> **v0.1.0 is a source-code release.** No public Windows installer or executable is included. Private installer acceptance does not constitute permission or security clearance to redistribute a binary.

### Run from source on Windows

Prerequisites: Git, Python 3.12, Node.js and npm. The release workflow used Python 3.12 and Node.js 26.14.0. Use the maintained project setup instructions and locked dependencies.

In Windows PowerShell, from a new checkout:

```powershell
git clone --branch v0.1.0 https://github.com/HR-Presents/SYNAPSE.git
Set-Location SYNAPSE
py -3.12 -m venv backend\.venv
& .\backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.lock.txt
Push-Location frontend
npm.cmd ci
npm.cmd run build
Pop-Location
& .\Start-SYNAPSE.ps1
```

The tag checkout is for reproducing the released source, not for developing directly on the tag. Use a branch for contributions. Consult [installation and operations](docs/INSTALLATION.md) for launcher behavior, ports, data paths and troubleshooting. Source and packaged launchers use different configurations.

### Optional local AI

Ollama is a separate prerequisite for local AI inference. The tested Windows laptop used `qwen3.5:4b`; `qwen3.5:2b` was also available. Model availability and speed depend on the installed runtime and hardware. No external API key was needed for the tested local Ollama workflow.

Curated tutoring is available without Ollama. Local generation may fall back to curated content when inference is unavailable, times out or fails validation.

### Installed Windows application (private acceptance)

The tested installed application opens its browser interface at `http://127.0.0.1:18765`. Exit using the system tray; closing the browser alone does not stop the backend. Learner data are stored separately from the installed application.

Check a running private installation:

```powershell
$base = "http://127.0.0.1:18765/api/v1"
Invoke-RestMethod "$base/health"
Invoke-RestMethod "$base/health/intelligence"
```

## Verification

### Local acceptance

| Check | Reported result |
| --- | --- |
| Backend regression | 1,041 tests passed; one deprecation warning |
| Frontend regression | 618 tests passed |
| Complete development browser suite | 30/30 passed, including live Qwen integration |
| Local AI | Real Ollama Qwen generation and curated fallback exercised |
| Python 3.13 private candidate | 25/25 production browser tests passed |
| Persistent learner state | 36/36 selected progress and mastery fields matched after restart and installed runtime verification |
| Private installer lifecycle | Install, uninstall and reinstall; file hashes checked and learner database preserved |
| Source integrity | Staged snapshot, index and Git history secret scanning reported no leaks |

The earlier local inference timeout was followed by three successful cold-start tests and a passing complete browser suite. A successful synthetic mastery assessment verified independent scoring, prerequisite unlocks and revision scheduling. These are engineering acceptance results, not measured human learning outcomes or cross-device guarantees.

### Release quality gates

All four jobs passed for the production commit [`c24e419`](https://github.com/HR-Presents/SYNAPSE/commit/c24e4199669aea9cf914a173049c55e0ea9ac645) on 27 December 2026.

| GitHub Actions job | Status |
| --- | --- |
| Backend lint and tests | Passed |
| Frontend quality and build | Passed |
| Dependency vulnerability checks | Passed |
| Documentation and OpenAPI | Passed |

[View the exact release-commit workflow run](https://github.com/HR-Presents/SYNAPSE/actions/runs/52085004058). The workflow reported Node.js action-runtime deprecation warnings. Passing dependency gates is not proof that the application or bundled native libraries are vulnerability-free.

## Release status

| Area | State |
| --- | --- |
| Source | [v0.1.0 published](https://github.com/HR-Presents/SYNAPSE/releases/tag/v0.1.0) |
| Integrated product | Local acceptance completed on the development laptop |
| Windows distribution | Private Python 3.13 candidate and installer tested; no public binary |
| Native runtime security | Remediation and review required before redistribution |
| Licensing and rebuild | Corresponding-source availability, modified-library runtime verification and redistribution review pending |
| Broader validation | Clean-machine testing, signing, broader accessibility and independent curriculum/learning-outcome review pending |

The [audit register](docs/AUDIT_EVIDENCE.md) and [Python 3.13 acceptance record](docs/final-release313/ACCEPTANCE.md) are dated snapshots. Later release and lifecycle results above supersede their earlier pending-status entries; the underlying limitations remain relevant.

## Project structure

| Path | Purpose |
| --- | --- |
| [backend/](backend/) | API, learning and intelligence services, curriculum and backend tests |
| [frontend/](frontend/) | Learner workspace, API client, UI tests and browser tests |
| [desktop/](desktop/) | Windows launcher and packaging specification |
| [installer/](installer/) | Guarded NSIS installer source |
| [docs/](docs/) | Architecture, OpenAPI, audit, release and compliance records |
| [licenses/](licenses/) | Third-party attribution and license materials |
| [.github/workflows/](.github/workflows/) | Automated quality gates |

## Documentation

| Topic | Reference |
| --- | --- |
| Project scope | [Specification](PROJECT_SPEC.md) · [Progress](PROGRESS.md) · [Tasks](TASKS.md) |
| Design | [Architecture](ARCHITECTURE.md) · [Learning model](docs/LEARNING_MODEL.md) |
| Integration | [API contract](API_CONTRACT.md) · [OpenAPI JSON](docs/api/openapi.json) |
| Operations | [Installation](docs/INSTALLATION.md) · [Testing](docs/TESTING.md) |
| Trust | [Security](SECURITY.md) · [Privacy](docs/PRIVACY.md) · [Audit evidence](docs/AUDIT_EVIDENCE.md) |
| Distribution | [Release procedure](docs/RELEASE.md) · [Native security](docs/final-release313/SECURITY.md) · [Source and rebuild](docs/final-release313/SOURCE-AND-REBUILD.md) |
| Development | [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Issues](https://github.com/HR-Presents/SYNAPSE/issues) |

## Development team

Built by **HR-Presents** for ConstructEd 2026.

| Developer | Responsibility |
| --- | --- |
| Haziq Afzal | Backend, learning engines, local AI integration, runtime and release engineering |
| Ruveeha Ashfaq | Frontend, product experience and learning engineering |

## License and responsible use

Original project code is licensed under the [Apache License 2.0](LICENSE); see [NOTICE](NOTICE). Third-party libraries, assets, runtimes and model weights retain their own terms. Consult [third-party notices](THIRD_PARTY_NOTICES.md), [compliance documentation](docs/THIRD_PARTY_COMPLIANCE.md) and the [rebuild plan](docs/REBUILD_COMPLIANCE.md).

The local-first design is intended for the observed single-user setup. Do not expose the loopback service publicly without a separate security design and review. Local AI can be inaccurate; independent assessment and reviewed instructional content remain essential. No public installer redistribution is cleared by this README.

<div align="center">
  <strong>SYNAPSE · HR-Presents</strong>
</div>
