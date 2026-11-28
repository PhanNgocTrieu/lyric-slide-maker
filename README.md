# Slide lời bài hát

Dán lời bài hát vào, trang tự chia thành slide để trình chiếu hoặc tải về PowerPoint (.pptx).

## Chạy

Không cần build. Mở `index.html` bằng trình duyệt (double-click) là chạy.

Hoặc chạy server local và tự mở trình duyệt:

```
./run.sh          # hoặc: npm start   (mặc định port 8000, bận thì tự tăng)
./run.sh 3000     # chọn port khác
```

Khi sửa code, dùng VS Code + extension **Live Server** (chuột phải `index.html` → *Open with Live Server*) để trang tự tải lại mỗi khi lưu file.

## Tự kiểm tra (Playwright)

Cài một lần: `npm install && npx playwright install chromium`

```
npm run check                                   # dùng lời ví dụ có sẵn
npm run check -- loi.txt                        # dùng lời trong file
npm run check -- --lang=vi --per=4 --pos=bottom # đổi tuỳ chọn
npm run check -- vi.txt --en=en.txt             # song ngữ
npm run check -- --bg=nen.gif                   # ảnh / GIF làm nền chung
```

Script `tools/check.mjs` mở trang bằng Chromium headless, in danh sách slide (tên đoạn, lời, cỡ chữ), chụp ảnh toàn trang + từng slide, xuất thử .pptx rồi đọc lại nội dung, và báo lỗi JS/console/mạng. Kết quả nằm ở `tools/out/`. Thoát với mã 1 nếu có lỗi.

## Cấu trúc

```
index.html                 Khung giao diện
css/style.css              Toàn bộ style (giao diện + slide + màn hình trình chiếu)
js/utils.js                Hàm dùng chung: $, escapeHtml, toast
js/i18n.js                 Chữ giao diện tiếng Việt / tiếng Anh (I18N, t()) + chế độ sáng / tối
js/preset-backgrounds.js   Ảnh nền có sẵn — TỰ SINH từ assets/ bởi tools/build-backgrounds.py
js/parser.js               Tách lời thành đoạn: nhận tên đoạn (ĐK, Lời 1, Phiên khúc, [Chorus]…),
                           bỏ hợp âm, tự lặp điệp khúc, ghép đoạn Việt ↔ Anh, chia đều dòng mỗi slide
js/background.js           Kho ảnh (có sẵn + tải lên) và vẽ nền slide bằng canvas
js/background-picker.js    Mục "Ảnh nền": chế độ Tĩnh / Động, ảnh có sẵn, tải lên, dán ảnh
js/slides.js               Tạo danh sách slide, bố cục (computeLayout), tự co cỡ chữ, dựng phần tử slide
js/presenter.js            Màn hình trình chiếu (phím tắt, bấm, vuốt)
js/export-pptx.js          Xuất .pptx bằng PptxGenJS (tải từ CDN khi bấm nút)
js/example.js              Lời bài hát ví dụ
js/app.js                  Khởi động: đọc tuỳ chọn, vẽ lại (render), lưu bản nháp, gắn sự kiện
assets/images/             Ảnh nền gốc (.jpg/.png/.webp)
assets/gifs/               Nền GIF chuyển động (.gif)
```

Các file JS là script thường (không phải ES module) để mở trực tiếp bằng `file://` vẫn chạy — chúng dùng chung phạm vi toàn cục. Mỗi file chỉ khai báo hằng và hàm; `app.js` nạp cuối cùng và gọi các hàm `init…()` để khởi động. Thứ tự nạp trong `index.html` đúng như danh sách trên.

Luồng chính: ô tuỳ chọn thay đổi → `render()` (app.js) → `buildSlides()` (slides.js, dùng `parseLyrics` + `matchSections`) → `getBackground()` (background.js) → `sizeSlides()` → `createSlideElement()` cho thumbnail; trình chiếu và .pptx dùng lại `state.slides` đã tính sẵn.

## Tính năng

- **Tên đoạn (Verse, Chorus, Bridge…)** hiện ở đầu mỗi slide — bằng tiếng Anh, tiếng Việt hoặc cả hai (“Lời 1 · Verse 1”), mỗi loại đoạn một màu (Verse xanh dương, Chorus vàng, Pre-Chorus cam, Bridge hồng, Intro/Interlude xanh lá, Outro tím). Có tuỳ chọn tô màu cả lời theo đoạn. Trên nền sáng tự đổi sang tông màu đậm.
- **Song ngữ:** dán lời tiếng Anh vào ô thứ hai → tiếng Việt nửa trên, tiếng Anh nửa dưới (màu riêng, nhỏ hơn 2pt), đường kẻ rộng 3/4 slide ở giữa. Slide không có lời tiếng Anh thì chỉ hiện một ngôn ngữ.
  - **Tự ghép theo tên đoạn** (hàm `matchSections` trong `parser.js`), không cần cùng thứ tự: Lời 1 (hoặc Phiên khúc 1) ↔ Verse 1, ĐK/Điệp khúc ↔ Chorus, Cầu nối ↔ Bridge, Tiền điệp khúc ↔ Pre-Chorus… Điệp khúc lặp lại nhiều lần bên tiếng Việt thì bên tiếng Anh chỉ cần ghi 1 lần. Nếu cả hai bên đều không ghi tên đoạn thì ghép theo thứ tự. Đoạn không ghép được sẽ được cảnh báo dưới ô tiếng Anh.
  - Trong một đoạn, dòng tiếng Anh được chia theo tỉ lệ với dòng tiếng Việt.
