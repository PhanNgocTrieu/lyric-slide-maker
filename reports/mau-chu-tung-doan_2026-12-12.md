# Đổi màu chữ cho từng loại đoạn — 2026-12-12

## Vấn đề / Mục tiêu
Khi bật "Tô màu lời theo đoạn", màu của mỗi loại đoạn (Verse, Chorus, Bridge…) cố định trong code (`SECTION_COLORS`).
Người dùng muốn tự chọn màu chữ cho từng đoạn.

## Thay đổi
| File | Nội dung |
|---|---|
| `index.html` | Thêm bảng `#secColorsPanel` dưới các ô "Chia slide": tiêu đề, nút **Màu mặc định**, lưới ô màu `#secColorsGrid`, gợi ý, ô ẩn `#secColors` (JSON `{ loại: '#rrggbb' }`, chỉ chứa đoạn đã đổi màu). |
| `js/parser.js` | `SECTION_COLOR_KINDS` (thứ tự 9 loại đoạn), `parseSectionColors()` — đọc JSON, chỉ giữ loại đoạn hợp lệ + mã màu hex 6 số. |
| `js/slides.js` | `slideSectionColor()`: dùng màu riêng (khi bật tô màu) nếu có, không thì màu mặc định theo nền sáng / tối. Áp dụng cho cả chế độ cỡ chữ Tự động và Cố định → xem trước, trình chiếu, .pptx cùng màu. |
| `js/app.js` | `songOptions()` thêm `sectionColors`; `buildSectionColorsGrid`, `syncSectionColorsUi` (ẩn khi tắt tô màu, ô chưa đổi hiện màu mặc định theo nền của bài, đánh dấu ô đã đổi), `setSectionColor`, `initSectionColors`; vạch màu / nhãn trên thumbnail theo màu riêng. |
| `js/songs.js` | `secColors` vào `PROP_FIELDS` (lưu riêng từng bài, "Áp dụng cho tất cả bài" chép theo); `sanitizePropFields` kiểm tra JSON từ localStorage qua `parseSectionColors`. |
| `js/i18n.js` | Chuỗi VI/EN: `lblSecColors`, `secColorsReset`, `secColorsHint`, `tipSecColor`, `secColorCustom`. |
| `css/style.css` | Khối `.seccolors*` / `.seccolor` (lưới 3 cột, ô đã đổi: tên đậm + dấu •). |
| `README.md` | Mô tả tính năng trong mục Features. |

## Kiểm tra
- `node --check` mọi file JS: OK. `node tools/check.mjs`: 0 lỗi.
- Script Playwright (file://), lời có Verse 1 + Chorus, nền tối mặc định:

| Bước | Verse (nhãn / lời) | Chorus (nhãn / lời) | Bảng màu |
|---|---|---|---|
| Tắt tô màu | #7CC8FF / null | #FFC94D / null | ẩn |
| Bật tô màu | #7CC8FF / #7CC8FF | #FFC94D / #FFC94D | hiện |
| Đổi Chorus → #ff0000 | #7CC8FF / #7CC8FF | #ff0000 / #ff0000 | `{"chorus":"#ff0000"}` |
| Tải lại trang | #7CC8FF / #7CC8FF | #ff0000 / #ff0000 | giữ nguyên |
| Tắt tô màu | #7CC8FF / null | #FFC94D / null | ẩn |
| Bật lại + "Màu mặc định" | #7CC8FF / #7CC8FF | #FFC94D / #FFC94D | `{}` |

- Đã chụp ảnh và xem: bảng màu (EN) và thumbnail Chorus chữ đỏ. Không có lỗi JS.
- Chưa kiểm tra: mở file .pptx có màu riêng bằng PowerPoint / WPS thật (phần xuất dùng sẵn `slide.labelColor` / `slide.lyricColor` nên tự theo màu mới).

## Lưu ý / hạn chế
- Màu riêng dùng cho cả nền sáng lẫn nền tối (màu mặc định vẫn tự đổi tông theo nền).
- Màu riêng chỉ có tác dụng khi bật "Tô màu lời theo đoạn"; tắt đi thì nhãn đoạn về màu mặc định (màu đã chọn vẫn được giữ).
- Thẻ tên đoạn trong phần soạn Flow vẫn dùng màu mặc định.
- Chưa commit.
