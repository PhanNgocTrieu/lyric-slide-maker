/* Màn hình trình chiếu toàn màn hình.

   Nền video: 1 thẻ <video id="stageVideo"> nằm cố định dưới slide và chạy liên tục —
   chuyển slide không làm video chạy lại từ đầu. Slide phía trên trong suốt, chỉ giữ lớp làm tối.

   Điều khiển: ← → / Space / Enter / PageUp / PageDown, Home / End,
   B hoặc . = màn đen, Esc = thoát; bấm nửa trái / phải màn hình; vuốt trên điện thoại. */

const presenter = {
    index: 0,
    hudTimer: null,
    touchStartX: null,
};

const overlay = () => $('ov');
const isPresenting = () => !overlay().hidden;

function openPresenter(index = 0) {
    if (!state.slides.length) {
        toast(t('noSlides'));
        return;
    }
    presenter.index = index;
    overlay().hidden = false;
    overlay().classList.remove('black');
    showCurrentSlide();
    showHud();
    requestFullscreen(overlay());
}

function closePresenter() {
    overlay().hidden = true;
    $('stageVideo').pause();
    exitFullscreen();
}

function showCurrentSlide() {
    const slide = state.slides[presenter.index];
    const element = createSlideElement(slide, readOptions());

    const background = slide.background;
    const videoSrc = background && background.video;
    if (videoSrc) {
        // Slide trong suốt để thấy video bên dưới; chỉ giữ lớp làm tối
        element.style.background = `rgba(0,0,0,${background.dim / 100})`;
    }
    showStageVideo(videoSrc);

    const stage = $('stage');
    const previous = stage.querySelector('.slide');
    if (previous) previous.remove();
    stage.appendChild(element);
    $('pCtr').textContent = `${presenter.index + 1} / ${state.slides.length}`;
}

/** Bật / tắt video nền. Cùng video thì chạy tiếp, không nạp lại. */
function showStageVideo(src) {
    const video = $('stageVideo');
    if (!src) {
        video.hidden = true;
        video.pause();
        return;
    }
    video.hidden = false;
    video.muted = true; // trình duyệt chỉ cho tự chạy video không tiếng
    if (video.dataset.src !== src) {
        video.dataset.src = src;
        video.src = src;
    }
    const playing = video.play();
    if (playing && playing.catch) playing.catch(() => {});
}

function goToSlide(index) {
    presenter.index = Math.max(0, Math.min(state.slides.length - 1, index));
    showCurrentSlide();
}

/** Sang slide trước / sau (delta = -1 / +1); tắt màn đen nếu đang bật. */
function stepSlide(delta) {
    overlay().classList.remove('black');
    const next = Math.max(0, Math.min(state.slides.length - 1, presenter.index + delta));
    if (next !== presenter.index) goToSlide(next);
}

const toggleBlackScreen = () => overlay().classList.toggle('black');

/** Hiện thanh điều khiển, tự ẩn sau 2.2 giây không động chuột. */
function showHud() {
    overlay().classList.add('hud-on');
    clearTimeout(presenter.hudTimer);
    presenter.hudTimer = setTimeout(() => overlay().classList.remove('hud-on'), 2200);
}

/* ---------- Toàn màn hình (trình duyệt có thể từ chối — không sao) ---------- */

function requestFullscreen(element) {
    try {
        const result = element.requestFullscreen && element.requestFullscreen();
        if (result && result.catch) result.catch(() => {});
    } catch (err) { /* bỏ qua */ }
}

function exitFullscreen() {
    try {
        if (!document.fullscreenElement) return;
        const result = document.exitFullscreen();
        if (result && result.catch) result.catch(() => {});
    } catch (err) { /* bỏ qua */ }
}

/* ---------- Sự kiện ---------- */

const NEXT_KEYS = ['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'];
const PREV_KEYS = ['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'];

function onPresenterKey(event) {
    if (!isPresenting()) return;
    const { key } = event;
    if (NEXT_KEYS.includes(key)) {
        event.preventDefault();
        stepSlide(1);
    } else if (PREV_KEYS.includes(key)) {
        event.preventDefault();
        stepSlide(-1);
    } else if (key === 'Home') {
        goToSlide(0);
    } else if (key === 'End') {
        goToSlide(state.slides.length - 1);
    } else if (key === 'b' || key === 'B' || key === '.') {
        toggleBlackScreen();
    } else if (key === 'Escape') {
        closePresenter();
    }
}

function initPresenter() {
    const ov = overlay();
    // Nút trên thanh điều khiển: chặn click lan ra overlay (overlay click = sang slide)
    const button = (id, action) => {
        $(id).onclick = (event) => {
            event.stopPropagation();
            action();
        };
    };
    button('pPrev', () => { stepSlide(-1); showHud(); });
    button('pNext', () => { stepSlide(1); showHud(); });
    button('pBlack', toggleBlackScreen);
    button('pClose', closePresenter);

    ov.addEventListener('mousemove', showHud);
    // Bấm 1/3 bên trái = lùi, phần còn lại = tới
    ov.addEventListener('click', (event) => {
        if (event.target.closest('.hud')) return;
        stepSlide(event.clientX < window.innerWidth / 3 ? -1 : 1);
    });

    // Vuốt ngang trên điện thoại
    ov.addEventListener('touchstart', (event) => {
        presenter.touchStartX = event.touches[0].clientX;
    }, { passive: true });
    ov.addEventListener('touchend', (event) => {
        if (presenter.touchStartX == null) return;
        const dx = event.changedTouches[0].clientX - presenter.touchStartX;
        presenter.touchStartX = null;
        if (Math.abs(dx) > 40) {
            event.preventDefault();
            stepSlide(dx < 0 ? 1 : -1);
        }
    });

    document.addEventListener('keydown', onPresenterKey);
}
