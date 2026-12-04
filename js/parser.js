/* Tách lời bài hát thành các đoạn (section).

   parseLyrics(text, options) trả về mảng đoạn:
     { label, kind, num, lines, repeated? }   đoạn lời ("Verse 1", "Chorus"…)
     { marker: 'title' | 'empty', text, … }   dòng lệnh chèn slide (xem COMMAND_RE)

   Không đụng tới DOM — chỉ xử lý chữ. */

/* ---------- Tên đoạn ---------- */

/** Từ khoá nhận ra tên đoạn → loại đoạn (kind). */
const SECTION_KEYWORDS = {
    'tiền điệp khúc': 'pre', 'pre-chorus': 'pre', 'pre chorus': 'pre', 'prechorus': 'pre',
    'điệp khúc': 'chorus', 'đk': 'chorus', 'dk': 'chorus', 'chorus': 'chorus', 'refrain': 'chorus',
    'phiên khúc': 'verse', 'pk': 'verse', 'câu': 'verse', 'lời': 'verse', 'verse': 'verse',
    'cầu nối': 'bridge', 'bridge': 'bridge',
    'dạo đầu': 'intro', 'intro': 'intro',
    'đoạn kết': 'outro', 'kết': 'outro', 'outro': 'outro', 'ending': 'outro', 'coda': 'outro',
    'gian tấu': 'interlude', 'interlude': 'interlude',
    'tag': 'tag',
    'hook': 'hook',
};

/** Tên hiển thị của từng loại đoạn. */
const SECTION_NAMES = {
    vi: {
        pre: 'Tiền điệp khúc', chorus: 'Điệp khúc', verse: 'Lời', bridge: 'Cầu nối', intro: 'Dạo đầu',
        outro: 'Kết', interlude: 'Gian tấu', tag: 'Tag', hook: 'Hook',
    },
    en: {
        pre: 'Pre-Chorus', chorus: 'Chorus', verse: 'Verse', bridge: 'Bridge', intro: 'Intro',
        outro: 'Outro', interlude: 'Interlude', tag: 'Tag', hook: 'Hook',
    },
};

/** Màu theo loại đoạn: [cho nền tối, cho nền sáng]. */
const SECTION_COLORS = {
    chorus: ['#FFC94D', '#A86A00'],
    verse: ['#7CC8FF', '#1F6FB2'],
    pre: ['#FF9F5A', '#C25A12'],
    bridge: ['#FF7EB6', '#C2185B'],
    intro: ['#7EE0A6', '#1E8A55'],
    interlude: ['#7EE0A6', '#1E8A55'],
    outro: ['#B8A6FF', '#5B43C0'],
    tag: ['#E3A6FF', '#8A3FB8'],
    hook: ['#E3A6FF', '#8A3FB8'],
};

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Dòng tên đoạn, VD: "ĐK:", "Lời 1.", "[Chorus]", "(Bridge) lời ngay sau tên".
        Nhóm bắt: 1 = từ khoá, 2 = số thứ tự, 3 = phần lời còn lại trên cùng dòng. */
const SECTION_LABEL_RE = (() => {
    // Từ dài xếp trước để "tiền điệp khúc" không bị bắt thành "điệp khúc"
    const keywords = Object.keys(SECTION_KEYWORDS)
        .sort((a, b) => b.length - a.length)
        .map(escapeRegExp)
        .join('|');
    return new RegExp(
        '^[\\[(]?\\s*(' + keywords + ')' +       // mở ngoặc (nếu có) + từ khoá
        '(?:\\s*(\\d+))?\\s*' +                   // số thứ tự (nếu có)
        '(?:[\\])]\\s*[:.\\-–]?|[:.\\-–]|$)' +    // đóng ngoặc, hoặc dấu : . - –, hoặc hết dòng
        '\\s*(.*)$',                              // phần lời còn lại
        'iu',
    );
})();

/** Tên đoạn để hiện lên slide. lang = 'vi' | 'en' | 'both' ("Lời 1 · Verse 1"). */
function sectionLabel(kind, num, lang) {
    const suffix = num ? ' ' + num : '';
    const vi = SECTION_NAMES.vi[kind];
    const en = SECTION_NAMES.en[kind];
    if (lang === 'both') return vi === en ? en + suffix : `${vi}${suffix} · ${en}${suffix}`;
    return (SECTION_NAMES[lang] || SECTION_NAMES.vi)[kind] + suffix;
}

/** Màu của loại đoạn (null nếu không có loại). */
function sectionColor(kind, onLightBackground) {
    const colors = SECTION_COLORS[kind];
    if (!colors) return null;
    return onLightBackground ? colors[1] : colors[0];
}

