/* Mục "Ảnh nền" bên trái: chế độ Tĩnh / Động, nền có sẵn, tải file lên, dán ảnh.

   - Tĩnh:  chỉ ảnh thường (assets/images → .jpg .png .webp)
   - Động:  GIF (assets/gifs → .gif) và video (assets/mp4 → .mp4 .webm)
   Mỗi chế độ nhớ ảnh đã chọn riêng (state.imageByMode), đổi qua lại không mất lựa chọn.
   Ảnh đang dùng: state.imageId ('' = không có ảnh). */

/** File được nhận ở ô chọn file của từng chế độ. */
const ACCEPTED_FILES = {
    static: '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp',
    dynamic: '.gif,image/gif,.mp4,.webm,video/mp4,video/webm',
};

/** Nhãn nhỏ ở góc ảnh trong danh sách chọn. */
const KIND_BADGES = { gif: 'GIF', video: 'VIDEO' };

/** Ảnh có sẵn — sinh từ assets/ bởi tools/build-backgrounds.py (js/preset-backgrounds.js). */
const PRESETS = typeof PRESET_BACKGROUNDS !== 'undefined' ? PRESET_BACKGROUNDS : [];
const presetImageId = (preset) => 'p:' + preset.id;

const isDynamicMode = () => state.imageMode === 'dynamic';
const isGifFile = (blob) => blob.type === 'image/gif' || /\.gif$/i.test(blob.name || '');
const isVideoFile = (blob) => /^video\//.test(blob.type) || /\.(mp4|webm)$/i.test(blob.name || '');

function initBackgroundPicker() {
    for (const preset of PRESETS) {
        registerImage(presetImageId(preset), preset.src, preset.kind, preset.poster || null);
        $('presets').appendChild(createPresetButton(preset));
    }
    document.querySelectorAll('#bgMode button').forEach((button) => {
        button.onclick = () => setImageMode(button.dataset.mode);
    });
    $('bgFile').onchange = (event) => {
        const file = event.target.files[0];
        if (file) useUploadedImage(file);
    };
    $('clearImg').onclick = () => selectImage('');
    $('pasteImg').onclick = pasteFromClipboardButton;
    document.addEventListener('paste', onPaste);
}

function createPresetButton(preset) {
    const id = presetImageId(preset);
    const button = document.createElement('button');
    button.className = 'preset';
    button.dataset.img = id;
    button.dataset.mode = isAnimatedKind(preset.kind) ? 'dynamic' : 'static';
    if (KIND_BADGES[preset.kind]) button.dataset.badge = KIND_BADGES[preset.kind];
    button.title = preset.name;
    if (preset.thumb) button.style.backgroundImage = `url("${preset.thumb}")`;
    // Bấm lại ảnh đang chọn = bỏ ảnh
    button.onclick = () => selectImage(state.imageId === id ? '' : id);
    return button;
}

/** Dùng ảnh có id này làm nền ('' = bỏ ảnh). */
function selectImage(id) {
    state.imageId = id;
    state.imageByMode[state.imageMode] = id;
    $('bgFile').value = '';
    highlightSelectedPreset();
    render();
}

function setImageMode(mode) {
    if (mode === state.imageMode) return;
    state.imageMode = mode;
    state.imageId = state.imageByMode[mode];
    $('bgFile').value = '';
    updateImageModeUi();
    render();
}

/** Cập nhật mục ảnh nền theo chế độ: nút đang bật, ảnh có sẵn được hiện, chữ, loại file nhận. */
function updateImageModeUi() {
    const dynamic = isDynamicMode();

    document.querySelectorAll('#bgMode button').forEach((button) => {
        const active = button.dataset.mode === state.imageMode;
        button.classList.toggle('on', active);
        button.setAttribute('aria-pressed', active);
    });

    let visibleCount = 0;
    document.querySelectorAll('#presets .preset').forEach((button) => {
        const visible = button.dataset.mode === state.imageMode;
        button.hidden = !visible;
        if (visible) visibleCount++;
    });
    $('presetsWrap').hidden = visibleCount === 0;

    $('presetsLbl').textContent = t(dynamic ? 'presetsDynamic' : 'presetsStatic');
    $('upLbl').textContent = t(dynamic ? 'upDynamic' : 'upStatic');
    $('upHint').innerHTML = t(dynamic ? 'hintUpDynamic' : 'hintUpStatic');
    $('bgFile').accept = ACCEPTED_FILES[state.imageMode];
    $('pasteImg').hidden = dynamic; // clipboard hầu như không giữ được GIF động hay video
    $('pptVideoWrap').hidden = !dynamic; // tuỳ chọn nhúng video vào .pptx

    highlightSelectedPreset();
}

