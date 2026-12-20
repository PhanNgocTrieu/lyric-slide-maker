/* Phiên bản ứng dụng — hiển thị cạnh tên app ở đầu trang.
   Quy ước (semver): sửa lỗi nhỏ → tăng số cuối (1.1.0 → 1.1.1); thêm tính năng → tăng số giữa (1.1.0 → 1.2.0);
   thay đổi lớn / phá vỡ bản nháp cũ → tăng số đầu. Nhớ cập nhật APP_BUILD_DATE (YYYY-MM-DD) cùng lúc. */
const APP_VERSION = '1.1.0';
const APP_BUILD_DATE = '2026-12-20';

(function showVersion() {
    const badge = document.getElementById('appVersion');
    if (badge) {
        badge.textContent = 'v' + APP_VERSION;
        badge.title = 'Version ' + APP_VERSION + ' · ' + APP_BUILD_DATE;
    }
    console.info('Lyric Slide Maker v' + APP_VERSION + ' (' + APP_BUILD_DATE + ')');
})();