/* ---------- Dòng lệnh chèn slide ----------
   Đứng một mình trên một dòng, không phân biệt hoa thường, có thể nằm trong ngoặc:
     title | tựa đề             → slide tựa đề của bài
     title: Tên Việt | Tên Anh  → slide tựa đề tuỳ ý (VD: bài thứ 2 trong mashup)
     empty | trống              → slide trống (chỉ có nền, không chữ) */
const COMMAND_RE = /^[\[(]?\s*(title|tựa đề|empty|trống)\s*[\])]?\s*(?:[:\-–]\s*(.*))?$/iu;
const COMMANDS = { 'title': 'title', 'tựa đề': 'title', 'empty': 'empty', 'trống': 'empty' };

/* ---------- Hợp âm ---------- */

/** Một hợp âm: C, Am, F#m7, Gsus4, Bb/D, Cadd9… */
const CHORD_RE = /^[A-G](?:#|b)?(?:maj|min|m|M|sus|dim|aug|add)?\d*(?:(?:sus|add|maj|b|#)\d+)*(?:\/[A-G](?:#|b)?)?$/;

/** Dòng chỉ toàn hợp âm, VD: "C   G | Am  F". */
function isChordLine(line) {
    const tokens = line.replace(/[|()\-–]/g, ' ').trim().split(/\s+/).filter(Boolean);
    return tokens.length > 0 && tokens.every((token) => CHORD_RE.test(token));
}

/** Bỏ hợp âm viết lẫn trong lời, VD: "Hello [Am]world" → "Hello world". */
function removeInlineChords(line) {
    return line
        .replace(/\[([^\]]+)\]/g, (match, inside) => (CHORD_RE.test(inside.trim()) ? '' : match))
        .replace(/\s{2,}/g, ' ')
        .trim();
}

/* ---------- Lời copy từ web có dòng trống giữa MỌI dòng ---------- */

/** Nhận ra kiểu này khi phần lớn các khối (ngăn bởi dòng trống, không tính
        dòng chỉ có tên đoạn hoặc dòng lệnh) chỉ có đúng 1 dòng. */
function looksDoubleSpaced(lines) {
    let blockCount = 0;
    let singleLineBlocks = 0;
    let currentBlockSize = 0;

    const endBlock = () => {
        if (currentBlockSize > 0) {
            blockCount++;
            if (currentBlockSize === 1) singleLineBlocks++;
        }
        currentBlockSize = 0;
    };

    for (const raw of lines) {
        const line = raw.trim();
        if (!line) {
            endBlock();
            continue;
        }
        if (COMMAND_RE.test(line)) continue;
        const label = line.match(SECTION_LABEL_RE);
        if (label && !(label[3] || '').trim()) continue; // dòng chỉ có tên đoạn
        currentBlockSize++;
    }
    endBlock();

    return blockCount >= 4 && singleLineBlocks / blockCount >= 0.6;
}

/** Bỏ các dòng trống đơn lẻ; 2+ dòng trống liền nhau vẫn giữ làm ranh giới đoạn. */
function collapseSingleBlankLines(lines) {
    const result = [];
    let i = 0;
    while (i < lines.length) {
        if (lines[i].trim()) {
            result.push(lines[i]);
            i++;
            continue;
        }
        let end = i;
        while (end < lines.length && !lines[end].trim()) end++;
        if (end - i >= 2) result.push('');
        i = end;
    }
    return result;
}

/* ---------- Tách đoạn ---------- */

/** options: { labLang, chords (bỏ hợp âm), repeat (tự lặp đoạn ghi lại tên) } */
function parseLyrics(text, options) {
    let lines = text.normalize('NFC').replace(/\r/g, '').split('\n');
    if (looksDoubleSpaced(lines)) lines = collapseSingleBlankLines(lines);

    const sections = [];
    let current = null;
    const startSection = (label, kind = '', num = '') => {
        current = { label, kind, num, lines: [] };
        sections.push(current);
    };

    for (const raw of lines) {
        let line = raw.trim();

        // Dòng trống: kết thúc đoạn hiện tại
        if (!line) {
            current = null;
            continue;
        }

        // Dòng lệnh (title / empty)
        const command = line.match(COMMAND_RE);
        if (command) {
            sections.push({
                marker: COMMANDS[command[1].toLowerCase()],
                text: (command[2] || '').trim(),
                label: '', kind: '', num: '', lines: [],
            });
            current = null;
            continue;
        }

        // Tên đoạn — có thể kèm lời ngay sau trên cùng dòng
        const label = line.match(SECTION_LABEL_RE);
        if (label) {
            const [, keyword, num, rest] = label;
            const kind = SECTION_KEYWORDS[keyword.toLowerCase()];
            startSection(sectionLabel(kind, num, options.labLang), kind, num);
            line = (rest || '').trim();
            if (!line) continue;
        }

        if (options.chords) {
            if (isChordLine(line)) continue;
            line = removeInlineChords(line);
            if (!line) continue;
        }

        if (!current) startSection('');
        current.lines.push(line);
    }

    // Đoạn chỉ ghi tên (VD "ĐK" ghi lại ở cuối bài) → chép lời của đoạn cùng tên đầu tiên
    const firstLinesByLabel = {};
    for (const section of sections) {
        const key = section.label.toLowerCase();
        if (!key) continue;
        if (section.lines.length) {
            if (!firstLinesByLabel[key]) firstLinesByLabel[key] = section.lines;
        } else if (options.repeat && firstLinesByLabel[key]) {
            section.lines = firstLinesByLabel[key].slice();
            section.repeated = true;
        }
    }

    return sections.filter((section) => section.marker || section.lines.length);
}

