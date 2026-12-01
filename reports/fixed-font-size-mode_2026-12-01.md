# Chế độ "Cỡ chữ cố định (px)" + tab bar + cảnh báo tràn khung — 2026-12-01

## Mục tiêu
- Chế độ "Tự động vừa khung" (đang có) vẫn bị lệch cỡ chữ giữa các slide khi có câu dài.
- Thêm chế độ mới: người dùng **chọn cỡ chữ theo px**, lời **luôn tự xuống dòng** khi chạm mép (max-width),
  mọi slide **cùng một cỡ chữ**, và có **cảnh báo** khi khung chữ sắp đầy hoặc bị tràn.
- Mỗi slide tối đa 3 dòng (song ngữ) hoặc 4 dòng (1 ngôn ngữ).
- Giữ nguyên tính năng cũ; chuyển giữa 2 chế độ bằng tab bar.

## Thay đổi
| File | Nội dung |
|---|---|
| `index.html` | Mục "Chữ": tab bar `#sizeModeTabs` (↔ Tự động vừa khung / 🔒 Cố định (px)) + ô ẩn `#sizeMode`. Panel Tự động giữ "Cỡ chữ tối đa" + "Ngắt dòng". Panel Cố định: thanh kéo + ô số `#fontPx` (24–140px, bước 2), dòng gợi ý, khung cảnh báo `#fitWarn`. Thanh "Xem trước" có nhãn tổng `#fitSum`. Ô "Cỡ chữ đồng đều" có id `sameSizeWrap` (ẩn ở chế độ Cố định). |
| `js/slides.js` | Tách `prepareMeasure` / `largestSize` từ `fitFontSize` (chế độ Tự động không đổi hành vi). Thêm `measureFixed` (đo % chiều cao chữ so với khung, cỡ lớn nhất còn vừa) và `sizeLyricSlideFixed` (cỡ = px đã chọn, luôn xuống dòng, gắn `fill`, `maxFit`, `fit` = ok/warn/over). Ngưỡng cảnh báo `FIT_WARN_RATIO = 0.9`; giới hạn dòng `FIXED_MAX_LINES = {bilingual: 3, single: 4}`. Hàm chung `englishSizePx`. Slide tựa đề vẫn tự vừa khung. |
| `js/app.js` | Tùy chọn `sizeMode`, `fontPx`; `readLinesPerSlide` giới hạn số dòng/slide ở chế độ Cố định (không đổi lựa chọn của người dùng). `syncSizeModeUi` (tab, panel, khoá các lựa chọn số dòng vượt giới hạn, gợi ý). `renderFitWarnings`: viền + nhãn % trên thumbnail, khung cảnh báo, nhãn tổng, gợi ý "Cỡ lớn nhất vừa mọi slide: N px · Dùng cỡ này". Lưu `sizeMode`, `fontPx` vào bản nháp. |
| `js/i18n.js` | Chuỗi VI/EN cho tab, panel Cố định, cảnh báo. |
| `css/style.css` | Style ô px, khung cảnh báo (vàng = sắp đầy, đỏ = tràn), viền/nhãn trên thumbnail, nhãn tổng. |

## Kiểm tra (Playwright, Chromium headless)
Lời thử có câu "Tán dương Ngài không thôi, tán dương đời đời", chọn "Cả đoạn trên 1 slide":

| Trường hợp | Kết quả |
|---|---|
| 1 ngôn ngữ, 72px | Số dòng giới hạn 4; mọi slide 72px; không cảnh báo; gợi ý tối đa 78px |
| 1 ngôn ngữ, 100px / 130px | Mọi slide đúng 100 / 130px; slide #1 báo tràn 133% / 231% |
| Phía dưới, 90px | 2 slide báo tràn (310%, 155%); gợi ý tối đa 42px |
| Song ngữ, 80px | Số dòng giới hạn 3; mọi slide 80px; slide #1 báo tràn 159%; gợi ý 66px |
| Về tab Tự động | Hoạt động như cũ, lựa chọn "Số dòng mỗi slide" vẫn giữ nguyên |

Không có lỗi JS / console. Đã xem ảnh chụp giao diện.

## Lưu ý / hạn chế
- Slide bị tràn vẫn hiển thị (chữ tràn ra ngoài khung). App chỉ cảnh báo, không tự thu nhỏ chữ, đúng tinh thần "cỡ cố định".
- Xuất .pptx: dùng đúng cỡ px → pt (×0.75). PowerPoint tự ngắt dòng nên vị trí ngắt có thể hơi khác bản xem trước.
- Px tính trên slide rộng 1280px (giống chế độ Tự động); trình chiếu / thumbnail tự co giãn theo tỉ lệ.
- Chưa commit (gộp cùng thay đổi ngắt dòng hôm trước).