- **Tựa đề song ngữ, nhiều dòng:** ô tên bài nhấn Enter để xuống dòng (mashup 2 bài → mỗi tên 1 dòng). Điền "Tên tiếng Anh" → slide tựa đề có tên Việt nửa trên, tên Anh (cùng màu chữ tiếng Anh) + tác giả nửa dưới.
- **Dòng lệnh trong ô lời** (đứng 1 mình trên 1 dòng, không phân biệt hoa thường, có thể để trong ngoặc như `[empty]`):
  - `title` / `tựa đề` → chèn slide tựa đề của bài tại chỗ đó. Nếu lời bắt đầu bằng `title` thì không thêm tựa đề tự động nữa.
  - `title: Tên Việt | Tên Anh` → slide tựa đề tuỳ ý (VD bài thứ 2 trong mashup).
  - `empty` / `trống` → slide trống (chỉ có nền, không chữ) — khác với “màn đen” cuối bài.
  - Mashup song ngữ: ghi `title` ở cả hai ô lời để tách từng bài → đoạn được ghép trong phạm vi từng bài (Verse 1 của bài 2 ↔ Verse 1 của bài 2).
- **Cỡ chữ đồng đều** (bật mặc định): mọi slide lời dùng chung một cỡ — slide dài nhất quyết định.
- **Giao diện song ngữ & sáng / tối:** nút **VI | EN** và ☀/☾ trên thanh đầu trang. Chỉ đổi chữ của giao diện — lời và tên đoạn trên slide vẫn theo tuỳ chọn *Tên đoạn hiển thị*. Lần đầu mở trang: ngôn ngữ theo trình duyệt, sáng/tối theo hệ điều hành; sau đó được nhớ. Thêm/sửa chữ giao diện: sửa cả 2 bảng `vi` và `en` trong `js/i18n.js`.
- **Ảnh nền — 2 chế độ:** *Tĩnh* chỉ hiện và chỉ nhận ảnh thường (`assets/images/`, .jpg/.png/.webp); *Động (GIF)* chỉ hiện và chỉ nhận .gif (`assets/gifs/`). Chọn sai loại file thì trang báo và không đổi nền. Mỗi chế độ nhớ ảnh đã chọn riêng, đổi qua lại không mất.
- **Ảnh nền có sẵn:** chọn ở mục Nền → *Ảnh có sẵn* / *GIF có sẵn* (bấm lại ảnh đang chọn để bỏ). Lựa chọn được nhớ khi tải lại trang (ảnh tự tải lên/dán thì không — quá lớn để lưu). Thêm ảnh: bỏ file .jpg/.png/.webp vào `assets/images/` rồi chạy `python3 tools/build-backgrounds.py` (cần Pillow) để sinh lại `js/preset-backgrounds.js` — ảnh được nhúng dạng data URI để mở bằng `file://` vẫn dùng được.
- **Nền GIF chuyển động:** chuyển sang chế độ *Động (GIF)* rồi chọn file .gif ở *GIF của bạn* (hoặc bỏ .gif vào `assets/gifs/` để thành ảnh có sẵn). GIF chạy khi xem trước và trình chiếu; trong .pptx, GIF là ảnh phủ kín slide (nằm dưới chữ) nên PowerPoint cũng chạy chuyển động khi trình chiếu. Làm tối ảnh nền vẫn áp dụng (lớp đen mờ phía trên GIF).
- **Ảnh nền từ clipboard:** copy ảnh rồi nhấn Ctrl+V ở bất kỳ đâu trên trang, hoặc bấm *📋 Dán ảnh* (chỉ ở chế độ Tĩnh).
- **Thanh kéo giữa phần chỉnh sửa và xem trước:** kéo để mở rộng phần chỉnh sửa (từ ~760px trở lên, lời Việt/Anh nằm cạnh nhau và các mục tuỳ chọn chia cột), nhấp đúp để chuyển giữa độ rộng mặc định và ~60% màn hình, hoặc chọn thanh rồi dùng phím ← →. Độ rộng được nhớ khi tải lại trang.
- **Xuất .pptx:** tên đoạn là ô chữ riêng có màu; file được chia thành các *Section* của PowerPoint theo đoạn (Verse 1, Chorus, Chorus (2)…).

## Ghi chú

- **Bố cục:** hàm `computeLayout` trong `slides.js` tính vị trí (theo % chiều cao) của tên đoạn, ô lời và đường kẻ — dùng chung cho xem trước, trình chiếu và .pptx.
- **Cỡ chữ:** ưu tiên giữ mỗi câu trên 1 dòng, chỉ cho xuống dòng khi chữ sẽ nhỏ hơn 44px. Slide được đo ở kích thước gốc 1280×720 px (hàm `fitFontSize` trong `slides.js`), rồi hiển thị bằng đơn vị `cqw` nên đúng tỉ lệ ở mọi kích thước. Khi xuất PowerPoint: pt = px × 0.75.
- **Font khi xuất .pptx:** PowerPoint dùng font cài trên máy. Nếu máy chiếu không có font đã chọn thì PowerPoint sẽ thay font khác; chọn Arial cho chắc.
