# Third-party distribution compliance — release gate

Evidence: December 26, 2026 audit artifacts. This is technical compliance preparation, not legal approval. The source project LICENSE and NOTICE remain unchanged.

## Evidence and scope

- License audit ZIP SHA-256: d3a73d24e41e9fb7e26bc13ce6a19d775423a10604099f309c15b28674d18b15.
- License evidence ZIP SHA-256: 91510eadb7472a92a5b4cdf8c34beaf45a51244985661dbb3d4be6efe2007d19.
- Hardened executable SHA-256: EBCE46DB9F33170F0CD2DC0A09C59A58E165B392379A4A57E928A5DF2E7129A9.
- 49 backend distributions; 63 packaging distributions; 357 npm lock entries (overlapping environments are not unique dependencies).
- 113 backend, 128 packaging, 322 frontend original texts. All three font notices collected.
- Desktop evidence: 198 files, frozen module listing. The supplied file list records sizes, not all per-file hashes. Revalidate the actual staged binary and generate a complete final hash inventory.
- No dependency, model, source ownership or legal permission is inferred merely from package metadata.

## Distribution review

| Component | Observed | Required evidence before public distribution |
|---|---|---|
| Pystray 0.19.5 | Frozen | Original GPL/LGPL notices; exact corresponding source, recombination materials and demonstration |
| Certifi 2026.11.20 | Frozen, cacert.pem | MPL notices and source availability, exact version/provenance |
| PyInstaller 6.22.3 | Bootloader and runtime hooks | Preserve captured COPYING and applicable hook notices; review any modifications |
| Pillow 13.0.0 | PIL modules and native extensions | Pillow notice plus applicable embedded AVIF, image, color, font and compression libraries; review advisory disposition |
| Python 3.12.10 | python312.dll / base library | Exact runtime origin and complete bundled LICENSE/third-party notices |
| OpenSSL, libffi, SQLite | DLLs | Exact build origin, version, license/notice and component-specific obligations |
| Microsoft VC runtimes | VCRUNTIME DLLs | Verify source, permitted redistribution and applicable Microsoft terms |
| Fonts | Three font families in compiled assets | Preserve original OFL notices; confirm no unreviewed modified fonts |
| Frontend JS/CSS | Vite output | Identify actual dependency modules shipped; preserve license notices and review source obligations only where included |
| NSIS | Installer technology | Verify installer engine/plugins and applicable redistribution terms |
| Curriculum, logos, content | Application assets | Verify ownership or permission, including contributor authorization |
| Ollama and Qwen | External local provider in observed runtime | No model weights observed in audited desktop; review if redistribution changes |

The evidence inventory includes axe-core, Lightning CSS, caniuse-lite, and other build/test dependencies. Installed or locked does not prove shipped. Conversely frozen modules include pytest, mypy, setuptools, wheel and pygments; these should be reviewed before any future rebuild. Do not change the working executable merely to reduce size.

## LGPL v3 — selected preparation path

The audited Pystray module is frozen, so an ordinary assertion that users can replace a dynamic library is not established. Prepare a corresponding-source and recombination route under LGPL v3 section 4(d)(0), subject to maintainer/legal review:

1. Acquire the exact Pystray 0.19.5 source used for the binary, with original licensing and any patches; compare package provenance and archive hashes. Do not assume a newly downloaded upstream archive matches the frozen binary.
2. Supply the minimal corresponding source for the covered library and the corresponding SYNAPSE application code/data/build utilities needed to recreate the combined work with a modified library, under suitable terms.
3. Include the original LGPL and GPL texts and prominent library usage notice; ensure distribution terms do not restrict relevant modifications or reverse engineering for debugging.
4. Include installation information if required for the chosen distribution circumstances.
5. Demonstrate that an interface-compatible modified Pystray can be substituted in a clean source build and that tray start/exit, health and learner state remain functional. Record the outcome, source archive hashes, build logs and final executable hash.
6. Publish or provide the required source materials by an appropriate GPL section 6 method; document accessible source locations and availability terms in the final notices. A generic repository link alone is not proof that the exact source and build materials are available.

If the team chooses a suitable shared-library mechanism instead, demonstrate compatibility and replacement at runtime and reassess the remaining notice and source obligations. Do not assert that open-sourcing SYNAPSE alone resolves LGPL compliance.

## Source and build evidence checklist

See REBUILD_COMPLIANCE.md. The prior local source HEAD was 8f26466a8b97fa6ac70810d2a7d71a07468c36d6 with uncommitted application changes. A Git archive of that HEAD is not necessarily the corresponding application source. Record a reviewed source snapshot including intended staged/unstaged changes and packaging source without secrets or learner data.

## Gate status — initially pending

- [ ] Exact Pystray corresponding source and recombination materials obtained and verified.
- [ ] Modified-library rebuild and functional acceptance recorded.
- [ ] MPL source locations/terms confirmed for distributed components.
- [ ] Native runtime and NSIS provenance and original terms acquired; Microsoft redistribution eligibility confirmed.
- [ ] JS/CSS and native component distribution inventory reconciled with final artifact.
- [ ] All third-party obligations, missing notices, model/content rights and contributor authorization reviewed.
- [ ] Notices updated from review draft with actual source locations.
- [ ] Final installer built from reviewed materials, artifact hashes and license inventory verified.
- [ ] Internal upgrade, uninstall/reinstall and clean-machine acceptance completed with backed-up synthetic learner data.
- [ ] New dependency/security scans and remote CI completed; release approved by maintainers.

## Reference material

- Original captured Pystray GPL and LGPL texts in licenses/packaging; LGPL section 4 and GPL section 6 are relevant.
- https://www.gnu.org/licenses/lgpl-3.0.html
- https://www.mozilla.org/en-US/MPL/2.0/
- https://www.mozilla.org/en-US/MPL/2.0/FAQ/
- https://learn.microsoft.com/en-us/cpp/windows/redistributing-visual-cpp-files
- Original PyInstaller COPYING in licenses/packaging identifies the bootloader exception and runtime-hook terms.

These notes are not a replacement for reviewing the actual applicable licenses and the exact binaries distributed.
