---
name: add-preset-background
description: Thêm hoặc xoá nền có sẵn (ảnh tĩnh, GIF, video MP4/WebM) cho Lyric Slide Maker và tạo lại js/preset-backgrounds.js. Dùng khi người dùng muốn thêm nền mới vào assets/.
---

# Thêm nền có sẵn

| Thư mục | File | Chế độ |
|---|---|---|
| `assets/images/` | `.jpg` `.jpeg` `.png` `.webp` | Tĩnh |
| `assets/gifs/` | `.gif` | Động |
| `assets/mp4/` | `.mp4` (H.264, 1920×1080, lặp liền mạch), `.webm` | Động |

1. Chép file vào đúng thư mục. Tên `snake_case` tiếng Anh (tên thành id + tooltip; đuôi `_1920x1080_…` bị ẩn).
   Ưu tiên MP4 cho video: WebM không chạy được trong PowerPoint.
2. Tạo lại bộ nền (máy này không có `npm`):
   ```bash
   node tools/build-video-posters.mjs          # poster cho video mới (--force: tạo lại hết)
   python3 tools/build-backgrounds.py          # viết lại js/preset-backgrounds.js (cần Pillow)
   ```
3. **Không sửa tay** `js/preset-backgrounds.js`; không `cat`/`grep` cả file đó (rất lớn — data URI).
4. Kiểm tra: `node tools/check.mjs --bg=<file mới>` và mở trang xem nền xuất hiện trong danh sách đúng chế độ.
5. Video lớn (~12 MB) được commit vào git như các video hiện có; hỏi người dùng nếu file lớn bất thường (> 50 MB).
