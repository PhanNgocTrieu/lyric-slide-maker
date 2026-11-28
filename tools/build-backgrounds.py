#!/usr/bin/env python3
"""Tạo js/preset-backgrounds.js từ các ảnh nền có sẵn:
    assets/images/  ảnh tĩnh (.jpg, .jpeg, .png, .webp)
    assets/gifs/    ảnh động (.gif) — giữ nguyên file gốc để còn chuyển động;
                    ảnh nhỏ lấy từ khung hình đầu.

Ảnh được nhúng dạng data URI để mở index.html bằng file:// vẫn dùng được
(trình duyệt không cho canvas xuất ảnh vẽ từ file:// nếu nạp bằng đường dẫn).

Chạy lại mỗi khi thêm/xoá ảnh trong assets/images/ hoặc assets/gifs/:
    python3 tools/build-backgrounds.py
"""
import base64, io, json, re
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'assets'
# (thư mục, đuôi file được nhận)
SOURCES = [
    (ASSETS / 'images', ('.jpg', '.jpeg', '.png', '.webp')),
    (ASSETS / 'gifs', ('.gif',)),
]
OUT = ROOT / 'js' / 'preset-backgrounds.js'
MAX_W = 1920          # ảnh lớn hơn sẽ thu nhỏ về 1920px ngang
THUMB = (192, 108)    # ảnh nhỏ trong danh sách chọn (16:9)


def data_uri(img, quality):
    buf = io.BytesIO()
    img.convert('RGB').save(buf, 'JPEG', quality=quality, optimize=True, progressive=True)
    return 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode()


def cover(img, size):
    """Cắt giữa ảnh cho vừa khung size (giống background-size: cover)."""
    w, h = img.size
    tw, th = size
    r = max(tw / w, th / h)
    img = img.resize((round(w * r), round(h * r)), Image.LANCZOS)
    l, t = (img.width - tw) // 2, (img.height - th) // 2
    return img.crop((l, t, l + tw, t + th))


def nice_name(stem):
    s = re.sub(r'[_\-]+', ' ', stem).strip()
    return s[:1].upper() + s[1:]


def natural_key(p):
    return [int(t) if t.isdigit() else t.lower() for t in re.split(r'(\d+)', p.name)]


files = []
for folder, exts in SOURCES:
    if not folder.is_dir():
        print(f'  (bỏ qua: không có {folder.relative_to(ROOT)}/)')
        continue
    for f in sorted(folder.iterdir(), key=natural_key):
        if not f.is_file():
            continue
        if f.suffix.lower() in exts:
            files.append(f)
        elif not f.name.startswith('.'):
            print(f'  (bỏ qua {f.relative_to(ROOT)}: đuôi không hợp lệ cho {folder.name}/)')

items = []
for f in files:
    with Image.open(f) as im:
        im.load()
        if f.suffix.lower() == '.gif':
            src = 'data:image/gif;base64,' + base64.b64encode(f.read_bytes()).decode()
            items.append({'id': f.stem, 'name': nice_name(f.stem), 'thumb': data_uri(cover(im.convert('RGB'), THUMB), 80), 'src': src})
            print(f'  {f.relative_to(ASSETS)}: {im.width}×{im.height}, {getattr(im, "n_frames", 1)} khung hình (GIF)')
            continue
        full = im
        if im.width > MAX_W:
            full = im.resize((MAX_W, round(im.height * MAX_W / im.width)), Image.LANCZOS)
        items.append({
            'id': f.stem,
            'name': nice_name(f.stem),
            'thumb': data_uri(cover(im, THUMB), 80),
            'src': data_uri(full, 90),
        })
        print(f'  {f.relative_to(ASSETS)}: {im.width}×{im.height}')

OUT.write_text(
    '/* Tự sinh bởi tools/build-backgrounds.py từ assets/images/ và assets/gifs/ — đừng sửa tay */\n'
    'const PRESET_BACKGROUNDS=' + json.dumps(items, ensure_ascii=False, separators=(',', ':')) + ';\n',
    encoding='utf-8')
print(f'→ {OUT.relative_to(ROOT)}: {len(items)} ảnh, {OUT.stat().st_size // 1024} KB')
