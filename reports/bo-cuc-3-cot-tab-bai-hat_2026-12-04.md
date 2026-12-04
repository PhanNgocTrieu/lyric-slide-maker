# Bố cục 3 cột + tab bài hát — 2026-12-04

## Vấn đề / Mục tiêu
Người dùng muốn:
- **Trái (cố định):** thanh điều hướng — ✏️ Soạn lời, 🔤 Tải font, ❓ Hướng dẫn (bảng tên đoạn, cách làm nhiều bài), ▦ "Slides" (mọi slide dạng lưới ở giữa, ẩn cột xem trước bên phải).
- **Giữa:** phần soạn lời và tuỳ chọn. Mỗi bài là một **tab** (tên bài, flow, lời); nút **+** thêm bài; slide tạo theo thứ tự tab; giữ chuột vào tab rồi kéo để đổi thứ tự.
- **Phải (cố định):** cột xem trước duy nhất, luôn hiện (bỏ tab "Xem trước" và cột xem trước riêng của Flow).
- Bố cục & màu sắc đẹp hơn.

Tab bài hát cũng giải quyết gọn vấn đề mashup ở báo cáo trước: flow của mỗi bài chỉ tìm đoạn trong lời của bài đó.

## Thay đổi
| File | Nội dung |
|---|---|
| `index.html` | Thay `<aside>` + `<main>` (tab Xem trước / Flow / Tải font) bằng: `nav.rail#nav` (4 mục), `main.center#center` gồm `#editorPane` (thanh `#songTabs`, thẻ bài hát: tên trên / dưới / tác giả, lời trên / dưới, khối Flow; lưới `.optgrid` 3 thẻ Chia slide / Chữ / Nền — markup cũ giữ nguyên), `#helpPane` (4 thẻ hướng dẫn + bảng tên đoạn), `#fontsPane`; thanh kéo `#split`; cột `section.preview#preview` (`#count`, `#fitSum`, `#grid`, `#empty`). Nạp thêm `js/songs.js`. |
| `js/songs.js` (mới) | `state.songs` / `state.activeSong`; `storeActiveSong()` / `loadActiveSong()` (ô nhập luôn hiển thị bài đang mở); `addSong`, `removeSong` (hỏi trước nếu có nội dung), `selectSong`, `reorderSongs`; `renderSongTabs()` (số thứ tự, tên, 🔀 khi có flow, ×, nút "+ Thêm bài"); `enableTabDrag()` — giữ 180 ms rồi kéo, đổi chỗ trực tiếp trong thanh tab, bấm nhanh = mở tab; `restoreSongs()` chuyển bản nháp cũ (1 bài) sang danh sách bài. |
| `js/slides.js` | `buildSongSlides(song, options, sectionStart)` tạo slide cho một bài (tựa đề, flow, ghép lời 2 ngôn ngữ); `buildSlides()` ghép các bài theo thứ tự tab, gắn `songIndex`, `sectionIndex` đếm liên tục (.pptx tách section đúng); gợi ý ghép lời + danh sách flow chỉ cho bài đang mở. `titleInfo(song, …)`. |
| `js/app.js` | `readOptions()` lấy `songs` (tên đã làm sạch), `activeSong`, `title` = tên các bài (tên file .pptx); bỏ `flow` / `useFlow`. `isBilingualInput()` xét mọi bài. `renderThumbnails()` chèn dòng `songSeparator()` giữa các bài (bấm để mở bài). Bản nháp lưu `songs` + `activeSong`. `setView()` thay `setMainTab()`. Thanh kéo giờ đổi độ rộng cột xem trước (`--preview-w`, khoá `lyricSlides.previewW`). Sự kiện vẽ lại gắn vào `#editorPane`. |
| `js/flow.js` | Bỏ cột xem trước riêng (`renderFlowPreview`), chấm báo tab, ô "Tạo slide theo flow"; link "Bảng tên đoạn" mở mục Hướng dẫn; cập nhật 🔀 trên tab. |
| `js/font-download.js` | Bỏ `setMainTab()` / gắn tab cũ (chuyển sang `setView()`). |
| `js/i18n.js` | Thêm `nav*`, `song*`, `hintLyricsShort`, `optFlow`, `flowHelpLink`, `help*` (VI + EN); bỏ `tabFlow`, `tipFlow`, `chkUseFlow`, `flowParts`, `flowOff`; sửa `splitAria`, `emptyP`, `flowIntro`. |
| `css/style.css` | Bảng màu mới (xanh dịu hơn, `--acc-soft`, `--card-shadow`); lưới 4 cột `104px | 1fr | 7px | --preview-w`, mỗi cột cuộn riêng; thanh điều hướng (mục đang mở nền vàng nhạt + vạch trái); thẻ `.card`; tab bài hát (tab đang mở có vạch vàng trên, nối liền thẻ); `.preview` (cột dọc) và `.app.slidesview` (lưới ở giữa); `.songsep`; trang Hướng dẫn; màn hình ≤1100px thu hẹp, ≤860px xếp dọc (điều hướng thành thanh ngang). Xoá CSS cũ của `aside`, `#mainTabs`, `.mainbar`, cột xem trước Flow. |
| `README.md` | Usage: Layout, Several songs; Features; Song flow; Project structure; Architecture. |

