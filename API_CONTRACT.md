# API contract

Base path: /api/v1. The packaged service was verified at http://127.0.0.1:18765/api/v1; the development backend at http://127.0.0.1:8000/api/v1.

The following inventory is based on the supplied project audits, not a newly fetched specification. The generated OpenAPI document at docs/api/openapi.json is authoritative for schemas and methods for the running build. The upgrade validates expected routes; it will not invent request bodies if OpenAPI cannot be retrieved.

## Endpoint inventory

| Method | Path |
|---|---|
| GET | /health |
| GET | /health/intelligence |
| GET | /topics |
| POST | /sessions |
| GET | /sessions/{session_id} |
| GET | /knowledge-graph/{session_id} |
| POST | /diagnostics/start |
| POST | /diagnostics/answer |
| GET | /diagnostics/{session_id}/results |
| GET | /misconceptions/{session_id} |
| GET | /learning-path/{session_id} |
| POST | /tutor/explain |
| POST | /mastery/start |
| POST | /mastery/submit |
| GET | /mastery/{session_id}/attempts/{attempt_id} |
| POST | /mastery/retention/start |
| GET | /progress/{session_id} |
| GET | /topics/{topic_id}/lessons |
| GET | /topics/{topic_id}/lessons/{concept_id} |
| POST | /studio/ask |
| POST | /studio/evaluation |

## Contract behavior

- Sessions identify persisted per-subject learner state. Keep session and attempt identifiers distinct.
- Diagnostic results provide evidence for path recommendations.
- Tutor output identifies source (curated or local_ai), content, optional generation and fallback metadata, and verification requirements.
- Mastery results include score, passing score, pass status, feedback and mastery verification; an explanation does not establish mastery.
- Progress provides mastery counts, available and locked concepts, attempts, next action and revision schedule.
- Normal JSON errors and validation schemas should be taken from live OpenAPI; clients must handle non-success responses, unavailable inference and timeouts.

## Regeneration

With the intended backend running, execute from the repository root:

```powershell
& .\backend\.venv\Scripts\python.exe docs/tools/regenerate_openapi.py --url http://127.0.0.1:18765/openapi.json
& .\backend\.venv\Scripts\python.exe docs/tools/validate_docs.py
```

If the production build disables the schema endpoint, use a current source backend at port 8000 (or specify its actual loopback OpenAPI URL). Regeneration requires a valid SYNAPSE schema and all expected operations; an invalid response leaves the old document untouched. Review the resulting diff; schema generation from a running executable does not prove it matches uncommitted source.
