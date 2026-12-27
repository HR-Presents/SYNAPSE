# Privacy and learner data

SYNAPSE is designed as a local-first educational application. The observed desktop deployment stores learner sessions, diagnostic responses, assessment attempts, progression and revision history in local SQLite storage. Browser draft and navigation state may be kept in browser storage.

Local Ollama inference is optional. Tutor requests may contain curriculum material and session-derived learning evidence. The observed endpoints were on loopback; this document does not guarantee all dependencies make no external connections. Do not expose services publicly or add a cloud provider without reviewing data handling and informing learners.

## Handling practices

- Use synthetic learners for QA; do not upload real learner databases or logs to GitHub.
- Back up and protect learner data with OS access controls; a SQLite file is not automatically encrypted.
- Treat diagnostic scores, responses, assessment history and identifiers as private.
- Clear browser storage only after understanding loss of local drafts. Do not delete databases as a troubleshooting step.
- If collecting pilot evidence, obtain meaningful consent, minimize data, define retention/deletion procedures and anonymize reporting. Do not claim learning efficacy without evidence.
- Provide a private channel for data or security concerns via the maintainers.

Formal privacy review, data export/deletion workflows and deployment-specific compliance remain subject to the intended use and jurisdiction. This is a product data-handling policy, not a declaration of legal compliance.
