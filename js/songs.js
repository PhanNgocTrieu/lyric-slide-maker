/* Tab bài hát ở giữa trang: mỗi tab là một bài, có 2 phần:
     "Nội dung slide"   tên bài, flow, lời (song ngữ hoặc 1 ngôn ngữ)
     "Thuộc tính slide" số dòng, chữ, màu, nền — RIÊNG cho từng bài
   Slide được tạo theo thứ tự tab (bài 1 → bài 2 → …). Giữ chuột vào tab rồi kéo để đổi thứ tự.

   Dữ liệu: state.songs = [{ title, titleEn, artist, lyrics, lyricsEn, flow, useFlow, bilingual, props }],
     useFlow: tắt thì bỏ qua flow (slide theo thứ tự trong ô lời) — chữ trong ô flow vẫn được giữ
     props = { fields: { id ô tuỳ chọn: giá trị }, image: { mode, byMode: { static, dynamic } } }
   state.activeSong = tab đang mở. Ô nhập / ô tuỳ chọn trên trang luôn hiển thị bài đang mở:
     storeActiveSong() chép ô nhập → state.songs[active]   (gọi mỗi lần đọc tuỳ chọn / lưu nháp)
     loadActiveSong()  chép state.songs[active] → ô nhập   (khi đổi tab) */

/** id ô nhập ↔ khoá chữ trong mỗi bài. */
const SONG_FIELDS = ['title', 'titleEn', 'artist', 'lyrics', 'lyricsEn', 'flow'];
/** id các ô tuỳ chọn (Thuộc tính slide) — lưu riêng cho từng bài. */
const PROP_FIELDS = [
    'colorLyrics', 'secColors', 'per', 'repeat', 'titleSlide', 'endBlank', 'showLabel', 'labLang',
    'titleSize', 'titleColorOn', 'titleColor', 'titleColorEn',
    'font', 'pos', 'sizeMode', 'fontPx', 'scale', 'wrap', 'bold', 'upper', 'sameSize',
    'bgc', 'bg2', 'fgc', 'fgEn', 'grad', 'dim', 'pptVideo', 'pptContinuous', 'pptFade',
];
/** Giữ chuột bao lâu (ms) thì bắt đầu kéo tab. */
const SONG_DRAG_DELAY = 180;
/** Di chuyển quá mức này (px) trước khi đủ thời gian giữ → coi là bấm / cuộn, không kéo. */
const SONG_DRAG_SLOP = 6;

/** Bài trống; props: thuộc tính để dùng (mặc định: chép của bài đang mở). */
const emptySong = (props) => ({
    ...Object.fromEntries(SONG_FIELDS.map((key) => [key, ''])),
    useFlow: false,
    bilingual: false,
    props: cloneProps(props || readPropsFromDom()),
});

const cloneProps = (props) => JSON.parse(JSON.stringify(props));

/* ---------- Thuộc tính slide của bài ↔ các ô tuỳ chọn ---------- */

function readPropsFromDom() {
    const fields = {};
    for (const id of PROP_FIELDS) {
        const field = $(id);
        fields[id] = field.type === 'checkbox' ? field.checked : field.value;
    }
    return {
        fields,
        image: { mode: state.imageMode, byMode: { ...state.imageByMode } },
    };
}

function applyPropsToDom(props) {
    for (const id of PROP_FIELDS) {
        if (!(id in props.fields)) continue;
        const field = $(id);
        if (field.type === 'checkbox') field.checked = props.fields[id];
        else field.value = props.fields[id];
    }
    state.imageMode = props.image.mode === 'dynamic' ? 'dynamic' : 'static';
    state.imageByMode = { static: '', dynamic: '', ...props.image.byMode };
    state.imageId = state.imageByMode[state.imageMode];
    updateImageModeUi();
    highlightColorTheme();
}

/** "Áp dụng cho tất cả bài": chép thuộc tính của bài đang mở sang mọi bài. */
function applyPropsToAllSongs() {
    storeActiveSong();
    const props = state.songs[state.activeSong].props;
    for (const song of state.songs) song.props = cloneProps(props);
    toast(t('propsAppliedAll', { n: state.songs.length }));
    render();
}

/* ---------- Song ngữ / 1 ngôn ngữ ---------- */

