/* Ảnh nền và cách vẽ nền slide.

   Kho ảnh: id → ảnh / GIF / video. Nền có sẵn có id 'p:<tên file>', file tải lên / dán có id 'u<số>'.
   Ảnh và GIF được giữ dạng data URI để canvas và file .pptx đọc được cả khi mở trang
   bằng file:// (trình duyệt chặn canvas đọc ảnh nạp từ đường dẫn file://).
   Video quá lớn để làm vậy → giữ đường dẫn / blob URL, kèm 1 ảnh poster (khung hình tĩnh) dạng data URI.

   Nền của slide được vẽ 1 lần ra ảnh JPEG 1920×1080 rồi dùng chung cho
   xem trước, trình chiếu và .pptx:
     - ảnh tĩnh: JPEG = màu nền + ảnh + lớp làm tối
     - GIF:      JPEG chỉ có màu nền; GIF là lớp CSS riêng phía trên (để còn chuyển động)
     - video:    JPEG = màu nền + poster + lớp làm tối (thumbnail và .pptx dùng ảnh này);
                 khi trình chiếu, video thật chạy phía trên (xem presenter.js) */

/* ---------- Kho ảnh ---------- */

/**
 * id → { kind, src, poster?, element?, loading? }
 *   kind     'image' | 'gif' | 'video'
 *   src      data URI (ảnh, GIF) hoặc đường dẫn / blob URL (video)
 *   poster   data URI khung hình tĩnh của video (có thể null)
 *   element  <img> đã nạp, dùng để vẽ lên canvas (ảnh / GIF / poster của video)
 */
const IMAGES = new Map();
let uploadCount = 0;

const isGifDataUri = (src) => /^data:image\/gif/i.test(src);
/** Nền chuyển động (GIF hoặc video) → thuộc chế độ "Động". */
const isAnimatedKind = (kind) => kind === 'gif' || kind === 'video';

function registerImage(id, src, kind = isGifDataUri(src) ? 'gif' : 'image', poster = null) {
    if (!IMAGES.has(id)) IMAGES.set(id, { kind, src, poster });
    return IMAGES.get(id);
}

/** Nạp ảnh để vẽ (chỉ nạp 1 lần). Video: nạp poster; không có poster thì element = null.
        Trả về Promise<HTMLImageElement | null>. */
function loadImage(id) {
    const entry = IMAGES.get(id);
    if (!entry) return Promise.reject(new Error('no image'));
    if (entry.kind === 'video' && !entry.poster) {
        entry.element = null;
        return Promise.resolve(null);
    }
    if (!entry.loading) {
        entry.loading = new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                entry.element = img;
                resolve(img);
            };
            img.onerror = reject;
            img.src = entry.kind === 'video' ? entry.poster : entry.src;
        });
        entry.loading.catch(() => {}); // lỗi do người gọi xử lý; tránh cảnh báo "unhandled rejection"
    }
    return entry.loading;
}

const readAsDataUrl = (blob) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
});

/** Thêm ảnh / GIF người dùng tải lên / dán vào kho. Trả về id; ảnh hỏng thì báo lỗi. */
async function addUploadedImage(blob) {
    const id = 'u' + ++uploadCount;
    registerImage(id, await readAsDataUrl(blob));
    try {
        await loadImage(id);
    } catch (err) {
        IMAGES.delete(id);
        throw err;
    }
    return id;
}

/** Thêm video người dùng tải lên. Video giữ dạng blob URL (không đọc hết vào bộ nhớ);
        poster lấy từ khung hình ở giây thứ 1. Video hỏng / không giải mã được thì báo lỗi. */
async function addUploadedVideo(file) {
    const src = URL.createObjectURL(file);
    let poster;
    try {
        poster = await captureVideoFrame(src);
    } catch (err) {
        URL.revokeObjectURL(src);
        throw err;
    }
    const id = 'u' + ++uploadCount;
    registerImage(id, src, 'video', poster);
    await loadImage(id).catch(() => {});
    return id;
}

/** Chụp 1 khung hình của video thành data URI JPEG 1280×720.
        Video đọc được nhưng không chụp được (canvas bị chặn) → poster null, vẫn dùng được. */
function captureVideoFrame(src, timeSeconds = 1) {
    return new Promise((resolve, reject) => {
        const video = document.createElement('video');
        video.muted = true;
        video.preload = 'auto';
        video.onloadeddata = () => { video.currentTime = Math.min(timeSeconds, (video.duration || timeSeconds) / 2); };
        video.onseeked = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 1280;
            canvas.height = 720;
            const scale = Math.max(1280 / video.videoWidth, 720 / video.videoHeight);
            const w = video.videoWidth * scale;
            const h = video.videoHeight * scale;
            try {
                canvas.getContext('2d').drawImage(video, (1280 - w) / 2, (720 - h) / 2, w, h);
                resolve(canvas.toDataURL('image/jpeg', 0.85));
            } catch (err) {
                resolve(null);
            }
        };
        video.onerror = () => reject(new Error('video decode failed'));
        video.src = src;
    });
}

/* ---------- Vẽ nền ---------- */

const BG_WIDTH = 1920;
const BG_HEIGHT = 1080;

/** key → background đã vẽ (cùng tuỳ chọn thì dùng lại, không vẽ lại). */
const backgroundCache = new Map();
let backgroundCount = 0;
let backgroundCssKey = '';

