# Thuộc tính slide riêng từng bài, tab Nội dung / Thuộc tính, công tắc Song ngữ, cột xem trước cuộn riêng — 2026-12-04

## Mục tiêu
1. Cột xem trước bên phải cuộn riêng, không cuộn theo trang; có khoảng cách với mép phải cửa sổ.
2. Mỗi tab bài hát có 2 tab con: **Nội dung slide** (soạn lời) và **Thuộc tính slide** (số dòng, chữ, màu, nền). Thuộc tính **riêng cho từng bài** (ví dụ bài 1 nền xanh, bài 2 nền ảnh).
3. Thứ tự trong Nội dung slide: Tên bài → Flow → Lời. Thêm công tắc **Song ngữ**: khi tắt thì ẩn tên bài và lời phía dưới, nhãn đổi thành "Tên bài" / "Lời bài hát"; khi bật thì hiện cả hai cột.

## Nguyên nhân lỗi cuộn
`.app` không khai báo `grid-template-rows`. Hàng ngầm định là `auto`, giãn theo cột dài nhất, nên cả trang dài ra và cột xem trước cuộn theo trang.
Cách sửa: dùng `grid-template-rows: minmax(0, 1fr)` và đặt `min-height: 0` cho các cột con.

## Thay đổi theo file
- **css/style.css**
  - Sửa lưới `.app` như trên.
  - `.preview` thành khung bo góc, cách mép phải và mép dưới 12px.
  - Thêm style cho tab con `.subtabs`, `.propsbar`, công tắc `.switch` và bố cục 1 ngôn ngữ `#songContent.mono`.
- **index.html**
  - `#songCard` có thanh tab `#songPanelTabs`.
  - `#songContent` chứa tên bài, flow, công tắc `#bilingual` và các ô lời. Các phần chỉ dùng khi song ngữ mang class `.bi-only`.
  - `#songProps` chứa nút "Áp dụng cho tất cả bài" và 3 thẻ Chia slide / Chữ / Nền (chuyển vào từ cuối trang).
  - "Slide đen cuối" đổi thành "Slide đen cuối bài".
- **js/songs.js**
  - Mỗi bài có thêm `bilingual` và `props = { fields, image }`.
  - Hàm mới: `PROP_FIELDS`, `readPropsFromDom`, `applyPropsToDom`, `applyPropsToAllSongs`, `syncBilingualUi`, `setSongPanel`, `serializeSongs`.
  - `restoreSongs` chuyển bản nháp cũ sang dạng mới: tuỳ chọn ở cấp ngoài trở thành thuộc tính của bài, và song ngữ được bật nếu có lời phía dưới.
  - Bài mới chép thuộc tính của bài đang mở.
  - Có chữ trong ô lời phía dưới thì tự bật song ngữ.
- **js/background-picker.js**
  - Tách `imageStateSaveData` / `imageStateFromSaved` để lưu nền theo từng bài.
  - Bỏ `backgroundPickerSaveData` / `restoreBackgroundPicker`.
- **js/app.js**
  - `songOptions(song)` dựng tuỳ chọn của từng bài.
  - `readOptions()` trả về `songs[i].opts`. Khi một bài tắt song ngữ, tên và lời phía dưới của bài đó bị bỏ qua.
  - `render()`:
    - chờ font và ảnh của mọi bài;
    - mỗi bài một nền;
    - đo cỡ chữ theo từng bài.
  - Cảnh báo cỡ chữ trong Thuộc tính tính theo bài đang mở; phần tóm tắt ở cột xem trước tính mọi bài.
  - Bản nháp chỉ còn `{ songs, activeSong, songPanel }`.
- **js/slides.js**
  - Hàm mới `applySlideVars`: gắn biến CSS (màu, font, đậm, hoa, bóng) lên từng slide và lên `#meas` khi đo.
  - Mỗi slide có `opts` của bài chứa nó.
  - Slide đen thêm sau từng bài có bật tuỳ chọn này.
- **js/export-pptx.js**
  - Chữ trên mỗi slide dùng `slide.opts`.
  - Nhúng được nhiều video nền: mỗi video khác nhau thành một file `media/bg-video-N.*`.
  - Tuỳ chọn "Nhúng video" xét theo từng bài.
- **js/background.js**: nền có thêm `imageId` (dùng để đọc file video khi xuất .pptx).
- **js/i18n.js**: thêm `panelContent`, `panelProps`, `propsIntro`, `propsApplyAll`, `propsAppliedAll`, `chkBilingual`, `tipBilingual`, `lblTitleMono`, `lblLyricsMono`; bỏ `optBi`; cập nhật trợ giúp.
- **README.md** và **.claude/skills/pptx-export/SKILL.md**: cập nhật mô tả.

## Kiểm tra
- `node --check js/*.js` không báo lỗi. `node tools/check.mjs` báo **0 lỗi**.
- Playwright (`scratchpad/props.mjs`):
  - Bản nháp cũ chuyển thành 1 bài, giữ font Oswald, màu nền và 1 dòng mỗi slide, song ngữ bật.
  - Song ngữ tắt: hai ô phía dưới bị ẩn, nhãn hiện "Tên bài" / "Lời bài hát". Song ngữ bật: hiện lại cả hai.
  - Bài 1 dùng Oswald, 4 dòng, nền tím. Bài 2 dùng Arial, 1 dòng, nền trắng. Slide và biến `--font` khớp với từng bài; mỗi bài có nền riêng.
  - Đổi tab: các ô tuỳ chọn hiện thuộc tính của bài vừa mở. Nút "Áp dụng cho tất cả" chép đúng.
  - Cuộn:
    - trang không cuộn (`scrollHeight − innerHeight = 0`);
    - cuộn cột giữa thì khung xem trước đứng yên;
    - khung xem trước cuộn riêng, cách mép phải và mép dưới 12px.
  - Tải lại trang vẫn giữ thuộc tính và trạng thái song ngữ của từng bài. Không có lỗi JS.
- Xuất .pptx 2 bài (`scratchpad/pptx2.mjs`): slide 1–2 dùng Oswald, chữ vàng; slide 3–4 dùng Arial, chữ xanh lá; chỉ bài 2 có slide đen ở cuối.

## Lưu ý / hạn chế
- Chưa kiểm tra thực tế file .pptx có 2 video nền khác nhau: khi mở bằng `file://` trình duyệt không đọc được file video. Phần code đã sẵn sàng, cần thử khi chạy qua máy chủ.
- "Cỡ chữ đồng đều" áp dụng trong phạm vi từng bài.
- Khi tắt song ngữ, lời phía dưới vẫn được giữ trong bài; bật lại là có.