function highlightSelectedPreset() {
    document.querySelectorAll('#presets .preset').forEach((button) => {
        button.classList.toggle('on', button.dataset.img === state.imageId);
    });
}

/* ---------- Ảnh tải lên / dán ---------- */

async function useUploadedImage(blob, successMessage) {
    // Mỗi chế độ chỉ nhận đúng loại file của nó
    const isVideo = isVideoFile(blob);
    const isAnimated = isGifFile(blob) || isVideo;
    if (isAnimated !== isDynamicMode()) {
        $('bgFile').value = '';
        toast(t(isDynamicMode() ? 'needGif' : 'needStatic'));
        return;
    }
    try {
        const id = isVideo ? await addUploadedVideo(blob) : await addUploadedImage(blob);
        state.imageId = id;
        state.imageByMode[state.imageMode] = id;
        highlightSelectedPreset();
        render();
        if (successMessage) toast(successMessage);
    } catch (err) {
        toast(t('badImg'));
    }
}

/** Ctrl+V ở bất kỳ đâu trên trang: nếu clipboard có ảnh thì dùng làm nền. */
function onPaste(event) {
    const items = (event.clipboardData && event.clipboardData.items) || [];
    const imageItem = [...items].find((item) => item.kind === 'file' && item.type.startsWith('image/'));
    if (!imageItem) return; // dán chữ bình thường vào ô nhập
    event.preventDefault();
    $('bgFile').value = '';
    useUploadedImage(imageItem.getAsFile(), t('pasted'));
}

/** Nút "Dán ảnh": đọc clipboard bằng API (trình duyệt có thể hỏi quyền hoặc chặn). */
async function pasteFromClipboardButton() {
    const blob = await readClipboardImage();
    if (!blob) return;
    $('bgFile').value = '';
    useUploadedImage(blob, t('pasted'));
}

async function readClipboardImage() {
    try {
        if (!navigator.clipboard || !navigator.clipboard.read) throw new Error('unsupported');
        for (const item of await navigator.clipboard.read()) {
            const type = item.types.find((itemType) => itemType.startsWith('image/'));
            if (type) return await item.getType(type);
        }
        toast(t('clipNoImg'));
    } catch (err) {
        toast(t('clipDenied'));
    }
    return null;
}

/* ---------- Lưu / khôi phục ----------
   Chỉ nhớ ảnh có sẵn — ảnh tải lên / dán quá lớn để lưu vào localStorage. */

/** Trạng thái nền { mode, byMode: { static, dynamic } } → dữ liệu lưu nháp (chỉ tên ảnh có sẵn). */
function imageStateSaveData(image) {
    const presetName = (id) => (id && id.startsWith('p:') ? id.slice(2) : '');
    return {
        bgMode: image.mode,
        bgStatic: presetName(image.byMode.static),
        bgDynamic: presetName(image.byMode.dynamic),
    };
}

/** Dữ liệu lưu nháp → trạng thái nền { mode, byMode }. */
function imageStateFromSaved(saved) {
    // Nền có sẵn còn tồn tại và đúng chế độ (động hay tĩnh) thì mới dùng lại
    const presetIfValid = (name, wantAnimated) => {
        const id = 'p:' + name;
        const image = name && IMAGES.get(id);
        return image && isAnimatedKind(image.kind) === wantAnimated ? id : '';
    };

    let { bgMode, bgStatic, bgDynamic } = saved;
    if (saved.bgPreset) {
        // Bản lưu cũ (trước khi có 2 chế độ) chỉ có 1 ảnh
        if (presetIfValid(saved.bgPreset, true)) {
            bgDynamic = saved.bgPreset;
            bgMode = 'dynamic';
        } else {
            bgStatic = saved.bgPreset;
        }
    }
    return {
        mode: bgMode === 'dynamic' ? 'dynamic' : 'static',
        byMode: {
            static: presetIfValid(bgStatic, false),
            dynamic: presetIfValid(bgDynamic, true),
        },
    };
}
