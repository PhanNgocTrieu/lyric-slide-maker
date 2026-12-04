# Tab "Flow" — tạo slide theo thứ tự hát — 2026-12-04

## Vấn đề / Mục tiêu
Người dùng muốn ghi lời mỗi đoạn một lần (VD `Câu 1`, `Điệp khúc`) rồi ghi thứ tự hát riêng
(`Câu 1 (verse 1) -> ĐK -> ĐK`) để trang tự tạo slide theo đúng thứ tự đó. Flow phải ánh xạ được với lời;
làm thành tab / navigation riêng. Nhánh: `feature/song-flow`.

## Thay đổi
| File | Nội dung |
|---|---|
| `js/parser.js` | Thêm `parseFlow()` / `parseFlowStep()` (tách bước theo `->` `→` `>` `,` `;` xuống dòng; nhận `x2`, `title`, `empty`; bỏ phần trong ngoặc như `Câu 1 (verse 1)`), `findFlowSection()` + `resolveFlow()` (ghép bước ↔ đoạn lời theo loại + số, ưu tiên đoạn gốc). |
| `js/slides.js` | `buildSlides()` dựng danh sách `sequence` theo flow (nếu bật và có bước), ngược lại theo thứ tự lời như cũ. Đoạn hát lần 2 trở đi đánh dấu ↻; `sectionIndex` theo bước flow để .pptx tách section đúng. Gọi `showFlowSteps()`. |
| `js/flow.js` (mới) | Giao diện tab Flow: nút chèn nhanh các đoạn có trong lời + TỰA ĐỀ / TRỐNG, nút "Lấy theo thứ tự lời", "Xoá flow", danh sách bước → đoạn (câu đầu, số slide, báo đỏ bước không khớp), chấm báo trên tab khi đang dùng flow. |
| `index.html` | Thêm tab `🔀 Flow` và `#flowPane` (checkbox `useFlow`, ô `flow`); nạp `js/flow.js`. |
| `js/font-download.js` | `setMainTab()` ẩn / hiện thêm `#flowPane`. |
| `js/app.js` | `readOptions()` đọc `flow`, `useFlow`; thêm vào `SAVED_FIELDS`; gọi `initFlow()`. |
| `js/i18n.js` | Chuỗi tab Flow (VI + EN). |
| `css/style.css` | Style tab Flow (cuối file). |
| `README.md` | Features, mục Usage → Song flow, Project structure, Architecture. |

## Kiểm tra
- `node --check` mọi file JS: OK. `node tools/check.mjs`: 10 slide, **0 lỗi** (không dùng flow → giống trước).
- Script Playwright (scratchpad) với lời mẫu của người dùng (`Câu 1` + `Điệp khúc`, 2 dòng / slide):

| Flow | Slide tạo ra |
|---|---|
| (trống) | Tựa đề, Verse 1 ×2, Chorus ×2, đen — 6 slide (như cũ) |
| `Câu 1 (verse 1) -> ĐK -> ĐK` | Tựa đề, Verse 1 ×2, Chorus ×2, Chorus ↻ ×2, đen — 8 slide |
| `Verse 1 -> Chorus x2, Câu 2⏎empty -> Bridge -> title` | 7 bước; `Câu 2`, `Bridge` báo đỏ "không có trong lời" và bị bỏ qua; có slide trống + slide tựa đề |
| tắt "Tạo slide theo flow" | quay về thứ tự lời (6 slide) |

- Nút "Lấy theo thứ tự lời" → `Verse 1 -> Chorus`; bấm nút đoạn → thêm ` -> Verse 1`; tải lại trang giữ nguyên flow.
- Chụp ảnh tab Flow và tab Xem trước, đã xem: hiển thị đúng. Không có lỗi JS.
- Chưa kiểm tra: mở file .pptx bằng PowerPoint / WPS thật.

## Cập nhật: bảng tên đoạn có thể ghi
Mục tiêu: người dùng biết chính xác tên đoạn được nhận ra, tránh ghi `L1` thay cho `Verse 1` / `Câu 1`.

| File | Nội dung |
|---|---|
| `index.html` | Khối `<details class="flowref" open>` "Bảng tên đoạn có thể ghi" ở cuối tab Flow, **dưới** danh sách bước (lần đầu đặt phía trên khiến danh sách bước bị đẩy khỏi màn hình, người dùng tưởng đã bị xoá → đã chuyển xuống dưới). |
| `js/flow.js` | `renderFlowReference()` sinh bảng từ `SECTION_KEYWORDS` + `COMMANDS` (parser.js) nên luôn khớp với bộ nhận tên đoạn; cột Loại đoạn (nhãn màu VI · EN), Có thể ghi, Ví dụ; thêm dòng title / empty / lặp `x2`. Vẽ lại khi đổi ngôn ngữ. Hằng `FLOW_REF_KINDS`, `FLOW_REF_UPPER`, `FLOW_REF_EXAMPLES`. |
| `index.html` (lần 3) | Theo yêu cầu, đưa bảng lên **đầu** tab Flow (ngay sau đoạn giới thiệu, trước ô Flow), `id="flowRef"`. |
| `js/flow.js` (lần 3) | Nhớ trạng thái mở / thu gọn của bảng trong `localStorage` (`FLOW_REF_OPEN_KEY` = `lyricSlides.flowRefOpen`) — thu gọn một lần thì lần sau mở trang vẫn thu gọn, ô Flow và danh sách bước hiện ngay. |
| `index.html`, `js/flow.js`, `css/style.css` (lần 4) | Bảng chỉ hiện **tối đa 6 dòng**, còn lại cuộn trong khung `#flowRefWrap`; dòng tiêu đề cột dính trên cùng khi cuộn. `fitFlowReferenceHeight()` đo chiều cao thật của 6 dòng đầu (`FLOW_REF_VISIBLE_ROWS`), `ResizeObserver` đo lại khi bảng hiện ra / đổi độ rộng. |
| `js/i18n.js` | `flowRefTitle`, `flowRefHint`, `flowRefKind`, `flowRefNames`, `flowRefExample`, `flowRefRepeat`; `flowUnknown` thêm "— xem bảng tên đoạn". |
| `css/style.css` | Style bảng `.flowref`, `.flowtable`; nhãn không màu (TITLE / EMPTY) dùng nền xám `#c9ced8` để đọc được ở chế độ tối. |
| `README.md` | Mục Song flow nhắc tới bảng. |

