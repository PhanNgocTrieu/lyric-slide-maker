/* Hàm tiện ích dùng chung cho mọi file */

/** Lấy phần tử theo id. */
const $ = (id) => document.getElementById(id);

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

/** Thoát ký tự đặc biệt để chèn chữ vào HTML an toàn. */
const escapeHtml = (text) => String(text).replace(/[&<>"]/g, (ch) => HTML_ESCAPES[ch]);

/** Ký tự xuống dòng "lạ" khi dán từ Word / Pages / web: Shift+Enter (\v), ngắt trang (\f),
        Unicode line / paragraph separator → đổi thành xuống dòng thường. */
const ODD_LINE_BREAKS_RE = /[\v\f\u2028\u2029]/g;
/** Ký tự điều khiển và nửa cặp surrogate lẻ: không hợp lệ trong XML → PowerPoint báo
        "found a problem with content… Repair". Trình duyệt bỏ qua nên xem trước vẫn bình thường. */
const XML_INVALID_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

/** Làm sạch chữ người dùng nhập: xuống dòng lạ → \n, bỏ ký tự điều khiển (giữ tab, xuống dòng). */
const cleanControlChars = (text) => String(text).replace(ODD_LINE_BREAKS_RE, '\n').replace(XML_INVALID_RE, '');

/** Hiện thông báo nhỏ ở cuối màn hình trong vài giây. */
let toastTimer = null;
function toast(message) {
    const box = $('toast');
    box.textContent = message;
    box.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove('on'), 2600);
}
