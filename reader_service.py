"""Internal Linux service with no database access or persistent file storage."""
import re
import subprocess
import sys
import tempfile
import threading
from pathlib import Path

from flask import Flask, Response, request

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 64_000_000
slot = threading.Lock()


def error(message, status):
    return Response(message, status=status, mimetype='text/plain')


@app.post('/read')
def read():
    index = request.headers.get('X-Scene', '')
    if not re.fullmatch(r'-[12]|[0-9]{1,5}', index):
        return error('Cảnh không hợp lệ.', 400)
    if not slot.acquire(blocking=False):
        return error('Máy chủ đang đọc mô hình khác. Vui lòng thử lại sau.', 429)
    try:
        with tempfile.TemporaryDirectory() as tmp:
            src = Path(tmp)/'upload.skp'
            dest = Path(tmp)/'scene.bin'
            with src.open('wb') as f:
                while chunk := request.stream.read(1 << 20):
                    f.write(chunk)
            try:
                proc = subprocess.run([sys.executable, '-I', str(Path(__file__).with_name('portable_reader.py')),
                                       str(src), index, str(dest)], cwd=tmp, stdout=subprocess.DEVNULL,
                                      stderr=subprocess.PIPE, timeout=82)
            except subprocess.TimeoutExpired:
                return error('Quá thời gian đọc. Hãy chia nhỏ mô hình.', 408)
            if proc.returncode or not dest.exists():
                if b'EMPTY' in proc.stderr:
                    return error('Cảnh không có hình học hiển thị.', 422)
                if b'LIMIT' in proc.stderr or proc.returncode < 0:
                    return error('Mô hình quá lớn hoặc phức tạp. Hãy chia nhỏ trước khi nhập.', 413)
                return error('Không đọc được tệp. Hãy lưu lại ở định dạng SKP mới hoặc nhập IFC / JSON.', 422)
            return Response(dest.read_bytes(), mimetype='application/octet-stream')
    finally:
        slot.release()