/* ---------- Ghép lời tiếng Anh với lời tiếng Việt ----------
   Ghép theo TÊN đoạn, không phụ thuộc thứ tự
   (Lời 1 / Phiên khúc 1 ↔ Verse 1, ĐK / Điệp khúc ↔ Chorus, Cầu nối ↔ Bridge…):
     - cùng loại + cùng số → lần thứ k ↔ lần thứ k (VD: bài đảo ngôn ngữ có 2 đoạn "Verse 1":
                             Câu 1 rồi Verse 1 ở trên ↔ Verse 1 rồi Câu 1 ở dưới); thiếu thì dùng lần đầu
     - không ghi số        → đoạn cùng loại thứ k ↔ đoạn cùng loại thứ k; thiếu thì dùng đoạn đầu
                             của loại đó (VD: "ĐK" lặp 3 lần, bên tiếng Anh chỉ ghi Chorus 1 lần)
     - đoạn không có tên   → ghép theo thứ tự giữa các đoạn không có tên
     - cả hai bên đều không có tên đoạn → ghép theo thứ tự
   Trả về mảng cùng độ dài với viSections (null = không có lời tiếng Anh). */
function matchSections(viSections, enSections) {
    const hasNames = (list) => list.some((section) => section.kind);
    if (!hasNames(viSections) || !hasNames(enSections)) {
        return viSections.map((_, i) => enSections[i] || null);
    }

    const enByKind = {};       // 'chorus' → [các đoạn Chorus theo thứ tự]
    const enByKindAndNum = {}; // 'verse#2' → [các đoạn Verse 2 theo thứ tự]
    const enUnnamed = enSections.filter((section) => !section.kind);
    for (const section of enSections) {
        if (!section.kind) continue;
        (enByKind[section.kind] ||= []).push(section);
        (enByKindAndNum[section.kind + '#' + section.num] ||= []).push(section);
    }

    const timesSeen = {};
    let unnamedIndex = 0;
    return viSections.map((section) => {
        if (!section.kind) return enUnnamed[unnamedIndex++] || null;

        const occurrence = (timesSeen[section.kind] = (timesSeen[section.kind] || 0) + 1);
        const sameKind = enByKind[section.kind] || [];

        if (section.num) {
            const key = section.kind + '#' + section.num;
            const exact = enByKindAndNum[key];
            if (exact) {
                const nthExact = (timesSeen[key] = (timesSeen[key] || 0) + 1);
                return exact[nthExact - 1] || exact[0];
            }
            if (sameKind.length === 1) return sameKind[0];
            const nth = sameKind[occurrence - 1];
            return nth && !nth.num ? nth : null;
        }
        return sameKind[occurrence - 1] || sameKind[0] || null;
    });
}

/* ---------- Chia dòng thành slide ---------- */

/** Chia đều các dòng, mỗi phần tối đa maxPerSlide dòng (0 = cả đoạn trên 1 slide).
        VD: 5 dòng, tối đa 4 → [3, 2] (không phải [4, 1]);  7 dòng, tối đa 2 → [2, 2, 2, 1]. */
function splitEvenly(lines, maxPerSlide) {
    if (!maxPerSlide || lines.length <= maxPerSlide) return [lines];

    const slideCount = Math.ceil(lines.length / maxPerSlide);
    const baseSize = Math.floor(lines.length / slideCount);
    const slidesWithExtraLine = lines.length % slideCount; // các slide đầu có thêm 1 dòng

    const chunks = [];
    let start = 0;
    for (let i = 0; i < slideCount; i++) {
        const size = baseSize + (i < slidesWithExtraLine ? 1 : 0);
        chunks.push(lines.slice(start, start + size));
        start += size;
    }
    return chunks;
}

