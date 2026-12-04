# Công tắc "Dùng flow" và dấu "-" ngăn cách bước flow — 2026-12-05

## Mục tiêu
1. Thêm công tắc **Dùng flow** để chuyển giữa 2 chế độ: dùng flow, hoặc không dùng (slide theo thứ tự trong ô lời).
2. Ô flow chấp nhận thêm dấu `-` làm dấu ngăn cách, ngoài `->`. Ví dụ: `Câu 1 - ĐK - Câu 2`.

## Thay đổi theo file
- **js/parser.js**
  - `FLOW_SEPARATOR_RE` nhận thêm `-`, `–`, `—`.
  - Tên đoạn có sẵn gạch nối (`pre-chorus`, lấy tự động từ `SECTION_KEYWORDS` vào `FLOW_HYPHEN_WORDS`) được giữ nguyên: trước khi tách bước, dấu gạch bên trong được thay bằng ký tự tạm `FLOW_HYPHEN_GUARD`, tách xong thì trả lại.
- **index.html**
  - Nhãn "Flow" thay bằng công tắc `#useFlow` "Dùng flow".
  - Ô flow, các nút, trạng thái và danh sách bước được bọc trong `#flowBody`; phần này ẩn khi tắt công tắc.
- **js/songs.js**
  - Mỗi bài có thêm `useFlow`. Giá trị được lưu, khôi phục, đọc từ và ghi vào trang khi đổi tab.
  - Hàm mới `syncUseFlowUi()` và `songUsesFlow()`. Biểu tượng 🔀 trên tab chỉ hiện khi bật và có flow.
  - Bài mới thêm có công tắc tắt. Bản nháp cũ có flow thì được bật.
- **js/app.js**: `readOptions()` truyền `flow: ''` cho bài tắt "Dùng flow". Chữ trong ô flow vẫn được giữ.
- **js/i18n.js**: thêm `chkUseFlow`, `tipUseFlow`; phần hướng dẫn flow nhắc tới dấu `-` và công tắc.
- **css/style.css**: style công tắc trong `.flowhead`, khoảng cách cho `#flowBody`.
- **README.md**: cập nhật mục Song flow.

## Kiểm tra
- Bộ đọc flow (chạy bằng node):

  | Flow | Kết quả |
  |---|---|
  | `Câu 1 - ĐK - Câu 2 - ĐK x2` | verse1, chorus, verse2, chorus, chorus |
  | `Verse 1-Chorus-Pre-Chorus - Chorus` | verse1, chorus, pre, chorus |
  | `Câu 1 -> ĐK - Bridge` | verse1, chorus, bridge (dùng lẫn `->` và `-` được) |
  | `pre - chorus – ĐK — Câu 1` | pre, chorus, verse1 |

- Playwright (`scratchpad/useflow.mjs`):
  - Bản nháp cũ có flow `ĐK - Câu 1 - ĐK`: công tắc bật, slide theo thứ tự Hai | Một | Hai, tab có 🔀.
  - Tắt công tắc: slide theo thứ tự lời (Một | Hai), phần soạn flow bị ẩn, 🔀 biến mất, chữ flow vẫn còn.
  - Tải lại trang vẫn giữ trạng thái tắt. Bài mới thêm có công tắc tắt.
  - Không có lỗi JS. Đã xem ảnh chụp ở cả 2 trạng thái.
- `node tools/check.mjs` báo 0 lỗi.

## Lưu ý
- Khi `-` là dấu ngăn cách, tên bài trong bước `title: …` không được chứa `-`. Ví dụ `title: Ân điển - Live` sẽ bị tách thành 2 bước.
- `pre - chorus` (có khoảng trắng) vẫn được hiểu là Pre-chorus.
