# Đo tràn chính xác hơn (Cố định px, song ngữ, Phía trên) — 2026-12-12

## Vấn đề / Mục tiêu
Chế độ Cố định (px) + Phía trên + song ngữ: lời phía dưới vượt quá đáy nhiều hơn mức app tính.
Người dùng chọn giữ cách xử lý hiện tại (báo tràn + gợi ý cỡ vừa), chỉ cần số đo đúng.

Nguyên nhân: chữ được đo trên khung 1280px. Ở khổ khác (thumbnail ~334px, trình chiếu 1920px) chữ rộng hơn tới ~1.5% do làm tròn,
nên câu vừa khít lúc đo lại bị xuống dòng khi hiển thị. Ví dụ "You are always walking with me" ở 72px chiếm 99.7% bề ngang
ở 1280px nhưng 100.3% ở 1920px. Slide 3 của lời ví dụ: đo được 120% (đáy 103.6%) nhưng chữ hiển thị thật tới 115.9%.
(Ở vị trí Giữa lỗi này cũng có, nhưng khó thấy vì chữ tràn ra cả hai phía.)

## Thay đổi
| File | Nội dung |
|---|---|
| `js/slides.js` | Hằng `MEASURE_SAFE_WIDTH = '98%'`: `measureFixed()` và `measureTextHeight()` đo trên khung chữ hẹp đi 2%, nên số đo không bao giờ ít dòng hơn chữ hiển thị thật. Bỏ kiểm tra tràn ngang khi giữ mỗi câu 1 dòng (`noWrap`) trong `measureTextHeight`. |

## Kiểm tra
Playwright, lời ví dụ, Cố định 72px, Phía trên, song ngữ (thumbnail):

| Slide | Trước: đo / đáy thật | Sau: đo / đáy thật |
|---|---|---|
| 2 | 136% / 115.9% | 136% / 115.9% |
| 3 | **120%** / 115.9% | **136%** / 115.9% |
| 5, 9 | 103% / 90.7% | 103% / 90.7% |

- Bấm gợi ý "cỡ lớn nhất vừa mọi slide" → 58px: mọi slide vừa, đáy thấp nhất 86.5% (giới hạn vùng lời 88%).
- Cùng một slide vẽ ở 334 / 640 / 1920px: đáy 115.9–116.0% (khớp số đo). Ở đúng 1280px là 103.6% (ít dòng hơn số đo, an toàn).
- `node tools/check.mjs --pos=top|center|bottom`: 0 lỗi. Không có lỗi JS.

## Lưu ý / hạn chế
- Số đo hơi dè dặt hơn: gợi ý cỡ vừa giảm 1–2px (ví dụ: Giữa song ngữ 52 → 51px, 1 ngôn ngữ 96 → 94px).
  Ở đúng khổ 1280px, slide có thể ít dòng hơn số đo (chữ vẫn nằm trong vùng lời).
- Chế độ Tự động không đổi.
- PowerPoint / WPS vẽ chữ khác trình duyệt; chưa mở .pptx bằng phần mềm thật.
- Chưa commit.
