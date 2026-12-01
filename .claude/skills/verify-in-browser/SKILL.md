---
name: verify-in-browser
description: Kiểm tra thay đổi của Lyric Slide Maker trên trình duyệt thật (Playwright Chromium headless) — chạy tools/check.mjs, viết script đo cỡ chữ / trạng thái giao diện, chụp ảnh và xem ảnh, bắt lỗi JS. Dùng sau mỗi lần sửa code, trước khi báo cáo xong.
---

# Kiểm tra trên trình duyệt

Máy này **không có `npm`** → gọi thẳng `node` / `python3`. Playwright đã có trong `node_modules/`.

## 1. Kiểm tra tổng quát (luôn chạy)
```bash
node tools/check.mjs                                  # lời ví dụ (song ngữ)
node tools/check.mjs tools/samples/cau-giang-cach.txt # lời từ file
node tools/check.mjs --per=4 --pos=bottom --lang=vi   # tùy chọn
node tools/check.mjs --bg=assets/gifs/_christmas_01.gif
```
In danh sách slide (cỡ chữ), chụp ảnh vào `tools/out/` (đã gitignore), xuất .pptx và đọc lại, liệt kê lỗi JS/console/mạng.
Thoát mã 1 nếu có lỗi. Xem vài ảnh `tools/out/slide-XX.png` bằng công cụ Read.

Giới hạn: check.mjs mở trang bằng `file://` → **không** kiểm tra được nhúng video vào .pptx và tải font (cần http).

## 2. Script riêng cho tính năng mới
Viết file `.mjs` trong **thư mục scratchpad** của phiên (không đặt trong repo), import Playwright bằng đường dẫn tuyệt đối:
```js
import { chromium } from '/home/linux/Documents/lyric-slide-maker/node_modules/playwright/index.mjs';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:<port>/index.html');           // hoặc file://…/index.html
const set = (id, v) => p.evaluate(([id, v]) => { const e = document.getElementById(id);
  if (e.type === 'checkbox') e.checked = v; else e.value = v;
  e.dispatchEvent(new Event('input', { bubbles: true })); }, [id, v]);
await set('lyrics', '[Verse 1]\nTán dương Ngài không thôi, tán dương đời đời\nChúa ơi');
await p.waitForTimeout(1500);                                   // render có debounce ~220ms + đo font
```
- Cần http (video, font, fetch): `(timeout 120 python3 -m http.server <port> --bind 127.0.0.1 >/dev/null 2>&1 &)`.
  Luôn dùng `timeout` để server tự tắt — **không dùng `pkill`** (có thể làm chết shell đang chạy lệnh).
- Thư viện PptxGenJS tải từ CDN; nếu mạng chậm có thể chặn bằng `p.route('**/pptxgen.bundle.js', r => r.fulfill({ path: <bản tải sẵn> }))`.
- Bắt file tải về: `ctx = await b.newContext({ acceptDownloads: true })`, `p.on('download', d => d.saveAs(...))`.
- Đọc trạng thái: `state.slides` (toàn cục) có `fontSize`, `noWrap`, `fit`, `fill`, `layout`…
- Cỡ chữ thật trên thumbnail: `parseFloat(getComputedStyle(t).fontSize) * 1280 / slide.getBoundingClientRect().width` (px trên slide 1280).
- Chọn nền có sẵn: bấm `#bgMode button[data-mode=dynamic]` rồi `#presets .preset[data-mode=dynamic][data-img*="09_jesus"]`.
- Tab cỡ chữ: `#sizeModeTabs button[data-mode=fixed]`.
- Chụp ảnh: `p.locator('#grid .slide').first().screenshot({ path })` hoặc cả trang — rồi **mở ảnh bằng Read** để tự xem.

## 3. Trước khi báo xong
- `errors` rỗng; các con số khớp mong đợi (ghi bảng trước / sau vào báo cáo).
- Nói rõ những gì **chưa** kiểm tra được (ví dụ: PowerPoint / WPS thật không có trên máy này).
