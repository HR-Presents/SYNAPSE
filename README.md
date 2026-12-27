
<div align="center">

# SYNAPSE

### Adaptive Educational Intelligence

**Beyond answers. Build understanding.**

A local-first educational intelligence platform that transforms
how students discover, understand, master and retain knowledge.

[![Release](https://img.shields.io/badge/Release-v0.1.0-8B5CF6?style=for-the-badge)](https://github.com/HR-Presents/SYNAPSE/releases/tag/v0.1.0)
[![License](https://img.shields.io/badge/License-Apache_2.0-64748B?style=for-the-badge)](LICENSE)
[![ConstructEd](https://img.shields.io/badge/ConstructEd-2026-8B5CF6?style=for-the-badge)](#about-the-project)
[![Quality Gates](https://github.com/HR-Presents/SYNAPSE/actions/workflows/synapse-quality.yml/badge.svg)](https://github.com/HR-Presents/SYNAPSE/actions/workflows/synapse-quality.yml)

[Overview](#overview) ·
[Features](#core-capabilities) ·
[Architecture](#system-architecture) ·
[Technology](#technology-stack) ·
[Getting Started](#getting-started) ·
[Documentation](#documentation) ·
[Team](#development-team)

**Developed by [HR-Presents](https://github.com/HR-Presents)**

Independent Software Engineering & AI Development Team

</div>

---

## Overview

SYNAPSE is an adaptive educational intelligence platform designed
to move beyond conventional AI tutoring and static learning systems.

Rather than simply generating answers, SYNAPSE identifies gaps
in understanding, maps prerequisite knowledge, constructs personalized
learning pathways and verifies mastery through structured assessments.

The platform combines deterministic educational engines with
local artificial intelligence to provide a learning experience
that is personalized, persistent, explainable and privacy-conscious.

SYNAPSE is designed around a fundamental principle:

> Learning is not the ability to reproduce an answer.
> It is the ability to understand, apply and retain knowledge.

---

## About the Project

SYNAPSE was developed for **ConstructEd 2026** by HR-Presents,
an independent software engineering and AI development team.

The project explores how artificial intelligence, knowledge graphs,
adaptive assessment and modern software architecture can work together
to create a more intelligent educational experience.

| Project Information | Details |
|---|---|
| Project | SYNAPSE |
| Category | Adaptive Educational Intelligence |
| Development Team | HR-Presents |
| Event | ConstructEd 2026 |
| Version | v0.1.0 |
| Architecture | Local-first, modular full-stack |
| AI Inference | Ollama and Qwen |
| License | Apache 2.0 |
| Distribution | Open-source release |

---

## Engineering at a Glance

<div align="center">

| **20** | **1,689** | **21** |
|:---:|:---:|:---:|
| Supported Subjects | Distinct Tests Passed | Documented API Paths |

| **1,041** | **618** | **30** |
|:---:|:---:|:---:|
| Backend Tests | Frontend Tests | Browser Tests |

</div>

These figures represent verified release-development test results.
They do not represent student learning outcomes or independent
educational effectiveness measurements.

---

## The Problem

Traditional learning platforms frequently rely on:

- Fixed learning sequences.
- Generic explanations.
- Limited identification of misconceptions.
- Assessments that measure answers rather than understanding.
- Disconnected learning sessions.
- Progress indicators that provide limited insight into knowledge gaps.

General-purpose AI assistants can provide explanations, but they
do not necessarily maintain a structured representation of what
a student understands or which prerequisites remain unresolved.

SYNAPSE addresses these limitations through a connected educational
intelligence architecture.

---

## Core Capabilities

### Diagnostic Intelligence

Structured assessments establish a learner's existing knowledge,
identify weaknesses and provide the foundation for personalized
learning pathways.

### Misconception Detection

Incorrect answers are evaluated against mapped misconceptions,
helping identify misunderstandings rather than simply recording
incorrect responses.

### Adaptive Knowledge Graph

Concepts are represented through interconnected prerequisite
relationships.

The system uses these relationships to identify learning dependencies,
visualize progress and determine appropriate next steps.

### Personalized Learning Roadmaps

Learning pathways are generated according to diagnostic results,
concept dependencies and demonstrated mastery.

Students can focus on unresolved concepts rather than repeatedly
studying material they have already mastered.

### AI-Powered Tutoring

Local Qwen models provide contextual explanations through Ollama.

The tutoring experience combines structured curriculum content with
AI-generated assistance. A curated learning mode remains available
when local AI inference is unavailable.

### Deterministic Mastery Verification

Mastery is determined through structured assessment logic rather
than unrestricted AI judgment.

AI-generated explanations cannot independently grant verified mastery.

### Persistent Learning

Learning sessions, diagnostic progress, mastery attempts and
subject-specific progress are stored persistently.

Students can resume their learning after refreshing the application,
restarting the system or switching subjects.

### Revision and Retention

Revision schedules help students revisit previously mastered concepts
and reinforce knowledge over time.

### Interactive Learning Workspace

SYNAPSE provides an integrated workspace for exploring subjects,
visualizing knowledge relationships, studying concepts, interacting
with the tutor and completing mastery assessments.

---

## Learning Intelligence Lifecycle

<div align="center">

<img src="docs/readme-assets/learning-cycle.svg"
     alt="SYNAPSE adaptive learning lifecycle"
     width="100%" />

</div>

The learning lifecycle connects six principal stages:

1. **Diagnose** — establish existing understanding.
2. **Identify** — detect knowledge gaps and misconceptions.
3. **Plan** — construct a personalized learning roadmap.
4. **Learn** — deliver structured lessons and contextual tutoring.
5. **Verify** — assess demonstrated mastery.
6. **Reinforce** — preserve progress and schedule revision.

Each stage contributes to a persistent representation of the
learner's educational progress.

---

## System Architecture

<div align="center">

<img src="docs/readme-assets/architecture.svg"
     alt="SYNAPSE system architecture"
     width="100%" />

</div>

SYNAPSE uses a modular architecture that separates presentation,
educational decision-making, AI inference and persistent storage.

| Architectural Layer | Responsibility |
|---|---|
| Presentation | Learning interfaces, dashboards and visualizations |
| API | Typed communication between frontend and backend |
| Educational Intelligence | Diagnostics, misconceptions and adaptive pathways |
| Knowledge Graph | Concept dependencies and prerequisite relationships |
| AI Inference | Contextual tutoring through local language models |
| Mastery Engine | Deterministic assessment and mastery verification |
| Persistence | Learning sessions, progress and revision schedules |

This separation allows educational decisions to remain structured
and testable while benefiting from flexible AI-generated explanations.

---

## Educational Intelligence

SYNAPSE combines multiple educational capabilities within a
connected learning system.

| Capability | Purpose |
|---|---|
| Diagnostic Assessment | Establish existing subject knowledge |
| Misconception Analysis | Identify patterns of misunderstanding |
| Prerequisite Reasoning | Resolve dependencies between concepts |
| Adaptive Planning | Generate personalized learning sequences |
| Contextual Tutoring | Provide relevant explanations |
| Mastery Assessment | Verify demonstrated understanding |
| Retention Scheduling | Support long-term revision |
| Progress Recovery | Maintain continuity across learning sessions |

The educational intelligence layer operates independently of
unrestricted language-model judgment.

---

## Subject Coverage

SYNAPSE includes structured curriculum content across 20 subjects.

### Computing and Engineering

- Linux
- Networking
- Programming
- Data Structures
- Algorithms
- Cloud Computing
- Docker
- CI/CD

### Artificial Intelligence and Security

- Artificial Intelligence
- Machine Learning
- Cybersecurity
- Network Security

### Mathematics and Science

- Algebra
- Geometry
- Statistics
- Physics
- Chemistry
- Biology

### Business and Economics

- Economics
- Business

Curriculum content is structured around concepts, prerequisite
relationships, diagnostic assessments, learning material and
mastery verification.

Independent curriculum review remains an important future
validation activity.

---

## Application Experience

The SYNAPSE learning workspace integrates:

- Learner dashboard.
- Subject library.
- Diagnostic assessments.
- Personalized learning roadmaps.
- Interactive knowledge graphs.
- Contextual AI tutoring.
- Mastery assessments.
- Progress visualization.
- Revision scheduling.
- Study Studio.
- Decision Explorer.
- Learning Pilot.

The interface is designed to maintain continuity throughout
the learning journey.

---

## Technology Stack

<div align="center">

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-181717?style=for-the-badge)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)

</div>

| Layer | Technologies |
|---|---|
| Backend | Python, FastAPI, Pydantic |
| Database | SQLite, SQLAlchemy, aiosqlite |
| Graph Intelligence | NetworkX |
| Frontend | React, TypeScript, Vite |
| Interface | Tailwind CSS, Radix UI, Lucide |
| Graph Visualization | React Flow |
| State and Data | TanStack Query, Zod |
| Local AI | Ollama, Qwen 3.5 |
| Backend Testing | Pytest |
| Frontend Testing | Vitest |
| Browser Testing | Playwright |
| Continuous Integration | GitHub Actions |
| Desktop Packaging | PyInstaller, NSIS |

---

## Local Artificial Intelligence

SYNAPSE supports local language-model inference through Ollama.

Supported development and validation configurations include:

| Model | Intended Configuration |
|---|---|
| Qwen 3.5 2B | Lower-resource local inference |
| Qwen 3.5 4B | Higher-capacity local tutoring |
| Curated Mode | Structured learning without local AI |

Local inference reduces dependence on external AI services and
allows supported tutoring operations to run on the learner's
own machine.

Model availability and response performance depend on the
hardware and local inference configuration.

SYNAPSE does not require AI-generated judgments to verify mastery.

---

## Data Persistence

Learning continuity is a core architectural requirement.

SYNAPSE maintains persistent records for:

- Subject-specific learning sessions.
- Diagnostic answers and results.
- Learning roadmap progress.
- Concept mastery.
- Active mastery attempts.
- Completed assessment history.
- Revision schedules.

Persistence was tested across application restarts and subject
switching using dedicated acceptance scenarios.

The platform uses SQLite for local persistent storage.

---

## Repository Structure

```text
SYNAPSE/
│
├── .github/
│   └── workflows/
│
├── backend/
│   ├── app/
│   ├── tests/
│   ├── pyproject.toml
│   └── requirements.lock.txt
│
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.ts
│
├── desktop/
├── installer/
├── docs/
│   ├── api/
│   └── readme-assets/
│       ├── architecture.svg
│       └── learning-cycle.svg
│
├── licenses/
├── runtime.py
├── Start-SYNAPSE.cmd
├── Start-SYNAPSE.ps1
├── start-synapse.sh
├── LICENSE
├── NOTICE
├── THIRD_PARTY_NOTICES.md
└── README.md
```

The repository separates application components, testing,
documentation, deployment tooling and third-party licensing
materials.

---

## Getting Started

### Prerequisites

- Git.
- Python 3.12.
- Node.js and npm.
- Ollama, optional for local AI tutoring.

### 1. Clone the Repository

```bash
git clone https://github.com/HR-Presents/SYNAPSE.git
cd SYNAPSE
```

### 2. Configure the Backend

Windows PowerShell:

```powershell
Set-Location backend

python -m venv .venv

.\.venv\Scripts\python.exe -m pip install --upgrade pip

.\.venv\Scripts\python.exe -m pip install -r requirements.lock.txt
```

### 3. Configure the Frontend

From the repository root:

```powershell
Set-Location frontend

npm.cmd ci

npm.cmd run build
```

### 4. Configure Local AI (Optional)

Install Ollama from:

https://ollama.com/

Download a supported model:

```bash
ollama pull qwen3.5:2b
```

Alternatively:

```bash
ollama pull qwen3.5:4b
```

Confirm the installed models:

```bash
ollama list
```

### 5. Launch SYNAPSE

From the repository root on Windows:

```powershell
.\Start-SYNAPSE.cmd
```

The application also includes a PowerShell launcher:

```powershell
.\Start-SYNAPSE.ps1
```

A Unix launcher is provided:

```bash
bash start-synapse.sh
```

Unix environments require their own compatible Python virtual
environment and frontend dependencies. Windows was the primary
release-validation environment.

---

## API Architecture

SYNAPSE exposes a typed REST API through FastAPI.

| API Area | Responsibility |
|---|---|
| Health | Application and intelligence availability |
| Topics | Supported curriculum subjects |
| Sessions | Persistent learner sessions |
| Diagnostics | Assessment and misconception analysis |
| Learning Paths | Personalized learning roadmaps |
| Knowledge Graph | Concept relationships |
| Tutor | Contextual learning explanations |
| Progress | Persistent learner progress |
| Mastery | Structured mastery verification |
| Retention | Revision and retention assessments |
| Study Studio | Extended learning interactions |

The release includes an OpenAPI specification covering 21
documented API paths.

[View OpenAPI Specification](docs/api/openapi.json)

---

## Testing and Quality Assurance

SYNAPSE was developed using automated verification across
backend, frontend and browser-level functionality.

| Verification Area | Release Result |
|---|---:|
| Backend automated tests | 1,041 passed |
| Frontend automated tests | 618 passed |
| Development browser tests | 30 passed |
| Production-compatible browser tests | 25 passed |
| TypeScript type checking | Passed |
| Backend linting and formatting | Passed |
| Frontend linting | Passed |
| Production frontend build | Passed |
| Source secret scanning | Passed |
| Documentation validation | Passed |
| Persistent progress recovery | Verified |
| Local AI integration | Verified |

The production-compatible browser tests overlap with the
development browser suite and are not counted as additional
distinct tests.

These results describe the verified release-development
environment and do not constitute universal compatibility
or security guarantees.

### Run Backend Tests

```powershell
Set-Location backend

.\.venv\Scripts\python.exe -m pytest
```

### Run Frontend Tests

```powershell
Set-Location frontend

npm.cmd run typecheck

npm.cmd run lint

npm.cmd test

npm.cmd run build
```

### Continuous Integration

GitHub Actions provides automated quality gates covering:

- Backend verification.
- Frontend verification.
- Documentation validation.
- Dependency security auditing.

[View GitHub Actions](https://github.com/HR-Presents/SYNAPSE/actions)

---

## Security and Privacy

SYNAPSE follows a local-first architectural approach.

Its design includes:

- Local AI inference through Ollama.
- Local persistent learning storage.
- Loopback application serving in the validated runtime.
- Structured API validation.
- Deterministic mastery decisions.
- Dependency security auditing.
- Source secret scanning.
- Third-party licensing documentation.

Local-first architecture reduces reliance on external services,
but does not eliminate all security and privacy risks.

Security validation is specific to the tested source,
dependencies and runtime configurations.

---

## Documentation

Technical documentation is available in the repository.

| Resource | Link |
|---|---|
| Documentation Directory | [Explore Documentation](docs/) |
| API Specification | [OpenAPI](docs/api/openapi.json) |
| System Architecture | [Architecture Diagram](docs/readme-assets/architecture.svg) |
| Learning Lifecycle | [Learning Cycle](docs/readme-assets/learning-cycle.svg) |
| Source License | [Apache 2.0](LICENSE) |
| Copyright Notices | [NOTICE](NOTICE) |
| Third-Party Notices | [Licensing Information](THIRD_PARTY_NOTICES.md) |
| Quality Gates | [GitHub Actions](https://github.com/HR-Presents/SYNAPSE/actions) |

---

## Official Release

<div align="center">

### SYNAPSE v0.1.0

**Official Open-Source Release**

[![View Release](https://img.shields.io/badge/View_Official_Release-8B5CF6?style=for-the-badge&logo=github&logoColor=white)](https://github.com/HR-Presents/SYNAPSE/releases/tag/v0.1.0)

[![Download Source](https://img.shields.io/badge/Download_Source_ZIP-334155?style=for-the-badge&logo=github&logoColor=white)](https://github.com/HR-Presents/SYNAPSE/archive/refs/tags/v0.1.0.zip)

</div>

The official v0.1.0 release includes the public source code,
educational intelligence engines, frontend application,
technical documentation and development tooling.

Windows desktop packaging has undergone private acceptance
testing. Public installer distribution remains subject to
additional security and licensing clearance.

---

## Current Limitations

SYNAPSE is an early-stage educational intelligence platform.

Further validation includes:

- Independent curriculum accuracy review.
- Student usability and learning effectiveness studies.
- Broader hardware and operating-system compatibility testing.
- Independent clean-machine installation testing.
- Public desktop installer security and licensing clearance.
- Continued accessibility and performance improvements.

The project does not claim independently demonstrated
improvements in student learning outcomes.

---

## Development Team

<div align="center">

# HR-Presents

**Independent Software Engineering & AI Development Team**

*Engineering intelligence. Building meaningful solutions.*

[![GitHub](https://img.shields.io/badge/GitHub-HR--Presents-181717?style=for-the-badge&logo=github)](https://github.com/HR-Presents)

</div>

HR-Presents is an independent development team working across
artificial intelligence, software engineering, intelligent
automation, cybersecurity, infrastructure and research-driven
technology solutions.

SYNAPSE was collaboratively designed, engineered, tested and
delivered by its two teammates, Haziq Afzal and Ruveeha Ashfaq.

<table>
<tr>
<td align="center" width="50%">

<img src="https://github.com/HaziqBinAfzal.png"
     width="110"
     alt="Haziq Afzal" />

### Haziq Afzal

**Teammate · Backend & AI Engineering**

Backend Architecture  
Artificial Intelligence  
Educational Intelligence Engines  
API Development  
Data Persistence  
Security & Release Engineering

[![GitHub](https://img.shields.io/badge/GitHub-HaziqBinAfzal-181717?style=flat-square&logo=github)](https://github.com/HaziqBinAfzal)

</td>
<td align="center" width="50%">

<img src="https://github.com/ruveeha33.png"
     width="110"
     alt="Ruveeha Ashfaq" />

### Ruveeha Ashfaq

**Teammate · Frontend & Product Engineering**

Frontend Architecture  
Product Development  
User Experience  
Interactive Knowledge Graphs  
Learning Interfaces  
Visual & Interaction Design

[![GitHub](https://img.shields.io/badge/GitHub-ruveeha33-181717?style=flat-square&logo=github)](https://github.com/ruveeha33)

</td>
</tr>
</table>

Both teammates contribute to technical research, architectural
decisions, product strategy, quality assurance, documentation
and collaborative project delivery.

---

## Contributing

Contributions, technical discussions, issue reports and
constructive feedback are welcome.

When proposing changes:

1. Open an issue describing the improvement.
2. Create a dedicated development branch.
3. Preserve existing educational and architectural behavior.
4. Add or update relevant tests.
5. Submit a pull request with clear documentation.

Educational content contributions should include appropriate
references and accuracy verification.

[Report an Issue](https://github.com/HR-Presents/SYNAPSE/issues)

---

## License

SYNAPSE is released under the **Apache License, Version 2.0**.

Copyright © 2026 HR-Presents.

Third-party dependencies, fonts, libraries and other materials
remain subject to their respective licensing terms.

See:

- [LICENSE](LICENSE)
- [NOTICE](NOTICE)
- [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
- [Third-Party License Materials](licenses/)

---

<div align="center">

# SYNAPSE

### Intelligence for understanding. Engineering for impact.

**Beyond answers. Build understanding.**

Designed and engineered by

## HR-Presents

Independent Software Engineering & AI Development Team

**Haziq Afzal · Ruveeha Ashfaq**

ConstructEd 2026

[GitHub](https://github.com/HR-Presents) ·
[Repository](https://github.com/HR-Presents/SYNAPSE) ·
[Release](https://github.com/HR-Presents/SYNAPSE/releases/tag/v0.1.0)

Copyright © 2026 HR-Presents

</div>
