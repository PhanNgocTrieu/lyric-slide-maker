# Đổi "Lời bài hát / Lời tiếng Anh" thành "Lời phía trên / Lời phía dưới" — 2026-12-02

## Vấn đề / Mục tiêu
Hai ô nhập lời mang tên "Lời bài hát" và "Lời tiếng Anh", khiến người dùng hiểu ô trên chỉ dành cho tiếng Việt,
ô dưới chỉ dành cho tiếng Anh. Thực tế có bài hát đảo ngôn ngữ (tiếng Anh ở trên, tiếng Việt ở dưới).
Mục tiêu: đặt tên theo **vị trí trên slide** (trên / dưới đường kẻ), ngôn ngữ nào cũng được.

Logic không phải sửa: hai ô được ghép theo loại đoạn (Lời 1 = Verse 1, ĐK = Chorus, …), không theo ngôn ngữ,
nên đặt tiếng Anh ở ô trên vẫn ghép đúng. Chỉ cần đổi chữ trên giao diện và tài liệu.

## Thay đổi
| File | Nội dung |
|---|---|
| `js/i18n.js` (VI + EN) | `lblLyrics`: Lời phía trên / Above-line lyrics · `lblLyricsEn`: Lời phía dưới / Below-line lyrics · `optBi`: (2 ngôn ngữ, không bắt buộc) / (second language, optional) · `lblTitle`, `lblTitleEn`: Tên bài (phía trên / phía dưới) / Title (above / below) · placeholder, `biHint`, `biMissing`, `biUnused`, `hintLyrics` (`title: Tên trên \| Tên dưới`) · màu `colFgEn`: Chữ phía dưới / Below-line text |
| `index.html` | Chữ mặc định (tiếng Việt) giống i18n |
| `js/slides.js` | Comment đầu file: `lines` / `linesEn` = dòng trên / dưới (giữ tên biến và id ô để bản nháp đã lưu vẫn khôi phục được) |
| `README.md` | Bilingual slides, Features, bảng lệnh `title`, Troubleshooting |

## Kiểm tra
Playwright (Chromium headless):
- Tiếng Anh ở ô trên (`[Verse 1]`, `[Chorus]`, `[Verse 2]`, `Chorus` lặp lại), tiếng Việt ở ô dưới (`Lời 1`, `Lời 2`, `ĐK`, thứ tự khác ô trên):
  4 slide lời ghép đúng (Verse 1 ↔ Lời 1, Chorus ↔ ĐK ×2, Verse 2 ↔ Lời 2), slide tựa đề hiện "Amazing Grace" trên, "Ân điển lạ lùng" dưới. Đã chụp ảnh và xem.
- Nhãn, gợi ý, placeholder đúng ở cả VI và EN.
- `node tools/check.mjs`: xuất .pptx 10 slide, 0 lỗi. Không có lỗi JS.

## Lưu ý / hạn chế
- Phần lời phía dưới vẫn nhỏ hơn 2pt và dùng màu "Chữ phía dưới" như trước (theo vị trí, không theo ngôn ngữ).
- Chưa commit (cùng với thay đổi tab "Tải font" trước đó).
