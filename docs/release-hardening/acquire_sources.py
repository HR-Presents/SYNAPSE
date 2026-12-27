"""Download exact candidate sdists, verify registry digests, compare installed source/data.
No pip, build hooks, extraction, package import or installation.
"""
import argparse, hashlib, importlib.metadata as md, json, re, tarfile, zipfile
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath
from urllib.parse import urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler

TARGETS = {"pystray": ("0.19.5","pystray"), "certifi": ("2026.11.20","certifi"),
           "pillow": ("13.0.0","PIL"), "pyinstaller": ("6.22.3","PyInstaller")}
MAX_SOURCE = 200 * 1024 * 1024
MAX_MEMBER = 16 * 1024 * 1024

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        raise ValueError("Unexpected redirect; verify publisher URL manually")

def sha(data): return hashlib.sha256(data).hexdigest()

def fetch(url, host, limit):
    u=urlsplit(url)
    if u.scheme!="https" or u.hostname!=host or u.username or u.password or u.port not in (None,443):
        raise ValueError("Unexpected download origin")
    with build_opener(NoRedirect()).open(Request(url,headers={"User-Agent":"SYNAPSE-source-evidence/0.1"}),timeout=60) as r:
        data=r.read(limit+1)
    if len(data)>limit: raise ValueError("Download exceeds limit")
    return data

def archive_hashes(path, requested):
    """Read only matching regular members, never extract or execute archive."""
    result={}
    def accept(name,size,read):
        p=PurePosixPath(name)
        if p.is_absolute() or ".." in p.parts or "\\" in name: raise ValueError("Unsafe archive member")
        matches=[rel for rel in requested if name==rel or name.endswith("/"+rel)]
        if not matches: return
        if size>MAX_MEMBER: raise ValueError("Source member too large")
        data=read()
        if len(data)!=size: raise ValueError("Truncated source member")
        for rel in matches: result.setdefault(rel,[]).append({"member":name,"sha256":sha(data)})
    if zipfile.is_zipfile(path):
        with zipfile.ZipFile(path) as z:
            if len(z.infolist())>100000: raise ValueError("Too many members")
            for m in z.infolist():
                if not m.is_dir(): accept(m.filename,m.file_size,lambda m=m:z.read(m))
    else:
        with tarfile.open(path,"r:*") as t:
            for i,m in enumerate(t):
                if i>100000: raise ValueError("Too many members")
                if m.isfile():
                    def get(m=m):
                        with t.extractfile(m) as f: return f.read(MAX_MEMBER+1)
                    accept(m.name,m.size,get)
    return result

def collect(name,version,prefix,out):
    dist=md.distribution(name)
    if dist.version!=version: raise ValueError(f"Installed {dist.version} != expected {version}")
    metadata=json.loads(fetch(f"https://pypi.org/pypi/{name}/{version}/json","pypi.org",8*1024*1024))
    if metadata["info"]["version"]!=version: raise ValueError("Registry version mismatch")
    candidates=[x for x in metadata["urls"] if x["packagetype"]=="sdist" and not x.get("yanked")]
    if len(candidates)!=1: raise ValueError("Expected exactly one non-yanked source archive")
    x=candidates[0]; file=x["filename"]; digest=x["digests"]["sha256"]
    if Path(file).name!=file or not re.fullmatch(r"[A-Za-z0-9._+-]+",file) or not re.fullmatch(r"[0-9a-f]{64}",digest):
        raise ValueError("Untrusted filename/hash")
    raw=fetch(x["url"],"files.pythonhosted.org",MAX_SOURCE)
    if len(raw)!=x["size"] or sha(raw)!=digest: raise ValueError("Source download hash/size mismatch")
    folder=out/name; folder.mkdir(); path=folder/file; path.write_bytes(raw)
    installed={}
    for entry in dist.files or []:
        rel=entry.as_posix()
        if rel.startswith(prefix+"/") and rel.endswith((".py",".pem")) and ".." not in PurePosixPath(rel).parts:
            f=Path(dist.locate_file(entry))
            if f.is_file(): installed[rel]=sha(f.read_bytes())
    if not installed: raise ValueError("No installed Python source/data files found")
    archived=archive_hashes(path,installed)
    checks=[]
    for rel,h in sorted(installed.items()):
        matches=[m for m in archived.get(rel,[]) if m["sha256"]==h]
        checks.append({"installed_relative":rel,"installed_sha256":h,"candidates":archived.get(rel,[]),
                       "exact_match":len(matches)==1})
    all_match=all(x["exact_match"] for x in checks)
    return {"package":name,"version":version,"archive":str(path.relative_to(out)).replace("\\","/"),
            "registry_url":x["url"],"registry_sha256":digest,"actual_sha256":sha(raw),
            "source_data_comparison":checks,"all_compared_files_match":all_match,
            "status":"candidate_acquired_not_correspondence_certified"}

def main():
    p=argparse.ArgumentParser(); p.add_argument("--output",type=Path,required=True); a=p.parse_args()
    out=a.output.resolve(); out.mkdir(parents=True,exist_ok=False)
    result={"timestamp":datetime.now(timezone.utc).isoformat(),"packages":[],"note":"Registry hash and source/data comparison only; frozen/native correspondence and legal review pending."}
    errors=0
    for name,(version,prefix) in TARGETS.items():
        try:
            r=collect(name,version,prefix,out); result["packages"].append(r)
            print(f"[PASS] {name} {version} source archive digest verified; installed source/data match: {r['all_compared_files_match']}")
            if name in ("pystray","certifi") and not r["all_compared_files_match"]: errors+=1
        except Exception as exc:
            result["packages"].append({"package":name,"version":version,"error":str(exc)})
            print("[PENDING]",name,exc); errors+=1
        (out/"source-evidence.json").write_text(json.dumps(result,indent=2)+"\n",encoding="utf-8")
    print("[PENDING] Correspondence to frozen binary, native source, LGPL/MPL obligations and rebuild acceptance")
    return 1 if errors else 0
if __name__=="__main__": raise SystemExit(main())
