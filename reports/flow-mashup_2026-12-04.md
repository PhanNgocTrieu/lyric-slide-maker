# Flow cho mashup — nhận đúng đoạn của từng bài — 2026-12-04

## Vấn đề / Mục tiêu
Gộp 2–3 bài trong ô lời (ngăn bằng dòng `title: …`), bài nào cũng có Verse 1, Verse 2, Chorus.
Trong flow, dù đã ghi `title` của bài B, bước `Verse 1` vẫn lấy Verse 1 của bài A.

**Nguyên nhân:** `resolveFlow()` tìm đoạn trên toàn bộ lời và luôn lấy đoạn đầu tiên khớp tên → luôn là bài A.
Bước `title` trong flow chỉ tạo slide tựa đề, không có khái niệm "đang ở bài nào".

## Thay đổi
| File | Nội dung |
|---|---|
| `js/parser.js` | `splitFlowSongs()` tách lời thành các bài theo dòng `title` (`{ titleText, sections }`). `resolveFlow()` giữ "bài hiện tại": bước `title: Tên` chuyển sang bài có tựa khớp (`findFlowSong`, khớp cả đầu chuỗi, không phân biệt hoa thường) và dùng đúng tựa trong lời; `title` không tên → sang bài kế tiếp (trừ khi bài hiện tại chưa hát đoạn nào); bước mới `Bài 2` / `Song 2` (`FLOW_SONG_RE`) chuyển bài không tạo slide. Đoạn tìm trong bài hiện tại trước, không có mới lấy từ bài khác (`inOtherSong`). Mỗi kết quả có `songIndex`, `sectionSong`. |
| `js/flow.js` | Nút chèn nhanh chia theo từng bài ("Bài 1: Tên", nút TỰA ĐỀ + các đoạn của bài); bấm đoạn của bài khác với bài cuối flow → tự chèn `Bài k` trước (`flowEndSong`, `appendFlowStep(name, songIndex)`). Danh sách bước ghi nhãn bài của từng đoạn; bước lấy đoạn của bài khác viền cam + cảnh báo; bước `Bài k` hiện tên bài, sai số bài thì báo đỏ. Bảng tên đoạn thêm dòng "Chuyển bài (mashup)". |
| `js/i18n.js` | `flowSongStep`, `flowNoSong`, `flowNotFoundAny`, `flowOtherSong`, `flowBorrowed`, `flowRefSong`; `flowIntro` thêm hướng dẫn gộp nhiều bài (VI + EN). |
| `css/style.css` | `.flowchips.bysong`, `.flowsongrow`, `.flowsongname`, `.flowsong`, `.flowstep.warn`, `.flowwarn`. |
| `README.md` | Mục Song flow: gộp nhiều bài. |

## Kiểm tra
Playwright, lời 2 bài (bài A ở ô Tên bài, `title: Bài B`, mỗi bài có Verse 1 / Verse 2 / Chorus), cả đoạn trên 1 slide:

| Flow | Slide tạo ra |
|---|---|
| `Verse 1 -> Chorus -> title: Bài B -> Verse 1 -> Chorus -> Chorus` | Tựa A, V1(A), C(A), Tựa B, **V1(B), C(B), C(B)↻** |
| `title -> Verse 1 -> Chorus -> title -> Verse 1 -> Verse 2 -> Chorus` | Tựa A, V1(A), C(A), Tựa B, V1(B), V2(B), C(B) |
| `Verse 1 -> Bài 2 -> Verse 1 -> Chorus -> Bài 1 -> Chorus -> Bài 3` | V1(A), V1(B), C(B), C(A); `Bài 3` báo đỏ "Lời chỉ có 2 bài" |
| `title: b -> verse 2` | Tựa "Bài B" (đúng tựa trong lời), V2(B) |
| Bài B không có Verse 2: `… title: Bài B -> Verse 1 -> Verse 2` | Verse 2 lấy của bài A, viền cam + "Bài 2 không có đoạn này — đang lấy của Bài 1" |

- Nút chèn nhanh: flow `Verse 1 -> Chorus`, bấm Verse 1 ở hàng Bài 2 → `… -> Bài 2 -> Verse 1`.
- "Lấy theo thứ tự lời" → `Verse 1 -> Verse 2 -> Chorus -> title: Bài B -> Verse 1 -> Verse 2 -> Chorus`, tạo đúng 8 slide theo lời.
- Lời 1 bài (kiểm tra cũ của tab Flow): không đổi. `node tools/check.mjs`: 0 lỗi. Không có lỗi JS. Chụp ảnh tab Flow, đã xem.
- Chưa kiểm tra: mở .pptx bằng PowerPoint / WPS thật.

## Lưu ý / hạn chế
- Tên bài để chuyển lấy từ dòng `title: …` trong lời; bài 1 không có dòng title thì là "Bài 1" (tên ở ô Tên bài).
- `title: X` không khớp bài nào → coi như `title` không tên (sang bài kế tiếp) nhưng slide tựa ghi "X".
- Nhánh `feature/flow-mashup`, chưa commit.
