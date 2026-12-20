---
name: pptx-export
description: Kiến thức và cách kiểm tra phần xuất PowerPoint (.pptx) của Lyric Slide Maker — PptxGenJS, xử lý lại file bằng JSZip (finalizePptx), nhúng video nền tự chạy/lặp, bỏ viewProps, hỏi tải font. Dùng khi sửa js/export-pptx.js hoặc khi người dùng báo lỗi file .pptx.
---

# Xuất PowerPoint

## Luồng (`js/export-pptx.js`)
1. `exportPptx()` — nạp PptxGenJS 3.12.0 từ CDN (`loadPptxLibrary`, có sẵn `window.JSZip` đi kèm).
2. Nền video + ô `#pptVideo` bật → `loadVideoForPptx()` fetch file video (chỉ mp4/m4v/mov; WebM → ảnh tĩnh + thông báo;
   `file://` → không fetch được → ảnh tĩnh + thông báo).
3. `buildPresentation(slides, options, embedVideo)` → `{ presentation, videoSlides }`. LAYOUT_WIDE 13.333×7.5 in.
   Cỡ chữ: `pt = px × 0.75`; tiếng Anh nhỏ hơn 2pt. Tên đoạn là ô chữ riêng. Mỗi đoạn là một PowerPoint section.
   Nền: ảnh JPEG làm `slide.background`; GIF là ảnh phủ kín + `addDimLayer`; video chỉ thêm `addDimLayer` (video chèn sau).
   - **Tốc độ**: `loadPptxLibrary()` gọi `installFastSetImmediate()` TRƯỚC khi nạp thư viện. JSZip trong bundle chỉ kiểm tra
     `setImmediate` lúc nạp; không có thì dùng `setTimeout(0)` (~10ms mỗi file → vài giây cho 1 file .pptx). Đừng bỏ.
4. `presentation.write({ outputType: 'arraybuffer' })` → `finalizePptx()` sửa zip bằng JSZip:
   - `dedupeMedia()`: PptxGenJS lưu ảnh nền / GIF riêng cho TỪNG slide → gộp file trùng trong `ppt/media`, sửa `.rels`
     trỏ về file giữ lại; ảnh lưu STORE (không nén lại). 26 slide nền GIF: 21MB → 1MB.
   - `removeMissingOverrides()`: bỏ `<Override>` trỏ tới phần không có (PptxGenJS khai báo slideMaster2…N).
   - `removeViewProps()`: xoá `ppt/viewProps.xml` + quan hệ + content type (PptxGenJS ghi zoom 136% và vị trí cuộn lệch).
   - Video (mỗi bài có thể có nền riêng): mỗi video khác nhau lưu **1 file** `ppt/media/bg-video-N.<ext>` (STORE, không nén)
     + `bg-video-N-poster.jpg`; `finalizePptx(data, [{ video, slides }])`. Mỗi slide có video thêm
     3 quan hệ (`rIdBgVideo`, `rIdBgMedia`, `rIdBgPoster`), `<p:pic>` (id 9000) là hình **đầu tiên** trong `spTree`
     (nằm dưới lớp làm tối và chữ), và `<p:timing>` "phát tự động + lặp đến khi dừng + tắt tiếng" (`videoTimingXml`).
   - **Video chạy liền** (`opts.pptContinuous`): `buildPresentation` gộp các slide liên tiếp cùng video thành 1 slide file
     (đếm hình bằng `pptSlide._slideObjects.length` → `animations`); `lyricSteps()` chia id hình theo từng slide cũ,
     `videoTimingXml(durationMs, steps)` thêm mỗi lần bấm Next: nhóm cũ `exit/fade`, nhóm mới `entr/fade` (cùng `<p:mainSeq>`
     với phần tự phát video). Số hình không khớp → báo lỗi. PowerPoint không có cách nào khác để video chạy xuyên nhiều slide.
5. `saveFile()`. Tải font **không** còn đi kèm .pptx: tách sang tab "Tải font" (`js/font-download.js`, tải nhiều font thành 1 .zip).

## Quy tắc
- PptxGenJS **sửa trực tiếp** object tuỳ chọn truyền vào (vd `shadow`: pt → EMU; app không còn đổ bóng chữ). Không dùng chung 1 object cho nhiều
  `addText` / `addShape` — từ lần dùng thứ 2 giá trị bị nhân lên (alpha 6000000000…) → PowerPoint báo "Repair".
  Mỗi lần gọi tạo object mới. Kiểm tra: không có `<a:alpha val>` > 100000, `blurRad` / `dist` / `dir` bất thường.
- Chữ người dùng nhập đưa vào .pptx phải qua `cleanControlChars()` (`utils.js`): ký tự điều khiển (`\v`, `\u0008`…)
  làm XML hỏng → PowerPoint báo "found a problem with content… Repair". `toUpper()` trong `addSlideText` đã làm việc này.
- Muốn thứ PptxGenJS không hỗ trợ → sửa XML trong `finalizePptx`, không fork thư viện.
- Mọi XML chèn vào phải hợp lệ và đúng thứ tự phần tử của OOXML (`p:sld`: cSld → clrMapOvr → transition → timing → extLst).
- Thêm font mới vào app → thêm TTF tĩnh Regular + Bold có đủ dấu tiếng Việt + `OFL.txt` vào `assets/fonts/<Dir>/`
  khai báo trong `FONT_FILES` (`js/font-download.js`), thêm `<option>` vào `#font` và vào link Google Fonts trong `index.html`. Lấy TTF tĩnh: `curl -A "Wget/1.21" "https://fonts.googleapis.com/css2?family=<Tên>:wght@400;700"`.
  Kiểm tra dấu: `fc-query --format='%{charset}'` phải chứa đủ các chữ như ơ ư ạ ả ấ ầ ẩ ẫ ậ … đ.
- WPS Office: có thể không hiện chữ trên video, vùng soạn thảo trống — lỗi của WPS, không phải của file.
  Luôn hỏi người dùng mở bằng phần mềm nào trước khi "sửa" file.

## Kiểm tra file xuất ra
```bash
unzip -l out.pptx | grep -E "media/|viewProps"           # video chỉ 1 bản, không còn viewProps
mkdir x && cd x && unzip -q ../out.pptx
for f in ppt/slides/*.xml ppt/slides/_rels/*.rels '[Content_Types].xml' ppt/_rels/presentation.xml.rels; do
  python3 -I -c "import sys,xml.dom.minidom as m; m.parse(sys.argv[1])" "$f" || echo "XML LỖI: $f"; done
grep -c "p:timing" ppt/slides/slide*.xml                 # slide có video = 1, slide đen = 0
grep -o "<a:t>[^<]*</a:t>" ppt/slides/slide2.xml         # chữ vẫn còn
```
Cần chạy trang qua http để test video / font (xem skill `verify-in-browser`). Máy này không có PowerPoint / LibreOffice →
ghi rõ trong báo cáo là chưa mở thử trên PowerPoint thật.
