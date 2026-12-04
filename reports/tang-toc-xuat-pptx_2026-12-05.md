# Tăng tốc tạo file .pptx — 2026-12-05

## Mục tiêu
Người dùng báo bấm "Tải PowerPoint" phải chờ lâu. Cần tìm nguyên nhân và làm nhanh hơn.

## Đo trước khi sửa (26 slide, Chromium)
| Nền | PptxGenJS ghi | finalizePptx | Tổng | Dung lượng |
|---|---|---|---|---|
| Màu | 1,8 s | 1,9 s | 3,7 s | 0,2 MB |
| Ảnh tĩnh | 2,5 s | 3,4 s | 5,9 s | 2,3 MB |
| GIF | 10,6 s | 12,2 s | 22,8 s | 21,5 MB |

## Nguyên nhân
1. **JSZip chờ khoảng 10 ms cho mỗi file trong zip.**
   - JSZip nằm trong bộ PptxGenJS. Nó nhường luồng giữa các file bằng `setImmediate`, nhưng chỉ kiểm tra hàm này **lúc thư viện vừa nạp**.
   - Trình duyệt không có `setImmediate`, nên JSZip dùng `setTimeout(0)`, mà trình duyệt ép mỗi lần tối thiểu khoảng 4 ms.
   - Một file .pptx khoảng 150 file con nên mất vài giây chỉ để chờ. Việc này xảy ra 2 lần: khi PptxGenJS ghi và khi finalizePptx ghi lại.
   - Đo riêng: 200 lần `setTimeout(0)` mất 988 ms, `setImmediate` mất 3 ms. JSZip ghi 150 file nhỏ mất 1610 ms.
2. **Ảnh nền bị chép vào từng slide.** PptxGenJS lưu một bản ảnh nền hoặc GIF riêng cho mỗi slide (26 × 1,1 MB GIF), rồi nén lại toàn bộ ảnh vốn đã nén sẵn.

## Thay đổi
- **js/export-pptx.js**
  - `installFastSetImmediate()` cài `setImmediate` chạy bằng MessageChannel **trước khi** nạp PptxGenJS (gọi trong `loadPptxLibrary`). JSZip ghi 150 file: 1610 ms → 31 ms.
  - `dedupeMedia(zip)` được gọi trong `finalizePptx`:
    - gộp các file trùng nhau trong `ppt/media` (so sánh từng byte) và sửa các `Target` trong `.rels` trỏ về file giữ lại;
    - ảnh được lưu STORE, không nén lại.
  - Hàm phụ mới `sameBytes()`.
- **.claude/skills/pptx-export/SKILL.md**: ghi chú về 2 cách tăng tốc này.

## Kết quả sau khi sửa (cùng 26 slide)
| Nền | PptxGenJS ghi | finalizePptx | Tổng | Dung lượng |
|---|---|---|---|---|
| Màu | 0,07 s | 0,04 s | **0,1 s** | 0,1 MB |
| Ảnh tĩnh | 0,16 s | 0,03 s | **0,2 s** | 0,17 MB |
| GIF | 1,13 s | 0,09 s | **1,2 s** | 0,98 MB |

- Bấm nút → file tải xong (2 bài, GIF + ảnh): 0,6 s ở lần đầu (gồm tải thư viện từ CDN), 0,28 s ở lần sau.
- 2 bài với 2 video nền khác nhau (khoảng 24 MB video), chạy qua máy chủ cục bộ: 0,9 s.

## Kiểm tra
- File 2 bài (GIF + ảnh tĩnh):
  - `ppt/media` chỉ còn 3 file (nền bài 1, GIF bài 1, nền bài 2);
  - slide của bài 1 trỏ ảnh và GIF của bài 1, slide của bài 2 trỏ ảnh của bài 2;
  - mọi `Target` trong các file `.rels` đều trỏ tới file có thật (0 file thiếu).
- File 2 bài với 2 video nền: `bg-video-1.mp4` dùng cho slide 1–3, `bg-video-2.mp4` dùng cho slide 5–7, mỗi video có ảnh poster riêng. Không có lỗi JS. Đây cũng là lần đầu thử thực tế phần nhúng nhiều video, phần chưa kiểm tra được ở báo cáo trước.
- `node tools/check.mjs` báo 0 lỗi, xuất 11 slide. Bài test 2 bài khác font và màu chữ vẫn đúng.

## Lưu ý
- Chưa mở thử bằng PowerPoint thật vì máy không có PowerPoint hay LibreOffice. Cấu trúc nhiều slide cùng trỏ một file ảnh là hợp lệ theo chuẩn OOXML; phần nhúng video vẫn dùng cách này từ trước.
- Nền GIF vẫn mất khoảng 1 giây, do PptxGenJS còn giải mã 26 bản GIF trước khi bước gộp ảnh chạy. Muốn nhanh hơn nữa có thể đưa cho PptxGenJS một ảnh giữ chỗ nhỏ rồi thay bằng GIF thật trong finalizePptx; hiện chưa cần.
