"""Local estimating app and SketchUp reader."""
import sqlite3, re
from contextlib import closing
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit, unquote
from pathlib import Path
import tempfile,sys,subprocess,shutil,threading,webbrowser,os,mimetypes,json
from urllib.request import urlopen

ROOT=Path(__file__).resolve().parent
HOST='127.0.0.1'
PORT=8768
ORIGIN=f'http://{HOST}:{PORT}'
SAMPLE=ROOT.parent/'Lau-1-AISu.skp'
LIMIT=200_000_000
LOCK=threading.BoundedSemaphore(2)
STATIC={p.name:p for p in ROOT.iterdir() if p.suffix.lower() in ('.js','.html','.css','.json')}
STATIC.update({'master/'+p.name:p for p in (ROOT/'master').iterdir() if p.suffix in ('.js','.html','.json','.css')})
STATIC.update({'vendor/'+p.name:p for p in (ROOT/'vendor').iterdir() if p.suffix in ('.js','.woff2') or p.name=='gia-phu.jpg'})
STATIC.update({p.relative_to(ROOT).as_posix():p for p in (ROOT/'Van-ban-BXD').rglob('*') if p.suffix in ('.json','.pdf')})

DATA=ROOT/'du-lieu'/'gp-ta.sqlite3'
DOC=re.compile(r'(?:gpta/(?:gia|ck|dm|nk|cauhinh)/[-\w.]+|projects/[-\w.]+)')

def merge(old,patch):
    if not isinstance(patch,dict): return patch
    data=old.copy() if isinstance(old,dict) else {}
    for key,value in patch.items():
        if key in ('__proto__','constructor','prototype'): raise ValueError
        data[key]=merge(data.get(key),value)
    return data

def documents(changes):
    if not isinstance(changes,list): raise ValueError
    DATA.parent.mkdir(exist_ok=True)
    with closing(sqlite3.connect(DATA,timeout=12)) as db, db:
        db.execute("CREATE TABLE IF NOT EXISTS docs(path TEXT PRIMARY KEY, body TEXT NOT NULL)")
        if not changes:
            return {k:json.loads(v) for k,v in db.execute('SELECT path,body FROM docs')}
        db.execute('BEGIN IMMEDIATE')
        result={}
        for path,patch in changes:
            if not DOC.fullmatch(path): raise ValueError
            if patch is None:
                db.execute('DELETE FROM docs WHERE path=?',(path,))
                result[path]=None
                continue
            if not isinstance(patch,dict): raise ValueError
            result[path]=merge({},patch)
            db.execute('INSERT OR REPLACE INTO docs VALUES (?,?)',(path,json.dumps(result[path],ensure_ascii=False,allow_nan=False)))
        return result

def local_asset(key):
    # Existing local sessions can serve newly deployed scripts without a restart.
    if key in STATIC:
        return STATIC[key]
    if re.fullmatch(r'(?:master/)?[A-Za-z0-9_-]+(?:[.][A-Za-z0-9_-]+)*[.](?:js|css)',key):
        path=ROOT/key
        if path.is_file() and path.resolve()==path:
            return path
    return None


