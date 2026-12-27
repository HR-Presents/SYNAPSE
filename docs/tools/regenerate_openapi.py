"""Fetch and validate the live local SYNAPSE contract without writing learner data."""
import argparse
import json
import os
from pathlib import Path
import tempfile
from urllib.parse import urlsplit
from urllib.request import build_opener, ProxyHandler, HTTPRedirectHandler, Request

EXPECTED = {
    "/health": "get", "/health/intelligence": "get", "/topics": "get",
    "/sessions": "post", "/sessions/{session_id}": "get",
    "/knowledge-graph/{session_id}": "get", "/diagnostics/start": "post",
    "/diagnostics/answer": "post", "/diagnostics/{session_id}/results": "get",
    "/misconceptions/{session_id}": "get", "/learning-path/{session_id}": "get",
    "/tutor/explain": "post", "/mastery/start": "post", "/mastery/submit": "post",
    "/mastery/{session_id}/attempts/{attempt_id}": "get",
    "/mastery/retention/start": "post", "/progress/{session_id}": "get",
    "/topics/{topic_id}/lessons": "get",
    "/topics/{topic_id}/lessons/{concept_id}": "get",
    "/studio/ask": "post", "/studio/evaluation": "post",
}
ROOT = Path(__file__).resolve().parents[2]


def validate_contract(document):
    if not isinstance(document, dict):
        raise ValueError("OpenAPI document is not an object")
    if not str(document.get("openapi", "")).startswith("3."):
        raise ValueError("Expected OpenAPI 3.x")
    info = document.get("info", {})
    if "synapse" not in str(info.get("title", "")).lower():
        raise ValueError("Not a SYNAPSE API contract")
    if info.get("version") != "0.1.0":
        raise ValueError("Expected SYNAPSE version 0.1.0")
    paths = document.get("paths", {})
    if not isinstance(paths, dict):
        raise ValueError("Invalid paths object")
    # Parameter names may differ; method and path structure must match.
    import re
    normal = lambda s: re.sub(r"\{[^{}]+\}", "{}", s)
    normalized = {normal(k): v for k, v in paths.items()}
    absent = []
    for path, method in EXPECTED.items():
        operation = normalized.get(normal("/api/v1" + path), {})
        if not isinstance(operation, dict) or method not in operation:
            absent.append(f"{method.upper()} /api/v1{path}")
    if absent:
        raise ValueError("Missing expected operations: " + ", ".join(absent))
    return len(paths)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise ValueError("Refusing redirected OpenAPI response")


def fetch_contract(url):
    parts = urlsplit(url)
    if (parts.scheme != "http" or parts.hostname not in ("127.0.0.1", "localhost", "::1")
            or parts.username or parts.password or parts.fragment or parts.query):
        raise ValueError("Use an HTTP loopback OpenAPI URL only")
    opener = build_opener(ProxyHandler({}), NoRedirect())
    with opener.open(Request(url, headers={"Accept": "application/json"}), timeout=15) as res:
        raw = res.read(8 * 1024 * 1024 + 1)
    if len(raw) > 8 * 1024 * 1024:
        raise ValueError("OpenAPI response exceeds 8 MiB limit")
    document = json.loads(raw)
    validate_contract(document)
    return json.dumps(document, ensure_ascii=False, indent=2, sort_keys=True).encode("utf-8") + b"\n"


def atomic_write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, filename = tempfile.mkstemp(prefix=".synapse-", dir=path.parent)
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        os.replace(filename, path)
    finally:
        if os.path.exists(filename):
            os.unlink(filename)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:18765/openapi.json")
    args = parser.parse_args()
    try:
        data = fetch_contract(args.url)
        path = ROOT / "docs/api/openapi.json"
        atomic_write(path, data)
        print(f"[PASS] Regenerated {path} from {args.url}")
    except Exception as exc:
        parser.exit(1, f"[FAIL] OpenAPI regeneration: {exc}\n")


if __name__ == "__main__":
    main()
