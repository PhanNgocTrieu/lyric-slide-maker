/* Hàm tiện ích dùng chung cho mọi file */

/** Lấy phần tử theo id. */
const $ = (id) => document.getElementById(id);

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

/** Thoát ký tự đặc biệt để chèn chữ vào HTML an toàn. */
const escapeHtml = (text) => String(text).replace(/[&<>"]/g, (ch) => HTML_ESCAPES[ch]);

/** Hiện thông báo nhỏ ở cuối màn hình trong vài giây. */
let toastTimer = null;
function toast(message) {
    const box = $('toast');
    box.textContent = message;
    box.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove('on'), 2600);
}
