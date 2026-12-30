"""Shared store and gateway to the isolated SKP reader."""
import gzip
import http.client
import socket
import uuid
import base64
import hashlib
import io
import os
import re
import zipfile
from pathlib import Path

from flask import Flask, Response, abort, request, send_file
import psycopg
from psycopg.types.json import Jsonb

from server import DOC, ROOT, STATIC, merge

app = Flask(__name__, static_folder=None)
app.config['MAX_CONTENT_LENGTH'] = 16_000_000
ORIGIN = os.environ.get('PUBLIC_ORIGIN', 'https://bkl.giaphucorp.vn')
html = (ROOT / 'index.html').read_text(encoding='utf8').replace(
    '<head>', '<head><meta name="gp-store" content="postgresql">', 1)
inline = ' '.join("'sha256-" + base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() + "'"
                  for s in re.findall(r'<script[^>]*>(.+?)</script>', html, re.S))


def connect():
    secret = os.environ.get('PGPASSWORD_FILE')
    kwargs = {'password': Path(secret).read_text().strip()} if secret else {}
    return psycopg.connect(connect_timeout=5, options='-c statement_timeout=15000', **kwargs)


def initialize():
    with connect() as db:
        db.execute("""CREATE TABLE IF NOT EXISTS documents (
            path text PRIMARY KEY, revision bigint NOT NULL, body jsonb,
            saved timestamptz NOT NULL DEFAULT now())""")
        db.execute("""CREATE TABLE IF NOT EXISTS model_scenes (
            id uuid PRIMARY KEY, packet bytea NOT NULL,
            created timestamptz NOT NULL DEFAULT now())""")
        db.execute("""CREATE TABLE IF NOT EXISTS history (
            path text NOT NULL, revision bigint NOT NULL, body jsonb,
            saved timestamptz NOT NULL, PRIMARY KEY(path,revision))""")


