# SYNAPSE API Contract

Version: 0.1.0
Status: Proposed initial integration contract

Development base URL:
http://localhost:8000/api/v1

Content-Type: application/json

## Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /health | Service health |
| GET | /topics | Available learning topics |
| POST | /sessions | Create learning session |
| GET | /sessions/{session_id} | Session state |
| POST | /diagnostics/start | Start assessment |
| POST | /diagnostics/answer | Submit diagnostic answer |
| GET | /diagnostics/{session_id}/results | Diagnostic results |
| GET | /knowledge-graph/{session_id} | Learner knowledge graph |
| GET | /learning-path/{session_id} | Personalized path |
| POST | /tutor/explain | Targeted explanation |
| POST | /mastery/submit | Submit mastery assessment |
| GET | /progress/{session_id} | Learning progress |

## Shared Types

Topic:
- id: string
- title: string
- description: string

Session:
- id: string
- topic_id: string
- status: string

Question:
- id: string
- concept_id: string
- prompt: string
- options: string[]

KnowledgeNode:
- id: string
- label: string
- mastery: number (0 to 1)
- status: unknown, gap, learning, mastered

KnowledgeEdge:
- source: string
- target: string
- relation: prerequisite

KnowledgeGraph:
- nodes: KnowledgeNode[]
- edges: KnowledgeEdge[]

## Error Format

{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description"
  }
}

## Integration Rules

- Frontend may use typed mock responses during development.
- Mock responses must be clearly identified.
- Backend publishes OpenAPI schemas.
- Contract changes require coordination between both developers.
- Exact endpoint payloads must be finalized before live integration.