class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def reply(self,status,body,kind='text/plain; charset=utf-8'):
        if isinstance(body,str): body=body.encode()
        file=isinstance(body,Path)
        self.send_response(status)
        self.send_header('Content-Type',kind)
        self.send_header('Content-Length',str(body.stat().st_size if file else len(body)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        if not isinstance(self,Reader): self.send_header('Cross-Origin-Resource-Policy','same-origin')
        self.send_header('X-Frame-Options','SAMEORIGIN' if file and body.parent==ROOT/'master' else 'DENY')
        self.end_headers()
        if file:
            with body.open('rb') as f: shutil.copyfileobj(f,self.wfile)
        else: self.wfile.write(body)

    def do_GET(self):
        if self.headers.get('Host')!=f'{HOST}:{PORT}': return self.reply(403,'Host')
        key=unquote(urlsplit(self.path).path)[1:] or 'index.html'
        if key=='master/index.html': key='index.html'
        if key=='api/health': return self.reply(200,'bkl-skp-local')
        p=local_asset(key)
        if not p or not p.is_file(): return self.reply(404,'Không tìm thấy')
        mime='text/javascript' if p.suffix=='.js' else mimetypes.guess_type(p.name)[0]
        self.reply(200,p,mime or 'application/octet-stream')

    def do_POST(self):
        # Optional offline geometry for legacy projects. Never resolve a client-supplied SKP path.
        if self.path=='/api/project-preview':
            if (self.headers.get('Host')!=f'{HOST}:{PORT}' or self.headers.get('Origin')!=ORIGIN
                or self.headers.get('X-BKL')!='preview'):
                return self.reply(403,'Origin')
            key=self.headers.get('X-Project','')
            if not re.fullmatch(r'[0-9a-f-]{36}',key): return self.reply(400,'Project')
            saved=documents([]).get('projects/'+key)
            path=ROOT/'du-lieu'/'previews'/(key+'.bin')
            if not saved or saved.get('modelHash') or not path.is_file(): return self.reply(404,'Preview')
            return self.reply(200,path,'application/octet-stream')
        if self.path=='/api/gpta-projects':
            if self.headers.get('Host')!=f'{HOST}:{PORT}' or self.headers.get('Origin')!=ORIGIN or self.headers.get('X-BKL')!='documents':
                return self.reply(403,'Origin')
            try:
                n=int(self.headers['Content-Length'])
                if n<2 or n>16000000: raise ValueError
                data=documents(json.loads(self.rfile.read(n)))
                return self.reply(200,json.dumps(data,ensure_ascii=False),'application/json; charset=utf-8')
            except (ValueError,TypeError,RecursionError): return self.reply(400,'Dữ liệu không hợp lệ')
            except (OSError,sqlite3.Error): return self.reply(500,'Không lưu được dữ liệu')
        if (self.headers.get('Host')!=f'{HOST}:{PORT}' or self.headers.get('Origin')!=ORIGIN
            or self.headers.get('X-BKL')!='skp' or self.path not in ('/api/skp','/api/lau-1')):
            return self.reply(403,'Hãy mở ứng dụng bằng start.cmd.')
        try:
            size=int(self.headers.get('Content-Length','0'))
            scene=int(self.headers.get('X-Scene','-1'))
        except ValueError: return self.reply(400,'Dữ liệu không hợp lệ.')
        if size<0 or size>LIMIT: return self.reply(413,'Giới hạn tệp là 200 MB.')
        if not LOCK.acquire(False): return self.reply(429,'Đang đọc mô hình khác. Hãy thử lại sau.')
        try:
            with tempfile.TemporaryDirectory(prefix='bkl-') as tmp:
                inp,out=Path(tmp)/'input.skp',Path(tmp)/'model.bin'
                if self.path=='/api/lau-1':
                    if not SAMPLE.is_file() or SAMPLE.stat().st_size>LIMIT:
                        return self.reply(404,'Hãy chọn tệp SKP trong thư mục Downloads.')
                    shutil.copyfile(SAMPLE,inp)
                else:
                    self.connection.settimeout(30)
                    with inp.open('wb') as f:
                        while size:
                            piece=self.rfile.read(min(1024*1024,size))
                            if not piece: return self.reply(400,'Tệp tải lên chưa đầy đủ.')
                            f.write(piece)
                            size-=len(piece)
                with inp.open('rb') as f:
                    if b'SketchUp' not in f.read(100).replace(b'\0',b''):
                        return self.reply(400,'Nội dung tệp không phải mô hình SketchUp.')
                py=str(Path(sys.executable).with_name('python.exe'))
                sdk=any((Path(os.environ['ProgramFiles'])/'SketchUp').glob('SketchUp 20*/SketchUp/SketchUpAPI.dll'))
                args=['skp_reader.py',str(inp),str(out),str(scene)] if sdk else ['portable_reader.py',str(inp),str(scene),str(out)]
                proc=subprocess.run([py,'-I',str(ROOT/args[0]),*args[1:]],
                    cwd=tmp,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,timeout=150,creationflags=subprocess.CREATE_NO_WINDOW)
                if proc.returncode or not out.exists():
                    msg='Không đọc được mô hình. Kiểm tra tệp SKP và phiên bản SketchUp.'
                    for marker,desc in [(b'NO_SDK','Cần cài SketchUp trên máy này.'),(b'numpy','Thiếu thư viện NumPy của Python.'),(b'EMPTY','Cảnh không có hình học hiển thị.'),(b'TOO_BIG','Mô hình quá chi tiết. Hãy lưu từng phần nhỏ hơn.')]:
                        if marker in proc.stderr: msg=desc
                    return self.reply(422,msg)
                self.reply(200,out,'application/octet-stream')
        except subprocess.TimeoutExpired: self.reply(408,'Đọc quá 150 giây. Hãy thử tệp nhỏ hơn.')
        except (BrokenPipeError,ConnectionResetError): pass
        finally: LOCK.release()

class Reader(Handler):
    """Loopback only. Never expose local projects, documents or the sample file."""
    def allowed(self):
        return (self.path=='/api/skp' and self.headers.get('Host')==f'{HOST}:{PORT}'
                and self.headers.get('Origin')==ORIGIN)

    def end_headers(self):
        if self.allowed():
            self.send_header('Access-Control-Allow-Origin',ORIGIN)
            self.send_header('Cross-Origin-Resource-Policy','cross-origin')
        super().end_headers()

    def do_OPTIONS(self):
        if not self.allowed(): return self.reply(403,'Origin')
        self.send_response(204)
        self.send_header('Access-Control-Allow-Methods','POST')
        self.send_header('Access-Control-Allow-Headers','X-BKL,X-Scene,Content-Type')
        self.send_header('Access-Control-Allow-Private-Network','true')
        self.end_headers()

    def do_GET(self):
        self.reply(404,'SKP only')

    def do_POST(self):
        if not self.allowed(): return self.reply(403,'Origin')
        super().do_POST()


if __name__=='__main__' and '--reader' in sys.argv:
    PORT=8769
    ORIGIN='https://bkl.giaphucorp.vn'
    print('GP-TA | Doc SKP cho',ORIGIN,'| Giu cua so nay mo.')
    ThreadingHTTPServer((HOST,PORT),Reader).serve_forever()
elif __name__=='__main__':
    # A pre-BoQ server may already own 8768 and only know its startup assets.
    # Keep it running and open the updated app against the same SQLite database.
    class LocalHTTPServer(ThreadingHTTPServer):
        # On Windows SO_REUSEADDR can bind to another live listener.
        allow_reuse_address=False
        # Chromium can request all the project scripts on a cold start.
        request_queue_size=64

    for port in (8768,8771):
        PORT=port
        ORIGIN=f'http://{HOST}:{PORT}'
        url=ORIGIN+'/#boc-khoi-luong'
        try:
            server=LocalHTTPServer((HOST,PORT),Handler)
        except OSError:
            if urlopen(ORIGIN+'/api/health',timeout=2).read()!=b'bkl-skp-local': raise
            try:
                with urlopen(ORIGIN+'/klct.js',timeout=2) as response:
                    if not response.read(100): raise OSError('Empty KLCT')
            except OSError:
                if port==8768: continue
                raise
            if '--quiet' not in sys.argv: webbrowser.open(url)
            break
        if '--quiet' not in sys.argv: webbrowser.open(url)
        server.serve_forever()
        break
