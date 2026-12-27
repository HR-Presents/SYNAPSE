"""Fail-closed evidence presence/hash validator; never grants or enables release clearance."""
import argparse, datetime, hashlib, json, re, sys
from pathlib import Path
GATES = set(json.loads((Path(__file__).parent/"release-review-template.json").read_text())["gates"])
OLD = {"ebce46db9f33170f0cd2dc0a09c59a58e165b392379a4a57e928a5df2e7129a9",
       "d3dea9e13e18ebe3656ebe23319d70029962eef3e52fef56c049bc1dadb116bc"}
def sha(p):
    with p.open("rb") as f: return hashlib.file_digest(f,"sha256").hexdigest()
def check(review,artifact,base):
    errors=[]
    if not isinstance(review,dict): return ["Review must be an object"]
    if review.get("product")!="SYNAPSE" or review.get("version")!="0.1.0": errors.append("Product/version mismatch")
    actual=sha(artifact)
    if actual in OLD: errors.append("Historical internal artifact cannot clear new runtime gate")
    if review.get("candidate_sha256")!=actual: errors.append("Candidate hash mismatch")
    if not re.fullmatch(r"[0-9a-f]{40}",str(review.get("source_commit",""))): errors.append("Reviewed source commit required")
    if not isinstance(review.get("reviewer"),str) or not review["reviewer"].strip(): errors.append("Reviewer required")
    try: datetime.date.fromisoformat(review.get("review_date"))
    except (ValueError,TypeError): errors.append("Review date required")
    gates=review.get("gates",{})
    if not isinstance(gates,dict) or set(gates)!=GATES: return errors+["Gate inventory mismatch"]
    for key,r in gates.items():
        if not isinstance(r,dict) or r.get("status")!="reviewed" or not isinstance(r.get("evidence"),list) or not r["evidence"]:
            errors.append(key+": pending/missing evidence"); continue
        for ev in r["evidence"]:
            try:
                rel=ev["path"]; h=ev["sha256"]; p=Path(rel)
                if p.is_absolute() or ".." in p.parts or not re.fullmatch(r"[0-9a-f]{64}",h): raise ValueError("Unsafe reference/hash")
                f=(base/p).resolve()
                if not f.is_relative_to(base.resolve()) or not f.is_file() or f.stat().st_size==0 or sha(f)!=h:
                    raise ValueError("Missing/invalid evidence")
                if f==artifact.resolve(): raise ValueError("Artifact alone is not gate evidence")
            except Exception as exc: errors.append(key+": "+str(exc))
    return errors
def main():
    p=argparse.ArgumentParser(); p.add_argument("--review",required=True,type=Path); p.add_argument("--artifact",required=True,type=Path)
    a=p.parse_args()
    try: issues=check(json.loads(a.review.read_text(encoding="utf-8-sig")),a.artifact,a.review.resolve().parent)
    except Exception as e: p.exit(1,"[FAIL] "+str(e)+"\n")
    if issues:
        for issue in issues: print("[PENDING]",issue,file=sys.stderr)
        return 1
    print("[PASS] Review fields and referenced evidence hashes are structurally complete.")
    print("[NOTE] Human authorization and actual content/legal/security review still required. Guard unchanged.")
    return 0
if __name__=="__main__": raise SystemExit(main())
