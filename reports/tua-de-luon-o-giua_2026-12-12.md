# Slide tựa đề luôn ở giữa, không theo "Vị trí" — 2026-12-12

## Vấn đề / Mục tiêu
Đổi "Vị trí" sang Phía trên / Phía dưới thì slide tựa đề cũng bị dời lên / xuống và chữ nhỏ lại.
Nguyên nhân: `sizeTitleSlide()` dùng `computeLayout(options.position, …)` và cỡ gốc `BASE_SIZE.titleCompact` (64px)
thay cho `BASE_SIZE.title` (100px) khi vị trí khác "Giữa màn hình".
Mục tiêu: vị trí chỉ áp dụng cho slide lời; slide tựa đề luôn ở giữa với cỡ chữ lớn.

## Thay đổi
| File | Nội dung |
|---|---|
| `js/slides.js` | `sizeTitleSlide()` luôn dùng `computeLayout('center', …)` và `BASE_SIZE.title`; bỏ `BASE_SIZE.titleCompact` (không còn dùng). Xem trước, trình chiếu, .pptx đều đọc `slide.layout` nên đổi theo. |
| `README.md` | Ghi chú: Position chỉ áp dụng cho slide lời. |

## Kiểm tra
Playwright, tựa đề "Tán Dương Ngài", 1 đoạn Verse:

| Vị trí | Tựa đề: cỡ chữ / ô chữ (trước) | Tựa đề: cỡ chữ / ô chữ (sau) | Slide lời (sau) |
|---|---|---|---|
| Giữa | 100px / 8–92% | 100px / 8–92% | 84px / 12–92% giữa |
| Phía trên | nhỏ hơn (gốc 64px) / phần trên | 100px / 8–92% | 81px / 11–42% sát đỉnh |
| Phía dưới | nhỏ hơn (gốc 64px) / phần dưới | 100px / 8–92% | 81px / 64–95% |

- Đã chụp ảnh và xem: tựa đề ở giữa khi chọn Phía trên, lời vẫn ở phía trên.
- `node tools/check.mjs --pos=top` và `--pos=bottom`: 0 lỗi, slide tựa đề fs=100px. Không có lỗi JS.
- Cột "trước" của slide tựa đề suy ra từ code cũ, không đo lại.

## Lưu ý / hạn chế
- Ai từng dùng vị trí Phía dưới để tựa đề nằm thấp (lớp phủ livestream) giờ sẽ thấy tựa đề ở giữa màn hình.
- Chưa commit (cùng đợt với thay đổi "Màu chữ từng đoạn").
