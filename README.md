# SYNAPSE

**Beyond answers. Build understanding.**

A local-first adaptive learning platform for ConstructEd 2026, developed by HR-Presents (Haziq Afzal and Ruveeha Ashfaq).

SYNAPSE identifies knowledge gaps, recommends prerequisite-aware learning, offers curated or local AI explanations, verifies mastery through independent assessments and retains learner progress. AI explanations do not themselves establish mastery.

## Product

| Capability | Purpose |
|---|---|
| Diagnostics and misconceptions | Identify gaps and confidence-related learning needs |
| Knowledge graph and learning path | Select eligible concepts in prerequisite order |
| Curated and local AI tutoring | Provide explanations, examples, practice and hints |
| Mastery and revision | Verify independent answers and schedule future review |
| Study Studio | Notebook, exploration, learning evidence and pilot activities |
| Persistent learner state | Resume lessons, diagnostics, assessments and progress |
| Windows desktop | Local browser-based experience, optional Ollama inference |

The curriculum endpoint returned 20 subjects in the December 26, 2026 audit. See [curriculum and assessment](docs/LEARNING_MODEL.md) for coverage and limitations.

```mermaid
flowchart TD
    A[Choose subject] --> B[Diagnostic assessment]
    B --> C[Identify knowledge gaps]
    C --> D[Prerequisite-aware learning path]
    D --> E[Curated or local AI tutor]
    E --> F[Independent mastery assessment]
    F --> G{Passing score met?}
    G -->|No| H[Targeted review]
    H --> E
    G -->|Yes| I[Unlock eligible concepts]
    I --> J[Schedule revision]
    J --> K[Persist progress]
    K --> D
```

## Run SYNAPSE

Windows: use the verified installer when provided by HR-Presents, or launch the installed app from the Start menu. The local production URL is http://127.0.0.1:18765. Exit via the system tray, not merely by closing the browser.

For developers, use Python 3.12, Node and Ollama (optional). Follow [setup and operations](docs/INSTALLATION.md). Curated tutoring remains available independently of Ollama. No API key is needed for the observed local Ollama workflow.

## Documentation

- [Project specification](PROJECT_SPEC.md)
- [Architecture](ARCHITECTURE.md)
- [API contract](API_CONTRACT.md)
- [Installation and operating guide](docs/INSTALLATION.md)
- [Learning model and curriculum](docs/LEARNING_MODEL.md)
- [Testing and evidence](docs/TESTING.md)
- [Security and privacy](SECURITY.md)
- [Release procedure](docs/RELEASE.md)
- [Contribution guide](CONTRIBUTING.md)
- [Progress](PROGRESS.md), [remaining work](TASKS.md), [changelog](CHANGELOG.md)

## Status

Version 0.1.0, Windows release candidate. The supplied audit confirms the local integrated application, real Qwen inference, persistence and installer upgrade. Public release, clean-machine installation, uninstall/reinstall, signing and CI results are not verified. See [audit evidence](docs/AUDIT_EVIDENCE.md).

## License

Apache License 2.0: see LICENSE and NOTICE at the repository root. Third-party dependencies and model weights retain their own terms; distribution attribution requires review.
