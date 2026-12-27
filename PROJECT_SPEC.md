# SYNAPSE v0.1.0 project specification

## Objective and audience

Support learners rebuilding foundational technical, mathematical, scientific and business knowledge. The product prioritizes understanding and independent evidence over conversational answers alone. This release targets a local Windows learner with an optional local LLM.

## Functional requirements and acceptance

| Requirement | Acceptance evidence |
|---|---|
| Subject selection and lessons | Curriculum API lists subjects; browser navigation and refresh pass |
| Diagnostic evidence | Create a session, record all 24 answers for the tested subjects, compute results |
| Adaptive path | Generate prerequisite-aware roadmap; verify available and locked concepts |
| AI and curated tutoring | Both return structured explanations; real inference includes provider and generation metadata |
| Mastery | Independent assessment grades against bank, updates progress only after passing |
| Revision | Completed assessment generates a review due date; history retrievable |
| Persistence | Recover active attempts and completed mastery after restart; preserve learner data during upgrade |
| Accessibility | Automated checks across screens, keyboard/focus, narrow viewport and reduced motion |
| Distribution | Standalone desktop launch and per-user installer |
| Study Studio | Structured exploration, notebook, decision and pilot workflows; feature tests exist |

## Non-functional requirements

- Safe local defaults: loopback-only services, no mandatory cloud provider.
- Deterministic mastery independent of AI output.
- Structured API, repeatable test and build instructions.
- Data preservation during application updates.
- Accessible layouts and keyboard interaction.
- Document known limitations, dependencies and evidence rather than claiming universal reliability.

## Scope exclusions and open acceptance

Multi-user hosting, cloud synchronization, independent curriculum accreditation, controlled learner outcome studies, signed public distribution and exhaustive cross-platform/clean-machine compatibility are not established by the supplied audits. See [remaining work](TASKS.md).
