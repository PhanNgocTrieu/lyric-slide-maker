# Ghép đúng các đoạn trùng tên khi bài hát đảo ngôn ngữ — 2026-12-02

## Vấn đề / Mục tiêu
Bài hát hát tiếng Việt trước rồi tiếng Anh, đặt lời như sau:
- Ô trên: `Câu 1`, `Điệp khúc`, `Verse 1`, `Chorus`
- Ô dưới: `Verse 1`, `Chorus`, `Câu 1`, `Điệp khúc`

App báo "⚠ Below-line sections not matched: Verse 1". Cảnh báo **đúng**: slide ghép sai thật.
Đoạn tiếng Anh `Verse 1` ở nửa sau có lời tiếng Anh ở dưới (trùng lặp), còn `Câu 1` ở ô dưới không được dùng.

Nguyên nhân (`matchSections` trong `js/parser.js`): đoạn có số (`Câu 1` = `Verse 1` = verse#1) luôn ghép với đoạn
verse#1 **đầu tiên** của ô dưới. Điệp khúc (không có số) đã ghép theo thứ tự xuất hiện nên đúng.

## Thay đổi
| File | Nội dung |
|---|---|
| `js/parser.js` | `matchSections`: `enByKindAndNum` lưu danh sách mọi đoạn cùng loại + số. Lần xuất hiện thứ k ở ô trên ghép với lần thứ k ở ô dưới; ô dưới thiếu thì dùng lần đầu (giữ hành vi cũ khi chỉ viết 1 lần). Cập nhật comment |
| `README.md` | Mục Bilingual slides: thêm quy tắc ghép đoạn trùng tên + ví dụ bài đảo ngôn ngữ |

## Kiểm tra
Playwright, số dòng mỗi slide = 2, lời đúng như người dùng gửi:

| Slide (đoạn ở trên) | Trước | Sau |
|---|---|---|
| Câu 1 (Việt) | dưới: Verse 1 (Anh) ✓ | dưới: Verse 1 (Anh) ✓ |
| Điệp khúc (Việt) | dưới: Chorus (Anh) ✓ | dưới: Chorus (Anh) ✓ |
| Verse 1 (Anh) | dưới: Verse 1 (Anh) ✗ | dưới: Câu 1 (Việt) ✓ |
| Chorus (Anh) | dưới: Điệp khúc (Việt) ✓ | dưới: Điệp khúc (Việt) ✓ |
| Cảnh báo | "Below-line sections not matched: Verse 1" | Không còn cảnh báo |

Kiểm tra không ảnh hưởng trường hợp cũ: chạy cùng bộ thử với code cũ và code mới, so `diff`, kết quả **giống hệt**:
- Lời 1 / ĐK / Lời 2 / ĐK lặp, ô dưới thứ tự khác (Verse 2, Chorus, Verse 1).
- Ô trên viết lại `Verse 1` 2 lần, ô dưới chỉ 1 lần (dùng lại lần đầu).
- Mashup 2 bài có dòng `title` ở cả 2 ô.
- Lời ví dụ của `tools/check.mjs` (0 lỗi).

## Lưu ý / hạn chế
- Thấy trong lúc thử (có từ trước, không do thay đổi này): trong mashup, dòng `ĐK` để trống ở bài 2 tự chèn lời điệp khúc của **bài 1** (lấy theo tên đoạn trên toàn bộ lời). Chưa sửa.
- Chưa commit.
