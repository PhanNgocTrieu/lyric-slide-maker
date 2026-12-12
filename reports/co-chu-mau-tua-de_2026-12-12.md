# Cỡ chữ và màu riêng cho slide tựa đề — 2026-12-12

## Vấn đề / Mục tiêu
Người dùng muốn chỉnh riêng cỡ chữ và màu chữ của slide tựa đề, không phụ thuộc lời bài hát.

## Thay đổi
| File | Nội dung |
|---|---|
| `index.html` | Cuối thẻ "Chữ": khối `.titleopts`: thanh kéo `#titleSize` (40–200px, bước 2, mặc định 100) + `#titleSizeVal`; ô `#titleColorOn` "Màu riêng cho tựa đề"; `#titleColors` (ẩn khi tắt) gồm `#titleColor` (mặc định #ffffff) và `#titleColorEn` (`bi-only`, mặc định #ffe08a). |
| `js/slides.js` | `sizeTitleSlide()`: cỡ tối đa = `options.titleSize`, không nhân với "Cỡ chữ tối đa" của lời; vẫn tự thu nhỏ nếu tên dài. Gán `slide.lyricColor` / `slide.lyricColorEn` từ màu tựa đề. `createSlideElement()`: phần dưới dùng `slide.lyricColorEn` nếu có. Cập nhật chú thích các trường của slide. |
| `js/export-pptx.js` | Ô chữ phần dưới dùng `slide.lyricColorEn` nếu có (phần trên đã dùng `slide.lyricColor`). |
| `js/app.js` | `songOptions()`: `titleSize`, `titleColor`, `titleColorEn` (null khi tắt màu riêng). `applyCssVariables()`: chữ "100px ≈ 75pt", ẩn / hiện ô màu. |
| `js/songs.js` | 4 ô mới vào `PROP_FIELDS` (lưu riêng từng bài; đã được `sanitizePropFields` kiểm tra theo kiểu range / checkbox / color). |
| `js/i18n.js` | Chuỗi VI/EN: `lblTitleSize`, `titleSizeVal`, `tipTitleSize`, `chkTitleColor`, `colTitle`, `colTitleEn`. |
| `css/style.css` | `.titleopts` (kẻ ngăn phía trên, lưới 2 ô màu). |
| `README.md` | Mô tả tuỳ chọn mới. |

## Kiểm tra
Playwright, lời ví dụ (tựa đề song ngữ):

| Bước | Cỡ tựa đề (trên / dưới) | Màu (trên / dưới) |
|---|---|---|
| Mặc định | 100 / 97px | #fff / #ffe08a (màu chữ của bài) |
| Cỡ 150 | 150 / 148px | không đổi |
| Cỡ 60 | 60 / 57px | không đổi |
| Bật màu riêng, chọn đỏ / xanh lá | 60 / 57px | rgb(255,0,0) / rgb(0,255,0) |
| "Cỡ chữ tối đa" của lời = 70% | 60px (không đổi) | — |
| Tải lại trang | giữ nguyên | giữ nguyên |

- Tắt song ngữ thì ô "Tựa đề phía dưới" ẩn đi.
- .pptx (cỡ 140px + đỏ / xanh lá): slide 1 có cỡ 105 / 103pt, màu FF0000 / 00FF00; slide lời giữ màu cũ.
- `node tools/check.mjs`: 0 lỗi, tựa đề 100px như trước. Đã chụp ảnh và xem. Không có lỗi JS.
- Chưa mở .pptx bằng PowerPoint / WPS thật.

## Lưu ý / hạn chế
- Trước đây cỡ tựa đề nhân với "Cỡ chữ tối đa" của lời (ví dụ 80% thì tựa đề 80px); giờ cỡ tựa đề độc lập. Bài đã lưu với "Cỡ chữ tối đa" khác 100% sẽ thấy tựa đề đổi cỡ.
- Tên tác giả (nếu có) theo màu phần dưới của tựa đề.
- Chưa commit.
