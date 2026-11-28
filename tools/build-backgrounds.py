#!/usr/bin/env python3
"""Tạo js/preset-backgrounds.js từ các nền có sẵn:

    assets/images/  ảnh tĩnh (.jpg, .jpeg, .png, .webp)  → chế độ Tĩnh
    assets/gifs/    ảnh động (.gif)                      → chế độ Động
    assets/mp4/     video (.mp4, .webm)                  → chế độ Động

Ảnh và GIF được nhúng dạng data URI để mở index.html bằng file:// vẫn dùng được
(trình duyệt không cho canvas xuất ảnh vẽ từ file:// nếu nạp bằng đường dẫn).
GIF giữ nguyên file gốc để còn chuyển động.

Video quá lớn để nhúng → chỉ lưu đường dẫn (assets/mp4/…). Ảnh nhỏ và poster (khung hình
tĩnh, dùng cho thumbnail và khi xuất PowerPoint) lấy từ assets/mp4/posters/<tên video>.jpg,
do tools/build-video-posters.mjs tạo ra.

Chạy lại mỗi khi thêm/xoá file trong assets/:
    npm run build:backgrounds
    (= node tools/build-video-posters.mjs && python3 tools/build-backgrounds.py)
"""
import base64
import io
import json
import re
from pathlib import Path
from urllib.parse import quote

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'assets'
OUT = ROOT / 'js' / 'preset-backgrounds.js'

IMAGE_EXTENSIONS = ('.jpg', '.jpeg', '.png', '.webp')
GIF_EXTENSIONS = ('.gif',)
VIDEO_EXTENSIONS = ('.mp4', '.webm')

MAX_WIDTH = 1920          # ảnh tĩnh lớn hơn sẽ thu nhỏ về 1920px ngang
THUMB_SIZE = (192, 108)   # ảnh nhỏ trong danh sách chọn (16:9)
POSTER_SIZE = (1280, 720) # khung hình tĩnh của video


def jpeg_data_uri(img, quality):
    buf = io.BytesIO()
    img.convert('RGB').save(buf, 'JPEG', quality=quality, optimize=True, progressive=True)
    return 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode()


def cover(img, size):
    """Thu nhỏ rồi cắt giữa ảnh cho vừa khung size (giống background-size: cover)."""
    w, h = img.size
    tw, th = size
    r = max(tw / w, th / h)
    img = img.resize((round(w * r), round(h * r)), Image.LANCZOS)
    left, top = (img.width - tw) // 2, (img.height - th) // 2
    return img.crop((left, top, left + tw, top + th))


def display_name(stem):
    """'03_angel_appears_1920x1080_20s_loop' → '03 angel appears' (tooltip trong danh sách chọn)."""
    stem = re.sub(r'[_\-]\d+x\d+.*$', '', stem)
    name = re.sub(r'[_\-]+', ' ', stem).strip()
    return name[:1].upper() + name[1:]


def natural_key(path):
    return [int(t) if t.isdigit() else t.lower() for t in re.split(r'(\d+)', path.name)]


def files_in(folder, extensions):
    if not folder.is_dir():
        print(f'  (bỏ qua: không có {folder.relative_to(ROOT)}/)')
        return []
    result = []
    for f in sorted(folder.iterdir(), key=natural_key):
        if not f.is_file() or f.name.startswith('.'):
            continue
        if f.suffix.lower() in extensions:
            result.append(f)
        else:
            print(f'  (bỏ qua {f.relative_to(ROOT)}: đuôi không hợp lệ cho {folder.name}/)')
    return result


def image_item(f):
    with Image.open(f) as im:
        im.load()
        full = im
        if im.width > MAX_WIDTH:
            full = im.resize((MAX_WIDTH, round(im.height * MAX_WIDTH / im.width)), Image.LANCZOS)
        print(f'  {f.relative_to(ASSETS)}: {im.width}×{im.height}')
        return {
            'id': f.stem, 'name': display_name(f.stem), 'kind': 'image',
            'thumb': jpeg_data_uri(cover(im, THUMB_SIZE), 80),
            'src': jpeg_data_uri(full, 90),
        }


def gif_item(f):
    with Image.open(f) as im:
        im.load()
        print(f'  {f.relative_to(ASSETS)}: {im.width}×{im.height}, {getattr(im, "n_frames", 1)} khung hình')
        return {
            'id': f.stem, 'name': display_name(f.stem), 'kind': 'gif',
            'thumb': jpeg_data_uri(cover(im.convert('RGB'), THUMB_SIZE), 80),
            'src': 'data:image/gif;base64,' + base64.b64encode(f.read_bytes()).decode(),
        }


def video_item(f):
    item = {
        'id': f.stem, 'name': display_name(f.stem), 'kind': 'video',
        'src': quote(f.relative_to(ROOT).as_posix()),  # đường dẫn tương đối từ index.html
        'thumb': None, 'poster': None,
    }
    poster_file = f.parent / 'posters' / (f.stem + '.jpg')
    if poster_file.is_file():
        with Image.open(poster_file) as im:
            item['thumb'] = jpeg_data_uri(cover(im, THUMB_SIZE), 80)
            item['poster'] = jpeg_data_uri(cover(im, POSTER_SIZE), 82)
        print(f'  {f.relative_to(ASSETS)}: video, có poster')
    else:
        print(f'  {f.relative_to(ASSETS)}: video, THIẾU poster — chạy node tools/build-video-posters.mjs')
    return item


items = (
    [image_item(f) for f in files_in(ASSETS / 'images', IMAGE_EXTENSIONS)]
    + [gif_item(f) for f in files_in(ASSETS / 'gifs', GIF_EXTENSIONS)]
    + [video_item(f) for f in files_in(ASSETS / 'mp4', VIDEO_EXTENSIONS)]
)

OUT.write_text(
    '/* Tự sinh bởi tools/build-backgrounds.py từ assets/images, assets/gifs, assets/mp4 — đừng sửa tay */\n'
    'const PRESET_BACKGROUNDS=' + json.dumps(items, ensure_ascii=False, separators=(',', ':')) + ';\n',
    encoding='utf-8')
counts = {kind: sum(1 for i in items if i['kind'] == kind) for kind in ('image', 'gif', 'video')}
print(f'→ {OUT.relative_to(ROOT)}: {counts["image"]} ảnh, {counts["gif"]} GIF, {counts["video"]} video, '
      f'{OUT.stat().st_size // 1024} KB')
