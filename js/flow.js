/* Tab "Flow": ghi thứ tự hát các đoạn (VD "Câu 1 -> ĐK -> Câu 2 -> ĐK -> ĐK"),
   slide được tạo theo đúng thứ tự đó thay vì thứ tự trong ô lời.

   Tách bước + ghép với đoạn lời: parseFlow / resolveFlow (parser.js).
   Tạo slide theo flow: buildSlides (slides.js) — gọi showFlowSteps() mỗi lần vẽ lại
   để cập nhật danh sách bước và các nút chèn nhanh ở tab này. */

/** Số chữ tối đa của câu xem trước bên cạnh mỗi bước. */
const FLOW_PREVIEW_CHARS = 70;
/** Chuỗi nối giữa các bước khi chèn bằng nút. */
const FLOW_JOINER = ' -> ';

/** localStorage: bảng tên đoạn đang mở ('1') hay thu gọn ('0'). */
const FLOW_REF_OPEN_KEY = 'lyricSlides.flowRefOpen';
/** Bảng tên đoạn hiện tối đa từng này dòng, còn lại cuộn trong bảng. */
const FLOW_REF_VISIBLE_ROWS = 6;
/** Thứ tự các loại đoạn trong bảng tên đoạn. */
const FLOW_REF_KINDS = ['verse', 'chorus', 'pre', 'bridge', 'intro', 'interlude', 'outro', 'tag', 'hook'];
/** Từ khoá viết tắt hiện bằng chữ hoa trong bảng (đk → ĐK). */
const FLOW_REF_UPPER = ['đk', 'dk', 'pk'];
/** Cột "Ví dụ" của bảng; loại không có ở đây dùng tên tiếng Việt + tiếng Anh (SECTION_NAMES). */
const FLOW_REF_EXAMPLES = {
    verse: ['Câu 1', 'Lời 2', 'Verse 1'],
    chorus: ['ĐK', 'Điệp khúc', 'Chorus'],
};

/** Từ khoá → cách viết dễ đọc: "đk" → "ĐK", "điệp khúc" → "Điệp khúc". */
function flowKeywordDisplay(keyword) {
    if (FLOW_REF_UPPER.includes(keyword)) return keyword.toUpperCase();
    return keyword.charAt(0).toUpperCase() + keyword.slice(1);
}

/** Bảng tên đoạn: sinh từ SECTION_KEYWORDS (parser.js) nên luôn khớp với cách nhận tên đoạn. */
function renderFlowReference() {
    const keywordsByKind = {};
    for (const [keyword, kind] of Object.entries(SECTION_KEYWORDS)) {
        (keywordsByKind[kind] ||= []).push(flowKeywordDisplay(keyword));
    }
    const code = (text) => `<code>${escapeHtml(text)}</code>`;
    const rows = FLOW_REF_KINDS.filter((kind) => keywordsByKind[kind]).map((kind) => {
        const color = sectionColor(kind, false);
        const names = keywordsByKind[kind];
        const examples = FLOW_REF_EXAMPLES[kind] || [SECTION_NAMES.vi[kind], SECTION_NAMES.en[kind]];
        return `<tr><td><span class="tag" style="--sc:${color}">${escapeHtml(sectionLabel(kind, '', 'both').toUpperCase())}</span></td>`
            + `<td>${names.map(code).join(' ')}</td>`
            + `<td>${[...new Set(examples)].map(code).join(' ')}</td></tr>`;
    });
    // Dòng lệnh và cách lặp
    rows.push(`<tr><td><span class="tag">${escapeHtml(t('tagTitle'))}</span></td>`
        + `<td>${Object.keys(COMMANDS).filter((k) => COMMANDS[k] === 'title').map(code).join(' ')}</td>`
        + `<td>${code('title')} ${code('title: A | B')}</td></tr>`);
    rows.push(`<tr><td><span class="tag">${escapeHtml(t('tagEmpty'))}</span></td>`
        + `<td>${Object.keys(COMMANDS).filter((k) => COMMANDS[k] === 'empty').map(code).join(' ')}</td>`
        + `<td>${code('empty')}</td></tr>`);
    rows.push(`<tr><td>${escapeHtml(t('flowRefRepeat'))}</td>`
        + `<td>${code('x2')} ${code('×3')}</td>`
        + `<td>${code('ĐK x2')}</td></tr>`);
    $('flowRefBody').innerHTML = rows.join('');
    fitFlowReferenceHeight();
}

/** Giới hạn chiều cao khung bảng vừa đúng FLOW_REF_VISIBLE_ROWS dòng đầu (dòng cao thấp khác nhau
        nên đo thật). Bảng đang ẩn (tab khác / thu gọn) thì đo được 0 → bỏ qua, ResizeObserver gọi lại khi hiện. */
function fitFlowReferenceHeight() {
    const wrap = $('flowRefWrap');
    const rows = wrap.querySelectorAll('tbody tr');
    if (rows.length <= FLOW_REF_VISIBLE_ROWS) {
        wrap.style.maxHeight = '';
        return;
    }
    const lastVisible = rows[FLOW_REF_VISIBLE_ROWS - 1];
    if (!lastVisible.offsetHeight) return;
    wrap.style.maxHeight = lastVisible.offsetTop + lastVisible.offsetHeight + 'px';
}

/** Thêm một bước vào cuối ô flow. */
function appendFlowStep(name) {
    const field = $('flow');
    const current = field.value.replace(/[\s,;>→-]+$/u, '');
    field.value = current ? current + FLOW_JOINER + name : name;
    render();
}