/** Độ sáng 0..1 của màu '#rrggbb'. */
function luminance(hex) {
    const n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

/** Vẽ ảnh phủ kín khung (giống CSS background-size: cover), căn giữa. */
function drawImageCover(ctx, img) {
    const scale = Math.max(BG_WIDTH / img.naturalWidth, BG_HEIGHT / img.naturalHeight);
    const width = img.naturalWidth * scale;
    const height = img.naturalHeight * scale;
    ctx.drawImage(img, (BG_WIDTH - width) / 2, (BG_HEIGHT - height) / 2, width, height);
}

/**
 * spec: { bgColor, bgColor2, gradient, dim, imageId }
 * Trả về background:
 *   className         class CSS gắn vào .slide (xem syncBackgroundCss)
 *   jpeg              data URI của nền đã vẽ
 *   gif               data URI của GIF (null nếu không phải GIF)
 *   video             đường dẫn video (null nếu không phải video)
 *   gifWidth/Height   kích thước GIF (để đặt ảnh trong .pptx)
 *   dim               % làm tối (0 nếu không có ảnh)
 *   isLight           nền sáng → tên đoạn dùng tông màu đậm
 */
function getBackground(spec) {
    const image = spec.imageId && IMAGES.get(spec.imageId);
    const isVideo = !!(image && image.kind === 'video');
    const hasImage = !!(image && image.element);        // có ảnh để vẽ (ảnh, GIF, poster video)
    const hasMedia = hasImage || isVideo;               // có ảnh hoặc video nằm trên màu nền

    const key = [
        spec.bgColor,
        spec.gradient ? spec.bgColor2 : '',
        hasMedia ? spec.imageId : '',
        hasMedia ? spec.dim : '',
    ].join('|');
    const cached = backgroundCache.get(key);
    if (cached) return cached;

    const canvas = document.createElement('canvas');
    canvas.width = BG_WIDTH;
    canvas.height = BG_HEIGHT;
    const ctx = canvas.getContext('2d');

    // 1. Màu nền (một màu hoặc chuyển màu chéo)
    if (spec.gradient) {
        const gradient = ctx.createLinearGradient(0, 0, BG_WIDTH, BG_HEIGHT);
        gradient.addColorStop(0, spec.bgColor);
        gradient.addColorStop(1, spec.bgColor2);
        ctx.fillStyle = gradient;
    } else {
        ctx.fillStyle = spec.bgColor;
    }
    ctx.fillRect(0, 0, BG_WIDTH, BG_HEIGHT);

    // 2. Ảnh tĩnh / poster video + lớp làm tối (GIF không vẽ ở đây — xem backgroundCssRule)
    if (hasImage && image.kind !== 'gif') {
        drawImageCover(ctx, image.element);
        ctx.fillStyle = `rgba(0,0,0,${spec.dim / 100})`;
        ctx.fillRect(0, 0, BG_WIDTH, BG_HEIGHT);
    }

    const colorLuminance = spec.gradient
        ? (luminance(spec.bgColor) + luminance(spec.bgColor2)) / 2
        : luminance(spec.bgColor);

    const background = {
        key,
        className: 'bg' + ++backgroundCount,
        jpeg: canvas.toDataURL('image/jpeg', 0.88),
        gif: hasImage && image.kind === 'gif' ? image.src : null,
        gifWidth: hasImage ? image.element.naturalWidth : 0,
        gifHeight: hasImage ? image.element.naturalHeight : 0,
        video: isVideo ? image.src : null,
        imageId: hasMedia ? spec.imageId : '', // (để đọc file video khi xuất .pptx)
        dim: hasMedia ? spec.dim : 0,
        // Có ảnh / video và làm tối từ 25% trở lên thì coi là nền tối
        isLight: hasMedia && spec.dim >= 25 ? false : colorLuminance > 0.55,
    };
    backgroundCache.set(key, background);
    return background;
}

/** Luật CSS cho 1 nền. GIF: lớp làm tối (trên) → GIF → JPEG màu nền (dưới cùng). */
function backgroundCssRule(background) {
    const layers = [];
    if (background.gif) {
        if (background.dim) {
            const shade = `rgba(0,0,0,${background.dim / 100})`;
            layers.push(`linear-gradient(${shade},${shade})`);
        }
        layers.push(`url("${background.gif}") center/cover no-repeat`);
    }
    layers.push(`url("${background.jpeg}") center/cover no-repeat #000`);
    return `.slide.${background.className}{background:${layers.join(',')}}`;
}

/** Mỗi nền là 1 class CSS trong <style id="bgRules">, để data URI (rất dài) chỉ nằm 1 chỗ
        dù nhiều slide dùng chung. Nền không còn dùng thì bỏ khỏi cache. */
function syncBackgroundCss(usedBackgrounds) {
    const used = new Set(usedBackgrounds);
    for (const [key, background] of backgroundCache) {
        if (!used.has(background)) backgroundCache.delete(key);
    }
    const cssKey = [...used].map((b) => b.className).sort().join();
    if (cssKey === backgroundCssKey) return;
    backgroundCssKey = cssKey;
    $('bgRules').textContent = [...used].map(backgroundCssRule).join('\n');
}
