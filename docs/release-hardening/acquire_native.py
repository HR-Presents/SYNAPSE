"""Acquire a reviewed exact native archive and extract candidate license bytes only."""
import argparse,hashlib,json,re,tarfile,zipfile
from pathlib import Path,PurePosixPath
from urllib.parse import urlsplit
from urllib.request import Request,build_opener,HTTPRedirectHandler

VERSIONS={"cpython":"3.12.10","openssl":"3.0.16","sqlite":"3.49.1"}
HOSTS={"cpython":{"www.python.org","python.org"},
       "openssl":{"openssl-library.org","www.openssl-library.org","github.com","release-assets.githubusercontent.com"},
       "sqlite":{"sqlite.org","www.sqlite.org"}}
MAX=150*1024*1024

class GuardedRedirect(HTTPRedirectHandler):
    def __init__(self,hosts): self.hosts=hosts
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        verify_url(newurl,self.hosts)
        return super().redirect_request(req,fp,code,msg,headers,newurl)
def verify_url(url,hosts):
    u=urlsplit(url)
    if u.scheme!="https" or u.hostname not in hosts or u.username or u.password or u.port not in (None,443):
        raise ValueError("Unapproved source origin")
def sha(data): return hashlib.sha256(data).hexdigest()
def main():
    a=argparse.ArgumentParser(); a.add_argument("--component",choices=VERSIONS,required=True)
    a.add_argument("--url",required=True); a.add_argument("--expected-sha256",required=True)
    a.add_argument("--output",required=True,type=Path); p=a.parse_args()
    try:
        h=p.expected_sha256.lower()
        if not re.fullmatch(r"[0-9a-f]{64}",h): raise ValueError("Trusted publisher SHA-256 required")
        hosts=HOSTS[p.component]; verify_url(p.url,hosts)
        # The reviewed URL/digest must identify the stated exact release; no guessing.
        names={"cpython":"3.12.10","openssl":"3.0.16","sqlite":"3490100"}
        if names[p.component] not in urlsplit(p.url).path and VERSIONS[p.component] not in urlsplit(p.url).path:
            raise ValueError("URL does not identify requested historical release")
        with build_opener(GuardedRedirect(hosts)).open(Request(p.url,headers={"User-Agent":"SYNAPSE-native-evidence/0.1"}),timeout=90) as r:
            raw=r.read(MAX+1)
        if len(raw)>MAX or sha(raw)!=h: raise ValueError("Native archive hash/size rejected")
        out=p.output.resolve(); out.mkdir(parents=True,exist_ok=False)
        filename=PurePosixPath(urlsplit(p.url).path).name
        if not re.fullmatch(r"[A-Za-z0-9._+-]+",filename): raise ValueError("Unexpected filename")
        archive=out/filename; archive.write_bytes(raw)
        records=[]
        def visit(name,size,get):
            base=PurePosixPath(name).name
            if not re.match(r"^(license|licence|copying|notice|copyright)",base,re.I): return
            if size>4*1024*1024 or len(records)>=1000: raise ValueError("License candidate bounds exceeded")
            data=get()
            if len(data)!=size: raise ValueError("Truncated member")
            f=f"{len(records)+1:04d}-"+re.sub(r"[^A-Za-z0-9._-]","_",base)
            (out/"license-candidates").mkdir(exist_ok=True)
            (out/"license-candidates"/f).write_bytes(data)
            records.append({"archive_member":name,"file":"license-candidates/"+f,"sha256":sha(data)})
        if zipfile.is_zipfile(archive):
            with zipfile.ZipFile(archive) as z:
                for m in z.infolist():
                    if not m.is_dir(): visit(m.filename,m.file_size,lambda m=m:z.read(m))
        else:
            with tarfile.open(archive,"r:*") as t:
                for m in t:
                    if m.isfile():
                        def get(m=m):
                            with t.extractfile(m) as f: return f.read(4*1024*1024+1)
                        visit(m.name,m.size,get)
        (out/"native-source-evidence.json").write_text(json.dumps({"component":p.component,"version":VERSIONS[p.component],"url":p.url,"expected_sha256":h,"actual_sha256":sha(raw),"license_candidates":records,"status":"manual provenance and publisher signature review pending"},indent=2)+"\n")
        print(f"[PASS] Exact requested archive matches supplied digest; {len(records)} candidate original notice files")
        print("[PENDING] Publisher authenticity, binary source correspondence, applicability and redistribution review")
    except Exception as e: a.exit(1,"[FAIL] "+str(e)+"\n")
if __name__=="__main__": main()
