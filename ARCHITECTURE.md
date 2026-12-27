# System architecture

SYNAPSE separates instruction from assessment and keeps authoritative learner progress on the backend.

```mermaid
flowchart LR
    U[Learner] --> UI[React and TypeScript browser UI]
    UI -->|HTTP JSON /api/v1| API[FastAPI]
    API --> LE[Learning services]
    LE --> KG[Curriculum and prerequisite graph]
    LE --> DA[Diagnostics and misconception analysis]
    LE --> MA[Deterministic mastery and revision]
    LE --> TU[Tutor service and trust checks]
    TU --> CU[Curated content]
    TU -->|Optional localhost inference| OL[Ollama Qwen]
    LE --> DB[(SQLite learner state)]
    UI --> LS[(Browser local draft state)]
```

## Components

| Layer | Implementation and responsibility |
|---|---|
| Frontend | React, TypeScript, Vite; subject navigation, diagnostics, roadmap, learner dashboards, tutor, mastery, revision and Study Studio |
| API | FastAPI, Pydantic; typed request/response contract under /api/v1 |
| Learning | Diagnostic, misconception, graph, path, mastery and revision services; curated content banks |
| Intelligence | Ollama integration, generation metadata, validation and fallback; tutor is not the mastery authority |
| Storage | SQLAlchemy and SQLite via asynchronous driver; durable sessions, answers and mastery attempts |
| Desktop | PyInstaller executable starts local backend, hosts bundled frontend and opens browser; tray manages exit |
| Distribution | NSIS per-user installer, local application directory and separate learner data directory |

## Deployment topology

```mermaid
flowchart TB
    subgraph PC[Windows learner computer]
        B[Browser]
        D[SYNAPSE.exe]
        F[Bundled frontend]
        A[FastAPI loopback 18765]
        O[Ollama loopback 11434]
        S[(LocalAppData learner database)]
        D --> A
        D --> B
        A --> F
        B --> A
        A --> O
        A --> S
    end
```

Development uses a separate frontend and backend (observed ports 5175 and 8000; Vite default may differ). The production application serves frontend and API from the same origin. Browser draft state is origin-specific; the backend is the source of verified mastery.

## Learning state lifecycle

```mermaid
stateDiagram-v2
    [*] --> Diagnostic
    Diagnostic --> Learning: diagnostic complete
    Learning --> Assessment: start independent attempt
    Assessment --> Learning: unsuccessful attempt
    Assessment --> Mastered: passing score
    Mastered --> RevisionDue: scheduled review
    RevisionDue --> Assessment: retention assessment
```

This is a conceptual flow, not an exhaustive representation of database statuses. Mastery results and revision history must survive process restarts. No multi-tenant isolation or internet-facing authentication is asserted.

## Boundaries and trade-offs

- Curated content is a fallback for unavailable or rejected model responses.
- A model explanation must not change a concept to mastered without the independent assessment.
- SQLite is suitable for the observed single-user local deployment. Multi-user service, remote access, synchronization and backup automation are outside the verified scope.
- Local inference speed and model availability depend on hardware, runtime and input.
- The UI and API evolve together; regenerate the live contract when routes or schemas change.
