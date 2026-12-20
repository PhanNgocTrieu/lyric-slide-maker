# Video nền chạy liền trong .pptx (mỗi bài 1 slide)

## Vấn đề
PowerPoint chạy lại video từ đầu mỗi lần chuyển slide → cảm giác giật. PowerPoint không hỗ trợ video chạy xuyên nhiều slide
(Play Across Slides chỉ cho âm thanh; Morph dừng video; video trong slide master không chạy khi trình chiếu).

## Giải pháp
Mục riêng **"Animated slide"** (Thuộc tính slide, thẻ riêng dưới cùng) gồm ô **"Video chạy liền (mỗi bài 1 slide)"** (mặc định tắt) và thanh **"Thời gian chuyển lời"** 0,1–2 giây (mặc định 0,4 giây, chỉ hiện khi bật), lưu theo từng bài:
các slide liên tiếp dùng cùng 1 video được gộp thành 1 slide; lời của mỗi slide cũ là 1 nhóm hình có hiệu ứng mờ dần.
Mỗi lần bấm Next: nhóm cũ mờ rồi ẩn, nhóm mới mờ dần hiện ra; video chạy liên tục.

## Thay đổi
- `js/export-pptx.js`: `buildPresentation` gộp slide + ghi `animations`; `lyricSteps()`; `videoTimingXml(durationMs, steps)`; `finalizePptx(data, videos, animations)`.
- `index.html`, `css/style.css`, `js/app.js`, `js/songs.js`, `js/i18n.js`: thẻ `sec-anim` (ô `pptContinuous`, thanh `pptFade`; VI/EN, lưu bản nháp); `videoTimingXml` nhận `fadeMs` (100–5000ms).
- `js/version.js`: 1.2.0. README, skill `pptx-export` cập nhật.

## Kiểm tra
Xuất bài ví dụ + video: 1 slide video + 1 slide đen cuối; 36 hình, 65 hiệu ứng; cTn id không trùng; XML hợp lệ.
Tắt tuỳ chọn: file như cũ (11 slide, không có hiệu ứng thêm).

## Lưu ý / hạn chế
- Chưa mở thử trên PowerPoint thật → cần người dùng kiểm tra (không Repair, Next đổi lời đúng, video không chạy lại).
- Không còn từng slide lời riêng để sửa; mỗi bài là 1 section. Slide đen cuối (End) vẫn riêng.
- Chỉ áp dụng khi bật "Nhúng video vào PowerPoint" và nền là video MP4. Gộp các slide liên tiếp cùng video, kể cả khác bài.

- Đã thử: đặt thời gian 1 giây → hiệu ứng trong file `dur="1000"`.