@app.after_request
def headers(response):
    response.headers['Cache-Control'] = 'no-store'
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['Referrer-Policy'] = 'no-referrer'
    response.headers['Content-Security-Policy'] = (
        "default-src 'self'; script-src 'self' " + inline +
        "; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; "
        "connect-src 'self'; object-src 'none'; "
        "base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
    return response


@app.get('/api/health')
def health():
    with connect() as db:
        db.execute('SELECT revision FROM documents LIMIT 1')
    return {'ok': True, 'database': 'postgresql', 'skp': 'server'}


class ReaderConnection(http.client.HTTPConnection):
    def connect(self):
        self.sock = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        self.sock.settimeout(self.timeout)
        self.sock.connect('/run/skp/reader.sock')


def error(message, status):
    return Response(message, status=status, mimetype='text/plain')


@app.post('/api/skp')
def upload():
    if request.headers.get('Origin') != ORIGIN or request.headers.get('X-BKL') != 'skp':
        abort(403)
    scene = request.headers.get('X-Scene', '-2')
    if not re.fullmatch(r'-[12]|[0-9]{1,5}', scene):
        abort(400)
    request.max_content_length = 64_000_000
    size = request.content_length
    if not size or size > request.max_content_length:
        return error('Chọn tệp SKP có dữ liệu, tối đa 64 MB.', 413)
    conn = ReaderConnection('localhost', timeout=90)
    try:
        conn.request('POST', '/read', body=request.stream,
                     headers={'Content-Length': str(size), 'X-Scene': scene})
        response = conn.getresponse()
        if response.status != 200:
            if response.status in (400, 408, 413, 422, 429):
                return error(response.read(1024), response.status)
            return error('Máy đọc SKP đang khởi động. Hãy thử lại.', 503)
        if not response.length or response.length > 96 << 20:
            return error('Mô hình quá lớn.', 413)
        packet = gzip.compress(response.read(), compresslevel=2)
    except (OSError, http.client.HTTPException):
        return error('Không kết nối được máy đọc SKP. Hãy thử lại.', 503)
    finally:
        conn.close()
    ident = uuid.uuid4()
    with connect() as db:
        db.execute('LOCK TABLE model_scenes IN SHARE ROW EXCLUSIVE MODE')
        db.execute("""DELETE FROM model_scenes s WHERE created < now()-interval '2 hours'
                   AND NOT EXISTS (SELECT 1 FROM documents d
                   WHERE d.path LIKE 'projects/%' AND d.body->>'previewId'=s.id::text)""")
        used = db.execute('SELECT coalesce(sum(octet_length(packet)),0) FROM model_scenes').fetchone()[0]
        if used + len(packet) > 2_000_000_000:
            return error('Kho mô hình đã đầy. Liên hệ quản trị viên.', 507)
        db.execute('INSERT INTO model_scenes(id,packet) VALUES (%s,%s)', (ident, packet))
    return Response(packet, mimetype='application/octet-stream',
                    headers={'Content-Encoding': 'gzip', 'X-Model': str(ident)})


@app.get('/api/models/<uuid:ident>')
def model(ident):
    with connect() as db:
        row = db.execute("""SELECT packet FROM model_scenes s WHERE id=%s AND EXISTS
                         (SELECT 1 FROM documents d WHERE d.path LIKE 'projects/%%'
                          AND d.body->>'previewId'=s.id::text)""", (ident,)).fetchone()
    if not row:
        abort(404)
    return Response(row[0], mimetype='application/octet-stream', headers={'Content-Encoding': 'gzip'})


def validate(path, body):
    if not isinstance(path, str) or len(path) > 200 or not DOC.fullmatch(path):
        abort(400)
    if path.split('/')[-1] in ('__proto__','constructor','prototype'):
        abort(400)
    if body is None:
        return
    if not isinstance(body, dict):
        abort(400)
    if path.startswith('projects/'):
        if not isinstance(body.get('ten'), str) or not body['ten'].strip():
            abort(400)
        zones, rows = body.get('kv'), body.get('rows')
        if not isinstance(zones, list) or not zones or not isinstance(rows, list):
            abort(400)
        for item in zones + rows:
            if not isinstance(item, dict) or not re.fullmatch(r'[-\w.]{1,120}', item.get('id','')):
                abort(400)
        ids = {z['id'] for z in zones}
        if len(ids) != len(zones) or not all(isinstance(z.get('ten'),str) for z in zones):
            abort(400)
        for row in rows:
            if row.get('zone') not in ids or not isinstance(row.get('d'),dict) or not isinstance(row.get('code'),str):
                abort(400)
            if not all(isinstance(v,(float,int)) for v in row['d'].values()):
                abort(400)
        if not isinstance(body.get('skip',[]),list):
            abort(400)
    merge({}, body)


@app.post('/api/gpta-projects')
def documents():
    if request.headers.get('Origin') != ORIGIN or request.headers.get('X-BKL') != 'documents':
        abort(403)
    payload = request.get_json()
    if not isinstance(payload, dict):
        abort(400)
    changes, versions = payload.get('changes'), payload.get('versions')
    if not isinstance(changes,list) or len(changes)>1000 or not isinstance(versions,dict):
        abort(400)
    try:
        updates = {}
        for path, body in changes:
            validate(path,body)
            updates[path] = body
        with connect() as db:
            if not changes:
                rows = db.execute('SELECT path,body,revision FROM documents').fetchall()
                return {'data': {k:v for k,v,_ in rows if v is not None},
                        'versions': {k:n for k,_,n in rows}}
            # Serialize modifications, including the first write to a previously absent path.
            db.execute('LOCK TABLE documents IN SHARE ROW EXCLUSIVE MODE')
            saved = {}
            for path,body in updates.items():
                if path.startswith('projects/') and body and body.get('previewId') is not None:
                    ident = uuid.UUID(str(body['previewId']))
                    if str(ident) != body['previewId'] or not db.execute(
                            'SELECT 1 FROM model_scenes WHERE id=%s FOR SHARE', (ident,)).fetchone():
                        abort(400)
                old = db.execute('SELECT revision FROM documents WHERE path=%s',(path,)).fetchone()
                rev = old[0] if old else 0
                if versions.get(path,0) != rev:
                    abort(409)
                if old:
                    db.execute('INSERT INTO history SELECT * FROM documents WHERE path=%s',(path,))
                    db.execute('DELETE FROM history WHERE path=%s AND revision<=%s',(path,rev-30))
                elif body is None:
                    abort(400)
                db.execute("""INSERT INTO documents(path,revision,body) VALUES (%s,%s,%s)
                    ON CONFLICT(path) DO UPDATE SET revision=excluded.revision,
                    body=excluded.body,saved=now()""",
                    (path,rev+1,Jsonb(body) if body is not None else None))
                saved[path]=rev+1
            return {'data':updates, 'versions':saved}
    except (ValueError, TypeError, RecursionError, psycopg.DataError):
        abort(400)


@app.get('/reader.zip')
def reader():
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer,'w',zipfile.ZIP_DEFLATED) as z:
        for name in ['server.py','skp_reader.py','portable_reader.py','requirements.txt','Doc-SKP.cmd']:
            z.write(ROOT/name, name)
    buffer.seek(0)
    return send_file(buffer,download_name='GP-TA-Doc-SKP.zip',as_attachment=True)


@app.get('/')
@app.get('/<path:name>')
def assets(name='index.html'):
    if name == 'index.html':
        return html
    if name not in STATIC or name.endswith('.html'):
        abort(404)
    return send_file(STATIC[name])


if __name__ == '__main__':
    initialize()