/** Điền flow theo đúng thứ tự các đoạn trong ô lời. */
function fillFlowFromLyrics() {
    const sections = parseLyrics($('lyrics').value, readOptions());
    const names = sections
        .map((section) => {
            if (section.marker === 'title' && section.text) return 'title: ' + section.text;
            return section.marker || section.label;
        })
        .filter(Boolean);
    if (!names.length) {
        toast(t('flowNoParts'));
        return;
    }
    $('flow').value = names.join(FLOW_JOINER);
    render();
}

/** Nút chèn nhanh: mỗi đoạn có tên trong lời (không trùng) + title + empty. */
function renderFlowChips(sections) {
    const box = $('flowChips');
    box.innerHTML = '';
    const seen = new Set();
    const addChip = (text, name, kind) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'btn sm flowchip';
        chip.textContent = '+ ' + text;
        const color = sectionColor(kind, false);
        if (color) chip.style.setProperty('--sc', color);
        chip.onclick = () => appendFlowStep(name);
        box.appendChild(chip);
    };
    for (const section of sections) {
        if (section.marker || !section.kind || !section.lines.length) continue;
        const key = section.kind + '#' + section.num;
        if (seen.has(key)) continue;
        seen.add(key);
        addChip(section.label, section.label, section.kind);
    }
    $('flowNoParts').hidden = seen.size > 0;
    addChip(t('tagTitle'), 'title', '');
    addChip(t('tagEmpty'), 'empty', '');
}

/** Một dòng trong danh sách bước. */
function flowStepItem({ step, section, slideCount }, index) {
    const item = document.createElement('li');
    item.className = 'flowstep';
    let target;
    if (!section) {
        item.classList.add('bad');
        target = `<span class="flowmiss">✗ ${escapeHtml(t(step.kind ? 'flowNotFound' : 'flowUnknown'))}</span>`;
    } else if (section.marker) {
        target = `<span class="tag">${escapeHtml(t(section.marker === 'title' ? 'tagTitle' : 'tagEmpty'))}</span>`;
    } else {
        const color = sectionColor(section.kind, false);
        const style = color ? ` style="--sc:${color}"` : '';
        const firstLine = section.lines[0] || '';
        const preview = firstLine.length > FLOW_PREVIEW_CHARS ? firstLine.slice(0, FLOW_PREVIEW_CHARS) + '…' : firstLine;
        target = `<span class="tag"${style}>${escapeHtml(section.label.toUpperCase())}</span>`
            + `<span class="flowprev">${escapeHtml(preview)}</span>`;
    }
    const count = section ? `<span class="flowcount">${escapeHtml(t('flowSlides', { n: slideCount || 0 }))}</span>` : '';
    item.innerHTML = `<span class="flownum">${index + 1}</span>`
        + `<span class="flowtok">${escapeHtml(step.token)}</span><span class="flowarrow">→</span>`
        + target + count;
    return item;
}

/** Cập nhật tab Flow sau mỗi lần tạo slide. flow = kết quả resolveFlow, hoặc null khi không dùng flow. */
function showFlowSteps(flow, sections) {
    renderFlowChips(sections);
    const list = $('flowSteps');
    list.innerHTML = '';
    const status = $('flowStatus');
    status.classList.remove('bad');
    $('flowDot').hidden = !flow;

    if (!flow) {
        status.textContent = t($('flow').value.trim() && !$('useFlow').checked ? 'flowOff' : 'flowEmpty');
        return;
    }
    flow.forEach((item, index) => list.appendChild(flowStepItem(item, index)));

    const missing = flow.filter((item) => !item.section).length;
    const slideCount = flow.reduce((sum, item) => sum + (item.slideCount || 0), 0);
    const messages = [t('flowOk', { n: flow.length, s: slideCount })];
    if (missing) messages.push(t('flowBad', { n: missing }));
    status.textContent = messages.join(' ');
    status.classList.toggle('bad', missing > 0);
}

/** Cột xem trước bên phải tab Flow: các slide xếp từ trên xuống, cuộn riêng.
        Chỉ vẽ khi tab Flow đang mở (tránh vẽ 2 lần mỗi khi gõ ở tab Xem trước). */
function renderFlowPreview(options = readOptions()) {
    if ($('flowPane').hidden) return;
    const grid = $('flowGrid');
    const scrollTop = grid.scrollTop; // giữ vị trí cuộn khi vẽ lại lúc đang gõ
    grid.innerHTML = '';
    state.slides.forEach((slide, index) => grid.appendChild(createThumbnail(slide, index, options)));
    grid.scrollTop = scrollTop;
    $('flowCount').textContent = state.slides.length ? t('flowSlides', { n: state.slides.length }) : '';
}

function initFlow() {
    renderFlowReference();
    // Bảng hiện ra / đổi độ rộng (đổi tab, mở lại, kéo thanh chia, đổi cỡ cửa sổ) → đo lại chiều cao
    new ResizeObserver(fitFlowReferenceHeight).observe($('flowRefBody'));
    // Nhớ bảng tên đoạn đang mở / thu gọn
    const reference = $('flowRef');
    try {
        if (localStorage.getItem(FLOW_REF_OPEN_KEY) === '0') reference.open = false;
    } catch (err) { /* localStorage bị chặn */ }
    reference.addEventListener('toggle', () => {
        try { localStorage.setItem(FLOW_REF_OPEN_KEY, reference.open ? '1' : '0'); } catch (err) { /* bỏ qua */ }
    });
    document.addEventListener('langchange', renderFlowReference);
    $('flow').addEventListener('input', () => scheduleRender());
    $('useFlow').addEventListener('input', () => render());
    $('flowFromLyrics').onclick = fillFlowFromLyrics;
    $('flowClear').onclick = () => {
        $('flow').value = '';
        render();
    };
}
