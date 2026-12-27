# Contributing

## Team ownership

Haziq: backend, adaptive engines, local AI inference and desktop integration. Ruveeha: frontend, product experience, curriculum presentation and learning workflows. Shared responsibility: API contracts, integration, documentation and release acceptance.

## Workflow

1. Create a branch from the agreed integration baseline; avoid working directly on the public default branch.
2. Keep changes focused, preserve user data and coordinate API changes.
3. Add or update tests for changed behavior, including persistence or fallback where applicable.
4. Run the checks in [testing](docs/TESTING.md), regenerate OpenAPI for API changes and validate documentation.
5. Review staged and unstaged diffs, check secrets and dependencies, open a pull request after maintainers agree.
6. A maintainer reviews CI and evidence before merge; a release requires explicit approval.

Do not commit virtual environments, node_modules, build artifacts, learner databases, local logs or credentials. Do not change LICENSE or NOTICE without owner approval. Contributor attribution, third-party notices and model distribution rights require review.
