# Audit evidence register

This register summarizes terminal evidence supplied by Haziq on December 26, 2026. It is not an independent new repository inspection or runtime test.

| Evidence | Observed result |
|---|---|
| Live API | Healthy production version 0.1.0; 20 subjects |
| Same-origin and CORS | Health through Vite proxy; OPTIONS 200 with allowed development origin |
| Initial live learning | 4/5; Qwen timed out and curated fallback returned |
| Subsequent cold starts | 3/3; inference 4.971, 4.773, 4.516 seconds |
| Full live browser | 30/30, including successful Qwen generation |
| Backend persistence | Two subjects, 48 diagnostic responses, 2 active attempts; integrity ok |
| Desktop suite | 25/25; health persisted |
| Packaged AI and learning | Curated and local_ai; 8.924 s inference, mastery unverified before assessment |
| Backend regression | 1041 passes, one deprecation warning |
| Source/history secrets | 278 source files and 59 commits scanned; no leaks reported |
| Python dependency remediation | Backend/lockfile audits exit 0; packaging Pillow advisory remained |
| Completed mastery | 5/5 independent answers, 12.5% mastery, three unlocks and scheduled revision |
| Hardened restart | 36/36 comparisons, SQLite integrity ok |
| Installer compile | 198 packaged files, 28,439,344 bytes; missing LegalCopyright warning and unsigned |
| Installer upgrade | 198/198 file hashes and 36/36 learner state comparisons pass |
| Public release | Earlier audit: no tags or releases; main/develop at foundation |

## Artifact identities from the supplied manifest

- Local source HEAD: 8f26466a8b97fa6ac70810d2a7d71a07468c36d6; worktree not clean.
- Hardened desktop SHA-256: EBCE46DB9F33170F0CD2DC0A09C59A58E165B392379A4A57E928A5DF2E7129A9.
- Final installer SHA-256: 8E2B3B4E9D309D95F2FBF7E12E8464AF3D7C7BE532A3A90984E6465C9EC56532.
- Installer acceptance path: build/installer-acceptance-20261226-214721 (reported local path).
- The original manifest recorded installer_lifecycle_verified=false. In-place upgrade later passed; clean install and uninstall/reinstall remain unverified.

## Repository snapshot

Earlier public branch listing: main and develop 4582dd0, feat/backend-ai 7a43774, feat/frontend-product 08e5562. Local release/constructed-2026 included staged, unstaged and untracked integration changes. Neither this document nor the upgrade automatically commits, pushes or publishes.

## Limits

No independent source reinspection, current GitHub release query, third-party security certification, cross-device performance benchmark, comprehensive human accessibility testing or curriculum accreditation was performed for this documentation. Consult the actual saved evidence before publishing.
