// Tạo ảnh tĩnh (poster) cho các video nền trong assets/mp4/.
//
// Mỗi video → assets/mp4/posters/<tên video>.jpg (khung hình ở giây thứ 1, 1280×720).
// Poster dùng cho: ảnh nhỏ trong danh sách chọn, thumbnail xem trước,
// và ảnh bìa / ảnh nền khi xuất PowerPoint.
//
// Không cần ffmpeg: dùng Chromium của Playwright để giải mã video. Trang được phục vụ
// qua một địa chỉ http giả (page.route) để canvas không bị "tainted" như khi mở bằng file://.
//
// Chạy: node tools/build-video-posters.mjs           (chỉ tạo poster còn thiếu)
//       node tools/build-video-posters.mjs --force   (tạo lại tất cả)
// Sau đó chạy python3 tools/build-backgrounds.py để nhúng poster vào js/preset-backgrounds.js.
import { chromium } from 'playwright';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const videoDir = path.join(root, 'assets', 'mp4');
const posterDir = path.join(videoDir, 'posters');
const VIDEO_EXTENSIONS = ['.mp4', '.webm'];
const POSTER_WIDTH = 1280;
const POSTER_HEIGHT = 720;
const FRAME_TIME_SECONDS = 1;
const ORIGIN = 'http://posters.local';

const force = process.argv.includes('--force');

if (!existsSync(videoDir)) {
    console.log('Không có thư mục assets/mp4 — bỏ qua.');
    process.exit(0);
}
mkdirSync(posterDir, { recursive: true });

const posterPath = (video) => path.join(posterDir, path.parse(video).name + '.jpg');
const videos = readdirSync(videoDir)
    .filter((name) => VIDEO_EXTENSIONS.includes(path.extname(name).toLowerCase()))
    .sort();
const todo = videos.filter((video) => force || !existsSync(posterPath(video)));

if (!todo.length) {
    console.log(`Poster đã đủ (${videos.length} video).`);
    process.exit(0);
}

const browser = await chromium.launch();
const page = await browser.newPage();
// Trang trống + file video lấy thẳng từ ổ đĩa, cùng một origin http
await page.route(`${ORIGIN}/**`, (route) => {
    const name = decodeURIComponent(new URL(route.request().url()).pathname.slice(1));
    if (!name) return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>posters</title>' });
    const type = name.endsWith('.webm') ? 'video/webm' : 'video/mp4';
    return route.fulfill({ contentType: type, body: readFileSync(path.join(videoDir, name)) });
});
await page.goto(`${ORIGIN}/`);

let failed = 0;
for (const video of todo) {
    const result = await page.evaluate(
        ({ src, width, height, time }) => new Promise((resolve) => {
            const el = document.createElement('video');
            el.muted = true;
            el.preload = 'auto';
            el.onloadeddata = () => { el.currentTime = Math.min(time, (el.duration || time) / 2); };
            el.onseeked = () => {
                // Phủ kín khung 16:9 (giống background-size: cover)
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const scale = Math.max(width / el.videoWidth, height / el.videoHeight);
                const w = el.videoWidth * scale;
                const h = el.videoHeight * scale;
                canvas.getContext('2d').drawImage(el, (width - w) / 2, (height - h) / 2, w, h);
                resolve({ jpeg: canvas.toDataURL('image/jpeg', 0.85), size: `${el.videoWidth}×${el.videoHeight}`, duration: el.duration });
            };
            el.onerror = () => resolve({ error: `không giải mã được (mã lỗi ${el.error && el.error.code})` });
            el.src = src;
        }),
        { src: `${ORIGIN}/${encodeURIComponent(video)}`, width: POSTER_WIDTH, height: POSTER_HEIGHT, time: FRAME_TIME_SECONDS },
    );

    if (result.error) {
        failed++;
        console.log(`  ✗ ${video}: ${result.error}`);
        continue;
    }
    writeFileSync(posterPath(video), Buffer.from(result.jpeg.split(',')[1], 'base64'));
    console.log(`  ${video}: ${result.size}, ${result.duration.toFixed(1)}s → posters/${path.parse(video).name}.jpg`);
}

await browser.close();
console.log(`→ ${todo.length - failed}/${todo.length} poster`);
process.exitCode = failed ? 1 : 0;
