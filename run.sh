#!/usr/bin/env bash
# Chạy trang bằng server tĩnh local rồi mở trình duyệt.
# Dùng: ./run.sh [port]      (mặc định 8000)
set -euo pipefail

cd "$(dirname "$0")"
PORT="${1:-8000}"

# Tìm port trống nếu port đã bị dùng
port_busy() { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }
while port_busy "$PORT"; do PORT=$((PORT + 1)); done

URL="http://localhost:$PORT/"
echo "▶ Slide lời bài hát: $URL  (Ctrl+C để dừng)"

# Mở trình duyệt sau khi server khởi động
(
    sleep 1
    if command -v xdg-open >/dev/null; then xdg-open "$URL" >/dev/null 2>&1
    elif command -v open >/dev/null; then open "$URL"
    fi
) &

if command -v python3 >/dev/null; then
    # Server tĩnh có header "không cache": sửa code xong chỉ cần F5, trình duyệt
    # không dùng lại file .js cũ (lẫn file cũ + mới sẽ làm trang lỗi, không ra slide).
    exec python3 - "$PORT" <<'PY'
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1])), NoCacheHandler).serve_forever()
PY
elif command -v npx >/dev/null; then
    exec npx --yes http-server -p "$PORT" -a 127.0.0.1 -c-1
else
    echo "Cần python3 hoặc Node.js để chạy server." >&2
    exit 1
fi
