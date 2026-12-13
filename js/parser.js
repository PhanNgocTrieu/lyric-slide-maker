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

/** Thứ tự các loại đoạn trong bảng "Màu chữ từng đoạn". */
const SECTION_COLOR_KINDS = ['verse', 'pre', 'chorus', 'bridge', 'intro', 'interlude', 'outro', 'tag', 'hook'];
const SECTION_HEX_RE = /^#[0-9a-f]{6}$/i;

/** Đọc màu riêng từng loại đoạn từ chuỗi JSON { loại: '#rrggbb' }; bỏ khoá / giá trị không hợp lệ. */
function parseSectionColors(text) {
    let data;
    try {
        data = JSON.parse(text);
    } catch (e) {
        return {};
    }
    const clean = {};
    if (!data || typeof data !== 'object' || Array.isArray(data)) return clean;
    for (const kind of SECTION_COLOR_KINDS) {
        const color = data[kind];
        if (typeof color === 'string' && SECTION_HEX_RE.test(color)) clean[kind] = color.toLowerCase();
    }
    return clean;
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

/* ---------- Nút "Xoá hợp âm": làm sạch chữ trong ô lời ----------
   Hợp âm hay được viết lẫn trong lời theo nhiều kiểu:
     dòng chỉ toàn hợp âm       "C   G | Am  F"
     trong ngoặc                 "Hello [Am]world", "(G) Ngàn xưa"
     đứng riêng giữa các chữ     "Tiếng chuông lừng vang Fm đón mừng Db đêm"
     dính dấu chấm / hai chấm    "Ab.Tiếng chuông", "G:Ngàn xưa"
     dính liền chữ (gõ thiếu cách) "liệng Abca vang"  → "liệng ca vang", "tang Fmchế" → "tang chế"
     sau gạch nối, giữa một chữ   "Jê-Db sus"        → "Jê-sus"
   Chữ "A" (tiếng Anh) và "Em" (tiếng Việt) cũng giống hợp âm → chỉ xoá khi dòng đó chắc chắn có hợp âm
   (có hợp âm rõ ràng khác) và không phải chữ đầu câu đứng trước một chữ thường ("Em yêu…"). */

/** Hợp âm trùng với chữ thường gặp — cần thêm dấu hiệu mới xoá. */
const CHORD_AMBIGUOUS = new Set(['A', 'Em']);
/** Hợp âm dính dấu câu rồi tới lời: "Ab.Tiếng", "G:Ngàn". */
const CHORD_PREFIX_PUNCT_RE = /^([A-G](?:#|b)?[^\s.:]*?)[.:](?=\S)(.*)$/u;
/** Hợp âm dính liền chữ thường (gõ thiếu dấu cách):
      có # / b:                       "Abca"  → "Ab" + "ca"   (phần chữ sau tối đa 4 ký tự)
      không # / b nhưng có m, 7, sus…: "Fmchế" → "Fm" + "chế" — chỉ khi phần chữ sau có dấu tiếng Việt,
        để không cắt nhầm chữ tiếng Anh như "Amen", "Gmail". */
const CHORD_GLUED_RE = /^([A-G](?:#|b)(?:m|maj|sus|dim|aug|add)?\d*)(\p{Ll}{1,4})$/u;
const CHORD_GLUED_VI_RE = /^([A-G](?:m|maj|min|sus|dim|aug|add|\d)(?:maj|sus|add)?\d*)(\p{Ll}{1,7})$/u;
/** Chữ thường có dấu tiếng Việt (không phải a–z thuần). */
const VI_DIACRITIC_RE = /[^\x00-\x7f]/u;
/** Dấu câu bao quanh một từ (bỏ ra trước khi so với CHORD_RE). */
const WORD_EDGE_RE = /^([^\p{L}\p{N}#]*)(.*?)([^\p{L}\p{N}#/]*)$/u;

/** Hợp âm sau gạch nối ở cuối một từ: "Jê-Db" → phần chữ "Jê-" + hợp âm "Db" (+ dấu câu nếu có). */
const CHORD_AFTER_HYPHEN_RE = /^(.*\p{L}-)([A-G][^\s-]*?)([^\p{L}\p{N}#/]*)$/u;

/** Xem một từ có phải hợp âm không. Trả về { kind: 'chord' | 'ambiguous' | 'prefix' | 'glued', rest } hoặc null. */
function classifyChordWord(word) {
    const [, lead, core, trail] = word.match(WORD_EDGE_RE);
    if (!core) return null;
    if (CHORD_RE.test(core)) {
        return { kind: CHORD_AMBIGUOUS.has(core) ? 'ambiguous' : 'chord', rest: lead.replace(/[([]/g, '') + trail.replace(/[)\]]/g, '') };
    }
    const prefix = core.match(CHORD_PREFIX_PUNCT_RE);
    if (prefix && CHORD_RE.test(prefix[1])) return { kind: 'prefix', rest: lead + prefix[2] + trail };
    const glued = core.match(CHORD_GLUED_RE);
    if (glued && CHORD_RE.test(glued[1])) return { kind: 'glued', rest: lead + glued[2] + trail };
    const gluedVi = core.match(CHORD_GLUED_VI_RE);
    if (gluedVi && CHORD_RE.test(gluedVi[1]) && VI_DIACRITIC_RE.test(gluedVi[2])) {
        // Không có chữ tiếng Việt nào như "Fmchế" → chắc chắn là hợp âm, xoá cả khi dòng không có hợp âm khác
        return { kind: 'prefix', rest: lead + gluedVi[2] + trail };
    }
    // "Jê-Db" (+ "sus" ở từ sau): bỏ hợp âm, phần "Jê-" nối liền với từ kế tiếp
    const hyphen = word.match(CHORD_AFTER_HYPHEN_RE);
    if (hyphen && CHORD_RE.test(hyphen[2])) {
        // "Em" / "A" sau gạch nối không thể là chữ đầu câu → xử lý như kiểu dính liền (xoá khi dòng có hợp âm)
        return { kind: CHORD_AMBIGUOUS.has(hyphen[2]) ? 'glued' : 'chord', rest: hyphen[1] + hyphen[3], joinNext: !hyphen[3] };
    }
    return null;
}

/** Bỏ hợp âm trong một dòng lời. Trả về { line, removed } — line = null nếu cả dòng là hợp âm. */
function stripChordsFromLine(line) {
    if (!line.trim()) return { line, removed: 0 };
    if (isChordLine(line)) return { line: null, removed: line.trim().split(/\s+/).length };
    let removed = 0;
    // Hợp âm trong ngoặc: [Am], (G7)
    let text = line.replace(/[\[(]\s*([^\])]+?)\s*[\])]/g, (match, inside) => {
        if (!CHORD_RE.test(inside)) return match;
        removed++;
        return ' ';
    });

    const words = text.split(/\s+/).filter(Boolean);
    const found = words.map(classifyChordWord);
    // Dòng "chắc chắn có hợp âm": có hợp âm rõ ràng (không phải A / Em, không phải kiểu dính liền chữ)
    const annotated = removed > 0 || found.some((item) => item && (item.kind === 'chord' || item.kind === 'prefix'));
    const kept = [];
    words.forEach((word, index) => {
        const item = found[index];
        let remove = false;
        if (item && item.kind === 'chord') remove = true;
        else if (item && item.kind === 'prefix') remove = true;
        else if (item && (item.kind === 'glued' || item.kind === 'ambiguous') && annotated) {
            // Chữ đầu dòng đứng trước chữ thường ("Em yêu", "A mighty") là lời, không phải hợp âm
            const next = words[index + 1] || '';
            remove = item.kind === 'glued' || index > 0 || !/^\p{Ll}/u.test(next);
        }
        if (!remove) {
            kept.push(word);
            return;
        }
        removed++;
        if (item.rest.trim()) kept.push(item.joinNext ? item.rest + '\u0000' : item.rest);
    });
    text = kept.join(' ')
        .replace(/\u0000\s*/g, '') // "Jê-" + "sus" → "Jê-sus"
        .replace(/\s+([,.;:!?])/g, '$1') // "đến , đem" → "đến, đem"
        .trim();
    return { line: text, removed };
}

/** Bỏ hợp âm trong cả ô lời (giữ nguyên tên đoạn, dòng lệnh và dòng trống). Trả về { text, removed }. */
function stripChordsFromText(text) {
    let removed = 0;
    const lines = [];
    for (const raw of text.split('\n')) {
        const trimmed = raw.trim();
        // Dòng lệnh (title / empty) giữ nguyên
        if (trimmed && COMMAND_RE.test(trimmed)) {
            lines.push(raw);
            continue;
        }
        // Tên đoạn giữ nguyên; lời viết ngay sau tên đoạn ("ĐK: Am Ngàn xưa") vẫn được làm sạch
        const label = trimmed && trimmed.match(SECTION_LABEL_RE);
        if (label) {
            const rest = label[3] || '';
            const result = rest ? stripChordsFromLine(rest) : { line: rest, removed: 0 };
            removed += result.removed;
            const head = trimmed.slice(0, trimmed.length - rest.length).trimEnd();
            lines.push(result.removed ? [head, result.line].filter(Boolean).join(' ') : raw);
            continue;
        }
        const result = stripChordsFromLine(raw);
        removed += result.removed;
        if (result.line === null) continue;
        lines.push(result.removed ? result.line : raw);
    }
    return { text: lines.join('\n'), removed };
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

/** options: { labLang, repeat (tự lặp đoạn ghi lại tên) } — hợp âm bỏ bằng nút "Xoá hợp âm" (stripChordsFromText). */
function parseLyrics(text, options) {
    let lines = cleanControlChars(text.normalize('NFC').replace(/\r/g, '')).split('\n');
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
   Ngăn cách bằng -> → => > , ; - – — hoặc xuống dòng (VD "Câu 1 - ĐK - Câu 2"; tên đoạn có gạch nối như
   "Pre-chorus" vẫn giữ nguyên — xem FLOW_HYPHEN_WORDS). Mỗi bước là:
     tên đoạn (giống tên đoạn trong lời: Câu 1, Lời 2, ĐK, Verse 1, Chorus…) — chữ trong ngoặc được bỏ qua
       nếu phần trước đã là tên đoạn, VD "Câu 1 (verse 1)"
     title / empty (giống dòng lệnh trong lời)
     Bài 2 / Song 2 (chuyển sang bài thứ 2 của mashup, không tạo slide)
     thêm "x2" / "×3" ở cuối để lặp lại bước đó
   Mashup (lời có dòng "title" ngăn các bài): flow tìm đoạn trong "bài hiện tại".
     Bước "title: Tên bài" chuyển sang bài có tựa đó; "title" không ghi tên chuyển sang bài kế tiếp
     (trừ khi bài hiện tại chưa hát đoạn nào — khi đó là slide tựa đề của chính bài này). */
const FLOW_SEPARATOR_RE = /\s*(?:-+>|→|=+>|>|,|;|\n|[-–—]+)\s*/u;
/** Tên đoạn có sẵn gạch nối ("pre-chorus"): không coi dấu "-" bên trong là dấu ngăn cách. */
const FLOW_HYPHEN_WORDS = Object.keys(SECTION_KEYWORDS).filter((word) => word.includes('-'));
/** Ký tự tạm thay cho "-" trong FLOW_HYPHEN_WORDS lúc tách bước. */
const FLOW_HYPHEN_GUARD = '\u0001';
const FLOW_REPEAT_RE = /\s*(?:\(\s*)?[x×]\s*(\d+)\s*\)?\s*$/iu;
/** Số lần lặp tối đa của một bước (tránh gõ nhầm "x100"). */
const FLOW_MAX_REPEAT = 10;
/** Bước chuyển bài: "Bài 2", "Song 2", "[Bài 2]". */
const FLOW_SONG_RE = /^[\[(]?\s*(?:bài|bai|song)\s*(\d+)\s*[\])]?\s*:?$/iu;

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
    const song = name.match(FLOW_SONG_RE);
    if (song) {
        step.song = +song[1];
        return { step, times: 1 };
    }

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
    let source = (text || '').normalize('NFC');
    for (const word of FLOW_HYPHEN_WORDS) {
        const pattern = new RegExp(word.split('-').join('\\s*-\\s*'), 'giu');
        source = source.replace(pattern, (match) => match.replace(/\s*-\s*/u, FLOW_HYPHEN_GUARD));
    }
    const tokens = source.split(FLOW_SEPARATOR_RE)
        .map((token) => token.split(FLOW_HYPHEN_GUARD).join('-').trim())
        .filter(Boolean);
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

/** Tách lời thành các bài theo dòng "title" (mashup).
        Trả về [{ titleText, sections }] — titleText: chữ sau "title:" ('' = dùng tên bài ở ô Tên bài);
        bỏ các bài không có đoạn lời nào. */
function splitFlowSongs(sections) {
    const songs = [{ titleText: '', sections: [] }];
    for (const section of sections) {
        if (section.marker === 'title') songs.push({ titleText: section.text, sections: [] });
        else if (!section.marker && section.lines.length) songs[songs.length - 1].sections.push(section);
    }
    return songs.filter((song) => song.sections.length);
}

/** Phần tựa phía trên của "A | B", chữ thường — để so tựa trong flow với tựa trong lời. */
const flowTitleKey = (text) => (text || '').split('|')[0].trim().toLowerCase();

/** Bài có tựa khớp với chữ trong bước "title: …" (khớp đầu chuỗi cũng được); -1 nếu không có. */
function findFlowSong(songs, text) {
    const key = flowTitleKey(text);
    if (!key) return -1;
    const exact = songs.findIndex((song) => flowTitleKey(song.titleText) === key);
    if (exact >= 0) return exact;
    return songs.findIndex((song) => {
        const title = flowTitleKey(song.titleText);
        return title && (title.startsWith(key) || key.startsWith(title));
    });
}

/** Ghép từng bước flow với đoạn lời. Trả về [{ step, section, songIndex }]:
        section null = không tìm thấy (hoặc bước chuyển bài "Bài 2" — step.song);
        bước title / empty có section là một dòng lệnh { marker, text };
        songIndex = bài đang dùng sau bước này; inOtherSong = đoạn lấy từ bài khác vì bài hiện tại không có. */
function resolveFlow(steps, sections) {
    const songs = splitFlowSongs(sections);
    const allLyrics = songs.flatMap((song) => song.sections);
    let current = 0;
    let sungInCurrent = false; // bài hiện tại đã có đoạn lời nào trong flow chưa

    const switchTo = (index) => {
        if (index !== current) sungInCurrent = false;
        current = index;
    };

    return steps.map((step) => {
        if (step.song) {
            const index = step.song - 1;
            if (index >= 0 && index < songs.length) switchTo(index);
            return { step, section: null, songIndex: current, songFound: index >= 0 && index < songs.length };
        }
        if (step.marker === 'title') {
            const byName = findFlowSong(songs, step.text);
            if (byName >= 0) switchTo(byName);
            else if (sungInCurrent && current < songs.length - 1) switchTo(current + 1);
            const song = songs[current];
            // Khớp tên bài → dùng đúng tựa ghi trong lời (VD "title: b" → "Bài B | Song B");
            // "title" không ghi tên → tựa của bài đó trong lời (bài 1 không có thì dùng ô Tên bài)
            const text = byName >= 0 ? song.titleText : (step.text || (song ? song.titleText : ''));
            return { step, songIndex: current, section: { marker: 'title', text, label: '', kind: '', num: '', lines: [] } };
        }
        if (step.marker) {
            return { step, songIndex: current, section: { marker: step.marker, text: step.text, label: '', kind: '', num: '', lines: [] } };
        }
        if (!step.kind) return { step, section: null, songIndex: current };

        const inSong = songs[current] ? findFlowSection(step, songs[current].sections) : null;
        const section = inSong || findFlowSection(step, allLyrics);
        if (section) sungInCurrent = true;
        const sectionSong = section ? songs.findIndex((song) => song.sections.includes(section)) : current;
        return { step, section, songIndex: current, sectionSong, inOtherSong: !inSong && !!section && songs.length > 1 };
    });
}
