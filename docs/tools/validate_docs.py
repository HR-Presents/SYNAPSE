"""Validate required documents, local Markdown links, fences and the OpenAPI inventory."""
import argparse
import json
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlsplit
from regenerate_openapi import validate_contract

ROOT = Path(__file__).resolve().parents[2]
REQUIRED = (
    "README.md", "ARCHITECTURE.md", "API_CONTRACT.md", "PROJECT_SPEC.md",
    "SECURITY.md", "CONTRIBUTING.md", "CHANGELOG.md", "PROGRESS.md", "TASKS.md",
    "docs/INSTALLATION.md", "docs/LEARNING_MODEL.md", "docs/TESTING.md",
    "docs/RELEASE.md", "docs/PRIVACY.md", "docs/AUDIT_EVIDENCE.md",
)
LINK = re.compile(r"(?<!\!)\[[^\]\n]+\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")


def validate(root, skip_openapi=False, require_license=True):
    errors = []
    diagrams = 0
    for name in REQUIRED:
        path = root / name
        if not path.is_file():
            errors.append(f"Missing document: {name}")
            continue
        content = path.read_text(encoding="utf-8-sig")
        if not content.startswith("# "):
            errors.append(f"No top-level heading: {name}")
        fence = None
        for num, line in enumerate(content.splitlines(), 1):
            match = re.match(r"^\s*(`{3,}|~{3,})(.*)$", line)
            if match:
                marker, info = match.groups()
                if fence is None:
                    fence = marker
                    if info.strip() == "mermaid":
                        diagrams += 1
                elif marker[0] == fence[0] and len(marker) >= len(fence) and not info.strip():
                    fence = None
                continue
            if fence:
                continue
            for ref in LINK.findall(line):
                parsed = urlsplit(ref)
                if parsed.scheme or parsed.netloc or not parsed.path:
                    continue
                target = (path.parent / unquote(parsed.path)).resolve()
                if not target.is_relative_to(root.resolve()) or not target.exists():
                    errors.append(f"{name}:{num}: broken local link {ref}")
        if fence:
            errors.append(f"{name}: unclosed code fence")
    if diagrams < 4:
        errors.append("Expected at least four Mermaid diagram blocks")
    if require_license:
        for name in ("LICENSE", "NOTICE"):
            if not (root / name).is_file():
                errors.append(f"Missing existing {name}")
    if not skip_openapi:
        try:
            count = validate_contract(json.loads((root / "docs/api/openapi.json").read_text(encoding="utf-8-sig")))
            print(f"[PASS] OpenAPI operation inventory ({count} paths)")
        except Exception as exc:
            errors.append(f"OpenAPI: {exc}")
    else:
        print("[PENDING] OpenAPI not validated (explicit skip)")
    if errors:
        for error in errors:
            print("[FAIL]", error, file=sys.stderr)
        raise ValueError(f"{len(errors)} documentation findings")
    print(f"[PASS] {len(REQUIRED)} documents and {diagrams} Mermaid blocks structurally checked")
    print("[NOTE] Mermaid rendering, external links and semantic accuracy are not verified by this checker")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--skip-openapi", action="store_true")
    args = parser.parse_args()
    try:
        validate(ROOT, args.skip_openapi)
    except Exception as exc:
        parser.exit(1, str(exc) + "\n")


if __name__ == "__main__":
    main()