/** Ẩn / hiện ô "phía dưới" và đổi nhãn theo ô "Song ngữ" của bài đang mở. */
function syncBilingualUi() {
    const bilingual = $('bilingual').checked;
    document.querySelectorAll('.bi-only').forEach((element) => { element.hidden = !bilingual; });
    $('songContent').classList.toggle('mono', !bilingual);
    const setLabel = (element, key) => {
        element.dataset.i18n = key;
        element.textContent = t(key);
    };
    setLabel($('lblTitleText'), bilingual ? 'lblTitle' : 'lblTitleMono');
    setLabel($('lblLyricsText'), bilingual ? 'lblLyrics' : 'lblLyricsMono');
    growTitleFields(); // ô "Tên bài (phía dưới)" vừa hiện lại
}

/* ---------- Dùng flow / không ---------- */

/** Ẩn / hiện phần soạn flow theo ô "Dùng flow" của bài đang mở. */
function syncUseFlowUi() {
    const on = $('useFlow').checked;
    $('flowBody').hidden = !on;
    $('flowHelp').hidden = !on;
    $('songContent').querySelector('.flowblock').classList.toggle('off', !on);
    updateActiveTabFlowMark();
}

/** Bài có đang dùng flow không (bật "Dùng flow" và ô flow có chữ) — để hiện 🔀 trên tab. */
const songUsesFlow = (song) => song.useFlow && song.flow.trim() !== '';

/* ---------- Tab "Nội dung slide" / "Thuộc tính slide" ---------- */

function setSongPanel(panel) {
    state.songPanel = panel === 'props' ? 'props' : 'content';
    document.querySelectorAll('#songPanelTabs button').forEach((button) => {
        const active = button.dataset.panel === state.songPanel;
        button.classList.toggle('on', active);
        button.setAttribute('aria-selected', active);
    });
    $('songContent').hidden = state.songPanel !== 'content';
    $('songProps').hidden = state.songPanel !== 'props';
    growTitleFields(); // ô tên bài vừa hiện lại
}

/** Bài có nội dung (để hỏi trước khi xoá). */
const songHasContent = (song) => SONG_FIELDS.some((key) => song[key].trim());

/** Tên hiện trên tab: dòng đầu của tên bài, không có thì "Bài n". */
function songTabName(song, index) {
    const name = cleanTitle(song.title || '').split('\n')[0] || cleanTitle(song.titleEn || '').split('\n')[0];
    return name || t('songN', { n: index + 1 });
}

function storeActiveSong() {
    const song = state.songs[state.activeSong];
    if (!song) return;
    for (const key of SONG_FIELDS) song[key] = $(key).value;
    song.useFlow = $('useFlow').checked;
    song.bilingual = $('bilingual').checked;
    song.props = readPropsFromDom();
}

function loadActiveSong() {
    const song = state.songs[state.activeSong];
    for (const key of SONG_FIELDS) $(key).value = song[key];
    $('bilingual').checked = song.bilingual;
    $('useFlow').checked = song.useFlow;
    applyPropsToDom(song.props);
    syncBilingualUi();
    syncUseFlowUi();
    delete $('lyrics').dataset.example;
    growTitleFields();
}

function selectSong(index) {
    if (index === state.activeSong) return;
    storeActiveSong();
    state.activeSong = index;
    clearChordUndo();
    loadActiveSong();
    renderSongTabs();
    render();
}

function addSong() {
    storeActiveSong();
    state.songs.push(emptySong(state.songs[state.activeSong].props));
    state.activeSong = state.songs.length - 1;
    loadActiveSong();
    renderSongTabs();
    render();
    $('title').focus();
}

function removeSong(index) {
    if (state.songs.length <= 1) return;
    storeActiveSong();
    const song = state.songs[index];
    if (songHasContent(song) && !confirm(t('songRemoveConfirm', { x: songTabName(song, index) }))) return;
    state.songs.splice(index, 1);
    if (state.activeSong > index || state.activeSong >= state.songs.length) state.activeSong--;
    state.activeSong = Math.max(0, state.activeSong);
    loadActiveSong();
    renderSongTabs();
    render();
}

/** Đổi thứ tự bài theo thứ tự mới của các chỉ số cũ (VD [1, 0, 2]); tab đang mở đi theo bài của nó. */
function reorderSongs(order) {
    storeActiveSong();
    const active = state.songs[state.activeSong];
    state.songs = order.map((index) => state.songs[index]);
    state.activeSong = state.songs.indexOf(active);
    renderSongTabs();
    render();
}