## Kiểm tra
- `node --check` mọi file JS; `node tools/check.mjs` (lời ví dụ song ngữ, xuất .pptx): **0 lỗi**.
- Playwright (1500×950), 3 bài: "Bước với Chúa" (flow `Câu 1 -> ĐK -> ĐK`), "Bài thứ hai" (flow `Verse 1 -> Chorus`), "Bài ba" (không flow):

| Kiểm tra | Kết quả |
|---|---|
| Slide theo thứ tự tab | Tựa 1, V1, C, C↻ · Tựa 2, V1, C · Tựa 3, V1 · đen |
| Mở lại tab 1 | ô Flow hiện đúng flow bài 1, 3 bước |
| Giữ chuột tab 3 rồi kéo lên đầu | thứ tự slide Bài ba → Bước với Chúa → Bài thứ hai; tab đang mở đi theo bài |
| Bấm nhanh tab (không kéo) | chỉ mở tab |
| Tải lại trang | giữ nguyên các bài, thứ tự, tab đang mở |
| Xoá bài 2 (×) | còn 2 bài, slide cập nhật |
| Mục Slides / Hướng dẫn / Tải font | lưới ở giữa có dòng tên bài / 4 thẻ hướng dẫn + bảng / 9 thẻ font |
| Cỡ chữ Cố định | gợi ý "tối đa 3 dòng" (song ngữ) vẫn đúng |

- Chụp ảnh và đã xem: Soạn lời, Slides, Hướng dẫn, chế độ tối, màn hình 800px, các thẻ tuỳ chọn. Sửa sau khi xem: thanh trái rộng 104px (chữ "Hướng dẫn" không xuống dòng), thẻ tuỳ chọn tối thiểu 320px (nút "Cố định (px)" bị cắt).
- Không có lỗi JS.
- Chưa kiểm tra: kéo tab trên màn hình cảm ứng thật; mở .pptx bằng PowerPoint / WPS.

## Lưu ý / hạn chế
- Bỏ ô "Tạo slide theo flow": flow trống = theo thứ tự lời (muốn tắt thì xoá flow).
- Bản nháp cũ được chuyển thành 1 bài (kể cả flow). Độ rộng cột trái cũ (`lyricSlides.sideW`) không còn dùng.
- Khi có > 1 bài, lời trong mỗi tab vẫn có thể chứa dòng `title` (cách cũ) — vẫn hoạt động.
- Làm trên nhánh `feature/flow-mashup` (cùng thay đổi flow mashup chưa commit), chưa commit.
