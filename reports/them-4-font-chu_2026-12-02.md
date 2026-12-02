# Thêm 4 font chữ (hỗ trợ tiếng Việt + tiếng Anh) — 2026-12-02

## Vấn đề / Mục tiêu
Người dùng muốn thêm 3–4 font chữ mới, hiển thị đúng cả tiếng Việt lẫn tiếng Anh.
Chọn 4 font Google Fonts (giấy phép OFL) có bộ ký tự tiếng Việt đầy đủ, mỗi font một phong cách khác nhau:

| Font | Phong cách | Dùng hợp |
|---|---|---|
| Nunito | Sans-serif bo tròn, mềm mại | Thờ phượng nhẹ nhàng, thiếu nhi |
| Oswald | Sans-serif cao, hẹp, đậm | Câu dài, livestream (chữ phía dưới) |
| Playfair Display | Serif sang trọng | Thánh ca, tựa đề |
| Dancing Script | Chữ viết tay | Bài chậm, Giáng Sinh, cưới |

## Thay đổi
| File | Nội dung |
|---|---|
| `index.html` | Thêm 4 font vào link Google Fonts (độ đậm 500, 700) và 4 `<option>` vào ô chọn `#font` (sau Noto Serif, trước Arial) |
| `js/export-pptx.js` | Thêm 4 font vào `FONT_FILES` để hộp thoại "Tải font chữ?" sau khi tải .pptx đóng gói đúng file .ttf |
| `assets/fonts/Nunito/`, `Oswald/`, `PlayfairDisplay/`, `DancingScript/` | Mỗi thư mục có `*-Regular.ttf`, `*-Bold.ttf` (tải từ Google Fonts) và `OFL.txt` (từ repo google/fonts) |
| `README.md` | Mục Features: liệt kê 9 font, đều hỗ trợ tiếng Việt |

## Kiểm tra
- Kiểm tra bảng ký tự (cmap) của cả 16 file .ttf với 89 ký tự tiếng Việt (ă â đ ê ô ơ ư và mọi dấu thanh, hoa + thường): **đủ hết**, không thiếu ký tự.
- Playwright (http): chọn lần lượt từng font mới → `document.fonts.check()` = true, `font-family` của slide đúng tên font, chụp ảnh slide tiếng Việt + tiếng Anh và xem: dấu hiển thị đúng ở cả 4 font.
- `fetch('assets/fonts/<dir>/<file>')` cho file font mới → 200 (đóng gói .zip được).
- `node tools/check.mjs`: 0 lỗi. `node --check` mọi file JS: ổn. Không có lỗi JS / console.

Chưa kiểm tra: mở .pptx bằng PowerPoint / WPS thật và cài font .ttf lên máy (không có trên máy này).

## Lưu ý / hạn chế
- Dancing Script là chữ viết tay: kết hợp với "Viết hoa" sẽ khó đọc hơn; nên tắt viết hoa khi dùng.
- Như các font cũ, PowerPoint cần cài font trên máy trình chiếu (app đã hỏi tải .zip sau khi xuất).
- Chưa commit.