function renderSongTabs() {
    const bar = $('songTabs');
    bar.innerHTML = '';
    state.songs.forEach((song, index) => {
        const tab = document.createElement('div');
        tab.className = 'songtab' + (index === state.activeSong ? ' on' : '');
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-selected', index === state.activeSong);
        tab.tabIndex = 0;
        tab.dataset.index = index;
        const flowMark = songUsesFlow(song) ? `<span class="songflow" title="${escapeHtml(t('lblFlow'))}">🔀</span>` : '';
        tab.innerHTML = `<span class="songnum">${index + 1}</span>`
            + `<span class="songname">${escapeHtml(songTabName(song, index))}</span>` + flowMark;
        if (state.songs.length > 1) {
            const close = document.createElement('button');
            close.type = 'button';
            close.className = 'songx';
            close.textContent = '×';
            close.title = t('songRemove');
            close.setAttribute('aria-label', t('songRemove'));
            close.onclick = (event) => {
                event.stopPropagation();
                removeSong(index);
            };
            tab.appendChild(close);
        }
        tab.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                selectSong(index);
            }
        });
        enableTabDrag(tab);
        bar.appendChild(tab);
    });

    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'songadd';
    add.innerHTML = `<span>+</span> ${escapeHtml(t('songAdd'))}`;
    add.title = t('songAddTip');
    add.onclick = addSong;
    bar.appendChild(add);
}

/** Tên trên tab đổi ngay khi gõ tên bài (không vẽ lại cả thanh tab để ô nhập không mất focus). */
function updateActiveTabName() {
    const tab = $('songTabs').querySelector(`.songtab[data-index="${state.activeSong}"] .songname`);
    if (!tab) return;
    tab.textContent = songTabName({ title: $('title').value, titleEn: $('titleEn').value }, state.activeSong);
}

/** Biểu tượng 🔀 trên tab đang mở: chỉ vẽ lại thanh tab khi flow chuyển giữa trống / có. */
function updateActiveTabFlowMark() {
    const hasFlow = songUsesFlow({ useFlow: $('useFlow').checked, flow: $('flow').value });
    const tab = $('songTabs').querySelector(`.songtab[data-index="${state.activeSong}"]`);
    if (tab && hasFlow !== !!tab.querySelector('.songflow')) {
        storeActiveSong();
        renderSongTabs();
    }
}

/** Bấm = mở tab; giữ chuột SONG_DRAG_DELAY ms rồi kéo = đổi thứ tự (đổi chỗ trực tiếp trong thanh tab). */
function enableTabDrag(tab) {
    tab.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || event.target.closest('.songx')) return;
        const bar = $('songTabs');
        const startX = event.clientX;
        const startY = event.clientY;
        let dragging = false;

        const timer = setTimeout(() => {
            dragging = true;
            tab.classList.add('dragging');
            bar.classList.add('sorting');
            try { tab.setPointerCapture(event.pointerId); } catch (err) { /* bỏ qua */ }
        }, SONG_DRAG_DELAY);

        const onMove = (moveEvent) => {
            if (!dragging) {
                if (Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) > SONG_DRAG_SLOP) cleanup();
                return;
            }
            moveEvent.preventDefault();
            const over = document.elementFromPoint(moveEvent.clientX, moveEvent.clientY)?.closest('.songtab');
            if (!over || over === tab || over.parentNode !== bar) return;
            const box = over.getBoundingClientRect();
            const after = moveEvent.clientX > box.left + box.width / 2;
            bar.insertBefore(tab, after ? over.nextSibling : over);
        };
        const onUp = () => {
            const wasDragging = dragging;
            cleanup();
            if (!wasDragging) {
                selectSong(+tab.dataset.index);
                return;
            }
            const order = [...bar.querySelectorAll('.songtab')].map((element) => +element.dataset.index);
            if (order.some((index, position) => index !== position)) reorderSongs(order);
            else renderSongTabs();
        };
        function cleanup() {
            clearTimeout(timer);
            tab.classList.remove('dragging');
            bar.classList.remove('sorting');
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', cleanup);
        }
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', cleanup);
    });
}

/** Danh sách bài để lưu nháp: nền chỉ nhớ ảnh có sẵn (xem backgroundPickerSaveData). */
function serializeSongs() {
    storeActiveSong();
    return state.songs.map((song) => ({
        ...Object.fromEntries(SONG_FIELDS.map((key) => [key, song[key]])),
        useFlow: song.useFlow,
        bilingual: song.bilingual,
        props: { fields: song.props.fields, bg: imageStateSaveData(song.props.image) },
    }));
}

/** Màu hợp lệ của ô chọn màu. */
const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;

