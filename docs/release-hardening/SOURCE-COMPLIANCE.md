# Corresponding source and native license acquisition

## What is already verified

The uploaded native evidence had matching SHA-256 on eight DLLs against local Python originals and reported valid Windows signatures. The original Python license is included byte-for-byte under licenses/native-runtime. Existing license evidence includes original Pystray GPL/LGPL, Certifi MPL notice, PyInstaller exception and all three font licenses. Existing source code licensing remains Apache 2.0 for original SYNAPSE contributions.

## Acquire exact Python-package candidates, without executing package builds

Use Acquire-SourceEvidence.ps1 in the upgrade folder. It invokes the installed packaging Python with the copied acquisition helper, retrieves exact-version release metadata from PyPI, accepts only a non-yanked sdist from files.pythonhosted.org, verifies its length/digest and reports matching installed Python source/data files. It does not call pip build/install, extract or execute an archive. For Pystray and Certifi, comparison against installed .py and .pem files helps determine source correspondence, but does not establish complete source or prove identity to frozen bytecode. Pillow and PyInstaller contain native/generated components that cannot be proven by this comparison. File hashes and metadata are recorded even when manual review remains.

A download digest verified against PyPI is integrity evidence from that registry, not a signature or proof that the audited binary was produced from it. If the release is missing, a source archive is unavailable, files mismatch or an installed version differs, the helper reports failure; do not silently choose another release. Retain exact patches, build inputs, and source archive when the library is modified. Repeat against the actual replacement build if versions change.

## LGPL route (Pystray 0.19.5)

- See the captured original LGPL v3 section 4 and GPL v3 section 6. The frozen package cannot be assumed to use a suitable replaceable shared-library mechanism.
- Select and document a corresponding-source/recombination route: provide library source and application code/data/tools needed to rebuild the combined work with an interface-compatible modified Pystray, under terms permitting the necessary modification and debugging.
- Include the original two license texts and prominent notice; include relevant installation information when required. Publish actual source availability details via a compliant distribution method, not an unverified URL.
- Use an isolated build environment to make a small harmless change to a source library (e.g., a test-only diagnostic message), build from reviewed source, prove the changed library is present and runs, verify tray exit and learner-state preservation, and retain build/test logs. Do not change the working installed app.
- See ../REBUILD_COMPLIANCE.md for the existing procedure. No completed recombination test is claimed.

## MPL route (Certifi 2026.11.20 and any distributed MPL code)

Verify exact source distribution and bundle file; identify any MPL-covered modifications and preserve notices. Provide covered source and clear information on how recipients obtain it under MPL terms. Identify whether Lightning CSS, axe-core and pathspec are actually shipped; if not, their build/test-only use must not be confused with installer distribution. Maintain an actual source-access page/asset for every included covered component that requires it.

## Native sources and original licenses

Preserve the full collected Python license. For the historical CPython 3.12.10, start from https://www.python.org/downloads/release/python-31210/; verify the source release via published signature/SBOM/checksums from the official source, including externally bundled component provenance. For historical OpenSSL 3.0.16 start from https://openssl-library.org/source/old/3.0/ and verify the archived release and publisher signature; retain LICENSE.txt and NOTICE (if present) from the exact archive. For SQLite 3.49.1 use https://www.sqlite.org/2025/ and the official release/download records; verify publisher-provided hashes/signatures where available. For libffi first identify its actual Windows distribution version using the CPython Windows build dependency records; do not assume the DLL suffix is the library version. Obtain exact upstream original notice for each separately bundled dependency and each codec in the Pillow build.

The source downloader deliberately does not claim or fabricate hashes for these native archives and does not download unverified versions automatically. Record source URL, trusted expected digest/signature, actual SHA-256, original notice files, modifications and how native inputs map to shipped binary hashes. Microsoft redistributable rights depend on applicable terms; use the actual Python distribution's Microsoft provision plus applicable Microsoft license documentation and verify eligibility. Do not rely on a generic open-source license alone.

## References

- https://www.gnu.org/licenses/lgpl-3.0.html
- https://www.gnu.org/licenses/gpl-3.0.html
- https://www.mozilla.org/en-US/MPL/2.0/
- https://www.mozilla.org/en-US/MPL/2.0/FAQ/
- https://learn.microsoft.com/en-us/cpp/windows/redistributing-visual-cpp-files

This procedure is technical preparation, not legal approval. Source acquisition is not completed merely by installing the upgrade.

### Optional native source acquisition helper

Acquire-NativeSource.ps1 supports the three historical identified versions (CPython 3.12.10, OpenSSL 3.0.16, SQLite 3.49.1). Supply the official archive URL and trusted publisher SHA-256 obtained independently; the tool rejects unexpected domains, versions in URL, and digest mismatch, then reads original license/notice candidates without extracting executable archive members. It writes only a new build evidence directory. Example form, substituting reviewed values:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\Acquire-NativeSource.ps1 -Component openssl -Url 'REVIEWED-EXACT-ARCHIVE-URL' -ExpectedSha256 'PUBLISHER-VERIFIED-SHA256'
```

No download is performed by Apply-Upgrade. Verify publisher signatures and provenance separately; use the method for the *new* selected runtime as appropriate after updating the reviewed version list. The optional helper is not a proof of binary correspondence.
