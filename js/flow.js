/* Flow của bài đang mở (ô "Flow" trong khung bài hát): ghi thứ tự hát các đoạn
   (VD "Câu 1 -> ĐK -> Câu 2 -> ĐK -> ĐK"), slide được tạo theo đúng thứ tự đó thay vì thứ tự trong ô lời.
   Mỗi bài (tab) có flow riêng, chỉ tìm đoạn trong lời của chính bài đó.

   Tách bước + ghép với đoạn lời: parseFlow / resolveFlow (parser.js).
   Tạo slide theo flow: buildSongSlides (slides.js) — gọi showFlowSteps() cho bài đang mở mỗi lần vẽ lại
   để cập nhật danh sách bước và các nút chèn nhanh.
   Bảng tên đoạn (renderFlowReference) nằm ở mục "Hướng dẫn". */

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
    rows.push(`<tr><td>${escapeHtml(t('flowRefSong'))}</td>`
        + `<td>${code('Bài 2')} ${code('Song 2')}</td>`
        + `<td>${code('Bài 2 -> Verse 1')} ${code('title: B -> Verse 1')}</td></tr>`);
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

/** Bài đang dùng ở cuối flow hiện tại (để biết có cần chèn "Bài k" trước bước mới không). */
function flowEndSong(sections) {
    const resolved = resolveFlow(parseFlow($('flow').value), sections);
    return resolved.length ? resolved[resolved.length - 1].songIndex : 0;
}

/** Thêm một bước vào cuối ô flow. songIndex (mashup): bước thuộc bài này — nếu cuối flow đang ở bài khác
        thì chèn thêm bước chuyển bài "Bài k" trước. */
function appendFlowStep(name, songIndex) {
    const field = $('flow');
    const names = [name];
    if (songIndex !== undefined) {
        const sections = parseLyrics($('lyrics').value, readOptions());
        if (splitFlowSongs(sections).length > 1 && flowEndSong(sections) !== songIndex) {
            names.unshift(t('flowSongStep', { n: songIndex + 1 }));
        }
    }
    const current = field.value.replace(/[\s,;>→-]+$/u, '');
    field.value = (current ? current + FLOW_JOINER : '') + names.join(FLOW_JOINER);
    render();
}

/** Tên bài để hiện trong tab Flow: "Bài 2: Tên bài" (bài 1 không có dòng title thì lấy ô Tên bài). */
function flowSongName(songs, index) {
    const fromLyrics = (songs[index] && songs[index].titleText.split('|')[0].trim()) || '';
    const name = fromLyrics || (index === 0 ? cleanTitle($('title').value).split('\n')[0] : '');
    const prefix = t('flowSongStep', { n: index + 1 });
    return name ? `${prefix}: ${name}` : prefix;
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

/** Nút chèn nhanh: mỗi đoạn có tên trong lời (không trùng) + title + empty.
        Mashup: mỗi bài một hàng riêng, có nút tựa đề của bài đó. */
function renderFlowChips(sections) {
    const box = $('flowChips');
    box.innerHTML = '';
    const songs = splitFlowSongs(sections);
    const makeChip = (text, onClick, kind) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'btn sm flowchip';
        chip.textContent = '+ ' + text;
        const color = sectionColor(kind, false);
        if (color) chip.style.setProperty('--sc', color);
        chip.onclick = onClick;
        return chip;
    };
    const sectionChips = (songSections, songIndex) => {
        const seen = new Set();
        const chips = [];
        for (const section of songSections) {
            if (!section.kind) continue;
            const key = section.kind + '#' + section.num;
            if (seen.has(key)) continue;
            seen.add(key);
            chips.push(makeChip(section.label, () => appendFlowStep(section.label, songIndex), section.kind));
        }
        return chips;
    };

    let named = 0;
    if (songs.length > 1) {
        songs.forEach((song, index) => {
            const row = document.createElement('div');
            row.className = 'flowsongrow';
            row.innerHTML = `<span class="flowsongname">${escapeHtml(flowSongName(songs, index))}</span>`;
            // Nút tựa đề của bài: "title: Tên" tự chuyển sang bài đó; bài 1 không có tên thì dùng "title"
            const titleStep = song.titleText ? 'title: ' + song.titleText : 'title';
            row.appendChild(makeChip(t('tagTitle'), () => appendFlowStep(titleStep, song.titleText ? undefined : index), ''));
            const chips = sectionChips(song.sections, index);
            named += chips.length;
            chips.forEach((chip) => row.appendChild(chip));
            box.appendChild(row);
        });
        box.appendChild(makeChip(t('tagEmpty'), () => appendFlowStep('empty'), ''));
    } else {
        const chips = sectionChips(songs.length ? songs[0].sections : [], undefined);
        named = chips.length;
        chips.forEach((chip) => box.appendChild(chip));
        box.appendChild(makeChip(t('tagTitle'), () => appendFlowStep('title'), ''));
        box.appendChild(makeChip(t('tagEmpty'), () => appendFlowStep('empty'), ''));
    }
    box.classList.toggle('bysong', songs.length > 1);
    $('flowNoParts').hidden = named > 0;
}