/**
 * Bản nháp đọc từ localStorage có thể bị sửa (trang khác cùng origin, VD GitHub Pages dùng chung
 * username.github.io): chỉ giữ giá trị đúng kiểu của từng ô — ô tick: true/false; ô chọn: một trong các
 * lựa chọn; ô màu: #rrggbb; ô số / thanh kéo: số trong khoảng min–max. Sai thì bỏ (dùng giá trị mặc định).
 * (Màu được chèn vào thuộc tính style của slide — không kiểm tra thì có thể bị chèn HTML / CSS lạ.)
 */
function sanitizePropFields(fields) {
    const clean = {};
    for (const [id, value] of Object.entries(fields)) {
        const field = $(id);
        if (!field) continue;
        if (field.type === 'checkbox') {
            if (typeof value === 'boolean') clean[id] = value;
        } else if (field.tagName === 'SELECT') {
            if ([...field.options].some((option) => option.value === value)) clean[id] = value;
        } else if (field.type === 'color') {
            if (typeof value === 'string' && HEX_COLOR_RE.test(value)) clean[id] = value.toLowerCase();
        } else if (field.type === 'number' || field.type === 'range') {
            const number = Number(value);
            const min = field.min === '' ? -Infinity : Number(field.min);
            const max = field.max === '' ? Infinity : Number(field.max);
            if (value !== '' && Number.isFinite(number)) clean[id] = String(Math.min(max, Math.max(min, number)));
        } else if (id === 'secColors') {
            if (typeof value === 'string') clean[id] = JSON.stringify(parseSectionColors(value));
        } else if (id === 'sizeMode') {
            if (value === 'auto' || value === 'fixed') clean[id] = value;
        }
    }
    return clean;
}

/** Khôi phục danh sách bài từ bản nháp. defaultProps: thuộc tính mặc định (các ô tuỳ chọn khi chưa có nháp).
        Bản nháp cũ (1 bài; tuỳ chọn và nền nằm ở cấp ngoài) → 1 bài mang các tuỳ chọn đó. */
function restoreSongs(data, defaultProps) {
    const pickFields = (source) => Object.fromEntries(
        PROP_FIELDS.filter((id) => source && id in source).map((id) => [id, source[id]]),
    );
    const propsFrom = (fields, bg) => ({
        fields: { ...defaultProps.fields, ...sanitizePropFields(pickFields(fields)) },
        image: bg ? imageStateFromSaved(bg) : cloneProps(defaultProps.image),
    });

    const legacy = !!data && !Array.isArray(data.songs);
    const savedSongs = !data ? [{}] : legacy ? [data] : data.songs.length ? data.songs : [{}];
    state.songs = savedSongs.map((saved) => {
        const song = Object.fromEntries(SONG_FIELDS.map((key) => [key, String(saved[key] || '')]));
        // Bài lưu trước khi có ô "Song ngữ": có lời / tên phía dưới thì coi là song ngữ
        // Bài lưu trước khi có ô "Dùng flow": có flow thì coi là đang dùng
        song.useFlow = 'useFlow' in saved ? !!saved.useFlow : song.flow.trim() !== '';
        song.bilingual = 'bilingual' in saved ? !!saved.bilingual : !!(song.lyricsEn.trim() || song.titleEn.trim());
        song.props = saved.props
            ? propsFrom(saved.props.fields, saved.props.bg)
            : propsFrom(legacy ? data : null, legacy ? data : null);
        return song;
    });
    const active = data ? +data.activeSong : 0;
    state.activeSong = Number.isInteger(active) && active >= 0 && active < state.songs.length ? active : 0;
    state.songPanel = data && data.songPanel === 'props' ? 'props' : 'content';
}

function initSongs() {
    if (!state.songs.length) state.songs = [emptySong()];
    loadActiveSong();
    renderSongTabs();
    setSongPanel(state.songPanel);
    document.querySelectorAll('#songPanelTabs button').forEach((button) => {
        button.onclick = () => setSongPanel(button.dataset.panel);
    });
    $('propsApplyAll').onclick = applyPropsToAllSongs;
    $('bilingual').addEventListener('input', syncBilingualUi);
    $('useFlow').addEventListener('input', syncUseFlowUi);
    // Có chữ ở ô phía dưới (VD dán bằng script) → tự bật song ngữ
    $('lyricsEn').addEventListener('input', () => {
        if ($('lyricsEn').value.trim() && !$('bilingual').checked) {
            $('bilingual').checked = true;
            syncBilingualUi();
        }
    });
    for (const id of ['title', 'titleEn']) $(id).addEventListener('input', updateActiveTabName);
    $('flow').addEventListener('input', updateActiveTabFlowMark);
    document.addEventListener('langchange', renderSongTabs);
}
