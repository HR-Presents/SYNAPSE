# SYNAPSE v0.1.0 — Third-party notices (review draft)

HR-Presents distributes its original work under the repository's Apache-2.0 LICENSE and NOTICE. Third-party components retain their own terms. This notice collection does not alter those terms or represent completed legal clearance.

## Prominent LGPL notice

SYNAPSE uses Pystray 0.19.5 for desktop tray integration. Pystray is governed by the GNU Lesser General Public License version 3, as reported by the installed distribution. Original GPL and LGPL texts collected from the build environment are in licenses/packaging/0414-COPYING and licenses/packaging/0415-COPYING.LGPL. The previously audited executable embeds Pystray modules in its frozen archive. A compliant corresponding-source/recombination route must be completed before public distribution; see docs/THIRD_PARTY_COMPLIANCE.md in the source repository. No restriction on modifying LGPL-covered portions or reverse engineering for debugging those modifications is intended by this notice.

## Notice inventory

| Component | Evidence and disposition |
|---|---|
| PyInstaller 6.22.3 | Original COPYING in licenses/packaging/0412-COPYING.txt; bootloader exception, separate runtime-hook terms |
| Certifi 2026.11.20 | Original notice in licenses/packaging/0332-LICENSE; MPL-covered certificate bundle, source access review pending |
| Pillow 13.0.0 | Original collected license; review third-party native codec components individually |
| Inter 5.3.2 | OFL-1.1; licenses/frontend/0037-LICENSE |
| Manrope 5.3.2 | OFL-1.1; licenses/frontend/0038-LICENSE |
| Instrument Serif 5.3.1 | OFL-1.1; licenses/frontend/0036-LICENSE |
| Other Python and npm components | Original captured license and notice files indexed in licenses/original-license-index.json |
| CPython, OpenSSL, SQLite, libffi, VC runtime and other native components | Provenance, exact original texts, and redistribution terms pending; do not infer rights from presence in executable |
| Qwen model / Ollama | Observed external local service at loopback; model weights are not part of the audited desktop file inventory. If distributing them, review exact model and runtime licenses separately |

The 563 original files are a deliberately overinclusive evidence collection from the backend environment, packaging environment and installed frontend dependencies; development-only packages may be included as evidence, not as a claim of binary inclusion. File names are shortened for Windows paths, while the index preserves original evidence paths and SHA-256. Copyright and license text bytes are unchanged. The collection is not a complete inventory of transitive native components or a guarantee that every package has an original notice.

## Release hold

A public installer must not be distributed until corresponding-source/recombination materials, applicable native notices and redistribution rights are confirmed, the final binary is reconciled to the notices, and the maintainer acceptance gates are recorded. This internal review draft must be updated with actual source-access instructions and any missing notices before release.