Kiểm tra (Playwright): khung bảng cao 265px / nội dung 496px ở 1400px (cuộn tới cuối thấy Kết … Lặp lại bước, tiêu đề cột vẫn hiện); cửa sổ 900px: 546px / 881px (vẫn 6 dòng, dòng xuống hàng nên cao hơn). Bảng ở đầu tab, thu gọn → tải lại trang vẫn thu gọn (`open = false`), danh sách bước hiện trong màn hình 1400×1000. Flow `L1 -> ĐK -> PK 1 -> Refrain x2` → `L1` báo đỏ "Không nhận ra tên đoạn — xem bảng tên đoạn", các bước còn lại khớp (PK 1 → Verse 1, Refrain → Chorus). Chụp ảnh bảng ở VI / chế độ sáng và EN / chế độ tối, đã xem. `node tools/check.mjs`: 0 lỗi. Không có lỗi JS.

## Cập nhật: cột xem trước bên phải tab Flow
Mục tiêu: vừa sửa flow vừa thấy slide; slide xếp từ trên xuống, có thanh cuộn riêng. Tab "Xem trước" giữ nguyên.

| File | Nội dung |
|---|---|
| `js/app.js` | Tách `createThumbnail()` ra khỏi `renderThumbnails()` để dùng chung; `renderThumbnails()` gọi thêm `renderFlowPreview(options)`. |
| `js/flow.js` | `renderFlowPreview()`: vẽ `state.slides` vào `#flowGrid` (chỉ khi tab Flow đang mở, giữ vị trí cuộn khi vẽ lại), cập nhật số slide. |
| `js/font-download.js` | `setMainTab('flow')` vẽ cột xem trước ngay khi mở tab. |
| `index.html` | `#flowPane` chia `.flowmain` (nội dung cũ) + `.flowside` (tiêu đề "Xem trước · n slide" + `#flowGrid`). |
| `css/style.css` | Lưới 2 cột (cột phải `clamp(220px, 28%, 340px)`), cột phải `sticky`, cao tối đa `100dvh − 100px`, cuộn riêng; `.flowgrid .thumb { flex: none }` giữ tỉ lệ 16:9; dưới 1100px chuyển thành 1 cột, xem trước nằm dưới, cao tối đa 70dvh. |

Kiểm tra (Playwright, 1500×950): flow `Câu 1 -> ĐK -> ĐK` → cột phải 8 slide (khớp `state.slides`), khung 806px / nội dung 1294px (cuộn được); cuộn vùng chính 500px → cột phải vẫn dính trên; đổi flow thành `Câu 1 -> ĐK` → cột tự cập nhật 6 slide, tab Xem trước cũng 6; bấm slide 2 trong cột → mở trình chiếu "2 / 6". Lần đầu slide bị ép dẹt (flex co lại) → đã thêm `flex: none`. Cửa sổ 1000px: 1 cột. `node tools/check.mjs`: 0 lỗi; không có lỗi JS.

## Cập nhật: cột xem trước ghim cố định (fixed-top)
Mục tiêu: cột xem trước bắt đầu ngay dưới thanh tiêu đề, kéo tới đáy màn hình, đứng yên khi cuộn.

| File | Nội dung |
|---|---|
| `js/font-download.js` | `setMainTab()` bật / tắt class `flowmode` trên `#app` khi mở / rời tab Flow. |
| `css/style.css` | `.flowside` đổi từ `sticky` trong lưới 2 cột sang `position: fixed; top: 64px; right: 0; bottom: 0`, rộng `--flow-side-w = clamp(240px, 24vw, 360px)`, viền trái; `.app.flowmode main` chừa lề phải bằng độ rộng cột. Bỏ lưới 2 cột của `#flowPane`. Dưới 1100px: bỏ ghim, cột nằm dưới nội dung flow (như trước). |

Kiểm tra (Playwright, 1500×950): cột ở `top 64 / right 1500 / bottom 950 / rộng 360`, nội dung flow kết thúc ở x = 1116 (không bị che); cuộn vùng chính 500px → cột không đổi vị trí; khung slide 836px / nội dung 1570px (cuộn riêng); về tab Xem trước → lề phải trở lại 24px, lưới slide như cũ; bấm slide trong cột → trình chiếu "2 / 6". `node tools/check.mjs`: 0 lỗi; không có lỗi JS.

## Lưu ý / hạn chế
- Đoạn không có tên trong lời thì không gọi được trong flow (cần ghi tên đoạn).
- Mashup có 2 đoạn cùng tên (VD 2 bài cùng có "ĐK"): flow luôn lấy đoạn đầu tiên.
- Bước ghi tên không nhận ra (VD "Solo") báo "Không nhận ra tên đoạn" và bị bỏ qua.
- Chưa commit.
