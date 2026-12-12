# Vị trí "Phía trên": lời xếp từ trên xuống, chỉ tràn khi chạm đáy — 2026-12-12

## Vấn đề / Mục tiêu
- Ảnh `bugs/Screenshot 2026-12-12 at 13.04.53.png`: chế độ Cố định (px) + Phía trên → slide lời tràn 184%; tựa đề bị đẩy lên và nhỏ lại.
- Nguyên nhân lời tràn: ở "Phía trên", vùng lời chỉ cao 31% slide (42% nếu song ngữ) — bằng vùng của "Phía dưới" — nên chữ bị thu nhỏ (Tự động) hoặc tràn (Cố định).
- Yêu cầu: "Phía trên" tính từ trên xuống; chỉ khi chạm đáy mới là tràn.
- Tựa đề: bản sửa (luôn ở giữa, 100px) đã có trong code. Khi chụp ảnh, trang có thể đã tải đúng lúc tôi `git stash` để đo code cũ (js/slides.js ghi lại lúc 13:04:56), nên vẫn chạy code cũ. Lần sau không dùng stash trong thư mục làm việc của người dùng.

## Thay đổi
| File | Nội dung |
|---|---|
| `js/slides.js` | `computeLayout('top')`: vùng lời từ dưới tên đoạn tới 92% (88% nếu song ngữ + có tên đoạn) như "Giữa", chữ sát đỉnh. Song ngữ: thêm `layout.stack`; `stackFromTop()` xếp lời trên → đường kẻ → lời dưới sát nhau từ đỉnh xuống theo cỡ chữ đã chọn (đo bằng `measureTextHeight` / `stackedFill`). Cố định (px): `fill` / `maxFit` tính theo cả khối lời so với vùng lời. Hằng `DIVIDER_GAP`. |
| `css/style.css` | `.slide .t.nw .ph { white-space: nowrap }` — lỗi có từ trước: `text-wrap: balance` của `.ph` ghi đè nowrap, thumbnail nhỏ bị xuống dòng dù lúc đo (1280px) câu vẫn vừa 1 dòng → chữ cao hơn lúc đo, đè lên tên đoạn. |
| `README.md` | Mô tả vị trí Top. |

## Kiểm tra
Playwright, lời ví dụ, slide lời đầu tiên (Verse 1):

| Trường hợp | Trước | Sau |
|---|---|---|
| 1 ngôn ngữ, Tự động, Top | ô 11–42% | 84px, ô 11–92%, sát đỉnh (bằng cỡ ở Giữa: 84px) |
| 1 ngôn ngữ, Cố định 72px, Top | ô 11–42% | fill 0.6 (ok), giống Giữa |
| Song ngữ, Tự động, Top | ô 11–53% | 51px (bằng Giữa), lời trên 11–29.2%, kẻ 31.4%, lời dưới từ 33.6% |
| Song ngữ, Cố định 72px, Top | fill 2.73 | fill 1.4 (Giữa cũng 1.4), gợi ý cỡ vừa 59px (Giữa: 52px) |

- Đã chụp ảnh và xem thumbnail: lời sát dưới tên đoạn, không đè; tràn thì lời dưới chạy ra quá đáy và slide được đánh dấu tràn.
- `.pptx` (`check.mjs --pos=top --per=4`): ô chữ slide 2 nằm từ 11% xuống, kẻ ở giữa 2 ô, không ra ngoài slide.
- `node tools/check.mjs --pos=top|center|bottom`: 0 lỗi. Không có lỗi JS.
- Do sửa CSS `.ph`, ví dụ song ngữ ở chế độ Tự động giảm từ 52px còn 51px (cả ở Giữa): trước đây đo sai vì câu được phép xuống dòng trong `.ph`.
- Chưa mở .pptx bằng PowerPoint / WPS thật.

## Lưu ý / hạn chế
- "Phía dưới" giữ nguyên (vùng lời ở phần dưới cho livestream).
- Song ngữ + tràn: ô lời dưới kéo dài theo chữ, có thể ra ngoài slide (slide đã được đánh dấu tràn).
- Chưa commit.
