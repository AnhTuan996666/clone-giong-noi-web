"""Tiến trình Python do Node.js bật (src/lib/server/worker.ts).

Giao thức: mỗi dòng một JSON.
  vào  {"id", "cmd": "clone" | "speak" | "preview" | "cancel", ...tham số}
  ra   {"id", "type": "progress" | "model" | "done" | "error" | "cancelled", ...dữ liệu}
Các việc chạy lần lượt trong một luồng; luồng chính chỉ đọc lệnh.
"""
import json
import os
import queue
import sys
import threading
import time
import traceback
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from clonegiong import config  # noqa: E402

paths = config.setup(sys.argv[1])

# Giữ stdout cho giao thức, mọi print của thư viện chuyển sang stderr (data/nhat-ky.txt).
wire = os.fdopen(os.dup(1), "w", encoding="utf-8", buffering=1)
os.dup2(2, 1)
sys.stdout = sys.stderr

# Nạp ở luồng chính, xem ghi chú trong clonegiong/dsp.py.
from clonegiong.cloner import VoiceCloner  # noqa: E402
from clonegiong.errors import Cancelled, CloneError  # noqa: E402
from clonegiong.jobs import Jobs, explain  # noqa: E402

lock = threading.Lock()
pending, cancelled = queue.Queue(), set()
current = None


def send(job, type_, **data):
    with lock:
        wire.write(json.dumps({"id": job, "type": type_, **data}, ensure_ascii=False) + "\n")
        wire.flush()


jobs = Jobs(VoiceCloner(paths.voices, paths.outputs), paths, report=send, is_cancelled=lambda job: job in cancelled)


def work():
    global current
    while True:
        m = pending.get()
        job = current = m["id"]
        try:
            if job in cancelled:
                raise Cancelled
            send(job, "done", **jobs.handler(m["cmd"])(job, m))
        except Cancelled:
            send(job, "cancelled")
        except CloneError as e:
            send(job, "error", message=str(e))
        except Exception as e:
            traceback.print_exc()
            send(job, "error", message=explain(e, paths))
        finally:
            current = None
            cancelled.discard(job)


def model_size():
    size = 0
    for f in paths.model.rglob("*"):
        try:
            size += 0 if f.is_symlink() or not f.is_file() else f.stat().st_size
        except OSError:
            pass  # file tạm vừa được đổi tên
    return size


def watch_download():
    """Lần dùng đầu: báo số MB model đã tải cho việc đang chạy."""
    while not paths.model_ready.exists():
        job = current
        if job and paths.model.exists():
            send(job, "model", mb=round(model_size() / 1e6))
        time.sleep(1)


threading.Thread(target=work, daemon=True).start()
threading.Thread(target=watch_download, daemon=True).start()
for line in sys.stdin.buffer:
    msg = json.loads(line)
    if msg["cmd"] == "cancel":
        cancelled.add(msg["id"])
    else:
        pending.put(msg)
os._exit(0)  # Node.js đã tắt