/** Một dòng trong danh sách bước. songs: các bài (mashup có > 1 bài thì ghi bài của từng đoạn). */
function flowStepItem(item, index, songs) {
    const { step, section, slideCount } = item;
    const mashup = songs.length > 1;
    const li = document.createElement('li');
    li.className = 'flowstep';
    let target;
    if (step.song) {
        // Bước chuyển bài: không tạo slide
        if (item.songFound) {
            target = `<span class="flowsong">${escapeHtml(flowSongName(songs, item.songIndex))}</span>`;
        } else {
            li.classList.add('bad');
            target = `<span class="flowmiss">✗ ${escapeHtml(t('flowNoSong', { n: songs.length }))}</span>`;
        }
    } else if (!section) {
        li.classList.add('bad');
        const key = step.kind ? (mashup ? 'flowNotFoundAny' : 'flowNotFound') : 'flowUnknown';
        target = `<span class="flowmiss">✗ ${escapeHtml(t(key))}</span>`;
    } else if (section.marker) {
        const songName = mashup && section.marker === 'title' ? `<span class="flowsong">${escapeHtml(flowSongName(songs, item.songIndex))}</span>` : '';
        target = `<span class="tag">${escapeHtml(t(section.marker === 'title' ? 'tagTitle' : 'tagEmpty'))}</span>` + songName;
    } else {
        const color = sectionColor(section.kind, false);
        const style = color ? ` style="--sc:${color}"` : '';
        const firstLine = section.lines[0] || '';
        const preview = firstLine.length > FLOW_PREVIEW_CHARS ? firstLine.slice(0, FLOW_PREVIEW_CHARS) + '…' : firstLine;
        const songBadge = mashup ? `<span class="flowsong">${escapeHtml(t('flowSongStep', { n: item.sectionSong + 1 }))}</span>` : '';
        target = songBadge + `<span class="tag"${style}>${escapeHtml(section.label.toUpperCase())}</span>`
            + `<span class="flowprev">${escapeHtml(preview)}</span>`;
        if (item.inOtherSong) {
            li.classList.add('warn');
            li.title = t('flowOtherSong', { from: item.sectionSong + 1, cur: item.songIndex + 1 });
            target += `<span class="flowwarn">⚠ ${escapeHtml(li.title)}</span>`;
        }
    }
    const count = section ? `<span class="flowcount">${escapeHtml(t('flowSlides', { n: slideCount || 0 }))}</span>` : '';
    li.innerHTML = `<span class="flownum">${index + 1}</span>`
        + `<span class="flowtok">${escapeHtml(step.token)}</span><span class="flowarrow">→</span>`
        + target + count;
    return li;
}

/** Cập nhật tab Flow sau mỗi lần tạo slide. flow = kết quả resolveFlow, hoặc null khi không dùng flow. */
function showFlowSteps(flow, sections) {
    renderFlowChips(sections);
    const songs = splitFlowSongs(sections);
    const list = $('flowSteps');
    list.innerHTML = '';
    const status = $('flowStatus');
    status.classList.remove('bad');
    updateActiveTabFlowMark();

    if (!flow) {
        status.textContent = t('flowEmpty');
        return;
    }
    flow.forEach((item, index) => list.appendChild(flowStepItem(item, index, songs)));

    const missing = flow.filter((item) => (item.step.song ? !item.songFound : !item.section)).length;
    const borrowed = flow.filter((item) => item.inOtherSong).length;
    const slideCount = flow.reduce((sum, item) => sum + (item.slideCount || 0), 0);
    const messages = [t('flowOk', { n: flow.length, s: slideCount })];
    if (missing) messages.push(t('flowBad', { n: missing }));
    if (borrowed) messages.push(t('flowBorrowed', { n: borrowed }));
    status.textContent = messages.join(' ');
    status.classList.toggle('bad', missing > 0 || borrowed > 0);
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
    // "Bảng tên đoạn" cạnh ô Flow → mở mục Hướng dẫn, cuộn tới bảng
    $('flowHelp').onclick = (event) => {
        event.preventDefault();
        setView('help');
        $('flowRef').open = true;
        $('flowRef').scrollIntoView({ block: 'start' });
    };
    $('flowFromLyrics').onclick = fillFlowFromLyrics;
    $('flowClear').onclick = () => {
        $('flow').value = '';
        render();
    };
}
