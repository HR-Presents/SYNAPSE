# Learning model and curriculum

## Curriculum

The live production topics endpoint returned these 20 subjects:

| Domain | Subjects |
|---|---|
| Computing foundations | Linux Fundamentals, Networking Fundamentals, Programming, Data Structures, Algorithms |
| Mathematics | Algebra, Geometry, Statistics |
| Sciences | Physics, Chemistry, Biology |
| Intelligence and security | AI Fundamentals, Machine Learning, Security Fundamentals, Network Security |
| Infrastructure | Cloud Computing, Docker, CI/CD |
| Business | Economics, Business Fundamentals |

Earlier inventories reported 160 concepts and lessons, 480 diagnostic questions and 800 baseline mastery questions. The mastery bank was subsequently expanded; the current exact total has not been re-counted for this documentation. Do not interpret subject count as independent academic validation.

## Adaptive cycle

1. Answer diagnostic questions; uncertainty and misconceptions inform the learning path.
2. Follow eligible concepts according to dependencies and diagnostic evidence.
3. Use curated explanations or optional local AI explanations, examples and hints.
4. Complete an independent mastery assessment. The tested Linux attempt had five questions and a passing score of 0.8.
5. Passing a concept unlocks eligible descendants and schedules review; failed attempts need targeted review.
6. Reopen progress, history, revision and notebook in the product UI.

```mermaid
flowchart LR
    D[Diagnostic evidence] --> P[Path recommendation]
    P --> T[Targeted instruction]
    T --> V[Independent verification]
    V --> R[Revision schedule and next concept]
    V -->|Needs review| T
```

The verified Linux synthetic learner passed 5/5, mastered linux.os, reached 12.5% (one of eight concepts), unlocked filesystem, shell and users, and received a three-day revision interval. This is a test fixture, not a measured human learning outcome. The 12.5% refers to learner mastery, not project completion.

## Trust boundaries

AI content may be incomplete or incorrect. Curated and AI tutor paths provide instruction; verified mastery comes from deterministic assessment. Course content, answer keys, misconceptions and prerequisites require independent review for coverage, fairness and correctness. Do not claim a pilot outcome until actual consented evaluation is conducted.