/* ---------- Flow: thứ tự hát ----------
   Người dùng ghi thứ tự các đoạn, VD: "Câu 1 -> ĐK -> Câu 2 -> ĐK x2 -> empty".
   Ngăn cách bằng -> → => > , ; hoặc xuống dòng. Mỗi bước là:
     tên đoạn (giống tên đoạn trong lời: Câu 1, Lời 2, ĐK, Verse 1, Chorus…) — chữ trong ngoặc được bỏ qua
       nếu phần trước đã là tên đoạn, VD "Câu 1 (verse 1)"
     title / empty (giống dòng lệnh trong lời)
     thêm "x2" / "×3" ở cuối để lặp lại bước đó */
const FLOW_SEPARATOR_RE = /\s*(?:-+>|→|=+>|>|,|;|\n)\s*/u;
const FLOW_REPEAT_RE = /\s*(?:\(\s*)?[x×]\s*(\d+)\s*\)?\s*$/iu;
/** Số lần lặp tối đa của một bước (tránh gõ nhầm "x100"). */
const FLOW_MAX_REPEAT = 10;

/** Đọc một bước flow → { token, marker?, text?, kind?, num? } (kind rỗng = không nhận ra). */
function parseFlowStep(token) {
    let name = token;
    let times = 1;
    const repeat = name.match(FLOW_REPEAT_RE);
    if (repeat && repeat.index > 0) {
        times = Math.max(1, Math.min(FLOW_MAX_REPEAT, +repeat[1]));
        name = name.slice(0, repeat.index).trim();
    }

    const step = { token, kind: '', num: '' };
    const command = name.match(COMMAND_RE);
    if (command) {
        step.marker = COMMANDS[command[1].toLowerCase()];
        step.text = (command[2] || '').trim();
        return { step, times };
    }

    // Thử nguyên văn, rồi bỏ phần trong ngoặc, rồi từng phần trong ngoặc: "Câu 1 (verse 1)"
    const insideBrackets = [...name.matchAll(/\(([^)]*)\)/g)].map((match) => match[1].trim());
    const candidates = [name, name.replace(/\([^)]*\)/g, ' ').trim(), ...insideBrackets];
    for (const candidate of candidates) {
        const label = candidate && candidate.match(SECTION_LABEL_RE);
        if (!label) continue;
        step.kind = SECTION_KEYWORDS[label[1].toLowerCase()];
        step.num = label[2] || '';
        break;
    }
    return { step, times };
}

/** Chữ flow → danh sách bước (đã trải các bước "x2"). */
function parseFlow(text) {
    const steps = [];
    const tokens = (text || '').normalize('NFC').split(FLOW_SEPARATOR_RE).map((token) => token.trim()).filter(Boolean);
    for (const token of tokens) {
        const { step, times } = parseFlowStep(token);
        for (let i = 0; i < times; i++) steps.push({ ...step });
    }
    return steps;
}

/** Tìm đoạn lời cho một bước: cùng loại + cùng số; không ghi số → đoạn đầu tiên của loại đó.
        Ưu tiên đoạn gốc (không phải đoạn tự lặp "ĐK" chỉ ghi tên). */
function findFlowSection(step, lyricSections) {
    const sameKind = lyricSections.filter((section) => section.kind === step.kind);
    if (!sameKind.length) return null;
    const originalFirst = (list) => list.find((section) => !section.repeated) || list[0] || null;

    if (step.num) {
        const exact = sameKind.filter((section) => section.num === step.num);
        if (exact.length) return originalFirst(exact);
        // "ĐK 1" trong flow, lời chỉ có một "ĐK" không số → vẫn khớp
        const unnumbered = sameKind.filter((section) => !section.num);
        const distinct = new Set(sameKind.map((section) => section.num));
        return distinct.size === 1 && unnumbered.length ? originalFirst(unnumbered) : null;
    }
    const unnumbered = sameKind.filter((section) => !section.num);
    return originalFirst(unnumbered.length ? unnumbered : sameKind);
}

/** Ghép từng bước flow với đoạn lời. Trả về [{ step, section }] — section null = không tìm thấy;
        bước title / empty có section là một dòng lệnh { marker, text }. */
function resolveFlow(steps, sections) {
    const lyricSections = sections.filter((section) => !section.marker && section.lines.length);
    return steps.map((step) => {
        if (step.marker) {
            return { step, section: { marker: step.marker, text: step.text, label: '', kind: '', num: '', lines: [] } };
        }
        return { step, section: step.kind ? findFlowSection(step, lyricSections) : null };
    });
}
