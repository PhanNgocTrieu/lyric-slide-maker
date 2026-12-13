# Sửa lỗi PowerPoint báo file .pptx cần Repair — 2026-12-13

## Vấn đề / Mục tiêu
Mở file xuất ra (`worship_20261213 (1).pptx`) bằng **Microsoft PowerPoint cho Mac** → "PowerPoint found a problem with content… Repair"
(ảnh `bugs/open.png`). Chưa có file gốc để xem trực tiếp.

## Nguyên nhân (đã dựng lại được)
1. **Ký tự điều khiển trong chữ** (chắc chắn gây lỗi): lời / tên bài dán từ Word, Pages, web có thể chứa `\v`
   (Shift+Enter), `\f`, `\u0008`, `\u0001`… PptxGenJS ghi thẳng vào XML → XML không hợp lệ → PowerPoint đòi Repair.
   Trình duyệt bỏ qua các ký tự này nên xem trước vẫn bình thường. Dựng lại: 3 slide có ký tự này → 3 file XML hỏng.
2. **Khai báo phần không có thật** (nghi vấn, có trong mọi file từ trước): PptxGenJS 3.12 khai báo `slideMaster2…11` trong
   `[Content_Types].xml` (mỗi slide một master) nhưng chỉ tạo `slideMaster1`.

Không do nền tảng / phiên bản .pptx: file sai chuẩn, PowerPoint kiểm tra chặt nên phát hiện.
Chưa xác nhận được file của người dùng rơi vào nguyên nhân nào (cần file gốc); bản sửa xử lý cả hai.

## Thay đổi
| File | Nội dung |
|---|---|
| `js/utils.js` | `cleanControlChars()`: xuống dòng lạ (`\v \f    `) → `\n`; bỏ ký tự không hợp lệ trong XML (điều khiển, `￾/￿`, surrogate lẻ). |
| `js/parser.js` | `parseLyrics()` làm sạch lời trước khi tách dòng (Shift+Enter trong Word thành xuống dòng thật). |
| `js/slides.js` | `cleanTitle()` làm sạch tên bài. |
| `js/app.js` | Làm sạch tên tác giả. |
| `js/export-pptx.js` | Lớp bảo vệ thứ 2: mọi chữ qua `toUpper()` / tác giả / `presentation.title` được làm sạch. `removeMissingOverrides()` trong `finalizePptx()`: bỏ `<Override>` trỏ tới phần không có trong file. |
| `README.md`, `.claude/skills/pptx-export/SKILL.md` | Ghi lại quy tắc làm sạch chữ và bước hậu xử lý mới. |

## Kiểm tra
Kiểm tra mọi XML trong file (parse được), mọi quan hệ trỏ tới file có thật, content type, section, kích thước âm:

| File thử | Trước | Sau |
|---|---|---|
| Lời ví dụ (`check.mjs`) | 10 Override thừa (slideMaster2–11) | 0 lỗi |
| Lời có `& < > "`, `\v`, `\u0008`, `\u0001`, tab, emoji, zero-width, 2 bài | 3 slide XML hỏng + 10 Override thừa | 0 lỗi; chữ đặc biệt vẫn đúng; `\v` thành xuống dòng |
| Nền video (http, nhúng video) | — | 0 lỗi; `bg-video-1.mp4` 1 bản, `p:timing` có, content type mp4 có |

- `node tools/check.mjs`: 0 lỗi. Không có lỗi JS.
- **Chưa mở thử trên PowerPoint thật** (máy này không có PowerPoint).

## Lưu ý / hạn chế
- Nếu file mới xuất vẫn bị báo Repair: gửi file .pptx (vào `bugs/`) để tìm tiếp; cho biết sau khi Repair có mất gì không.
- File đã xuất trước đây không tự sửa được — cần xuất lại.
- Chưa commit.
