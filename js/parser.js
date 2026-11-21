/* Tách lời bài hát thành các đoạn và chia slide */
const WORDS={
  'tiền điệp khúc':'pre','pre-chorus':'pre','pre chorus':'pre','prechorus':'pre',
  'điệp khúc':'chorus','đk':'chorus','dk':'chorus','chorus':'chorus','refrain':'chorus',
  'phiên khúc':'verse','pk':'verse','câu':'verse','lời':'verse','verse':'verse',
  'cầu nối':'bridge','bridge':'bridge',
  'dạo đầu':'intro','intro':'intro',
  'đoạn kết':'outro','kết':'outro','outro':'outro','ending':'outro','coda':'outro',
  'gian tấu':'interlude','interlude':'interlude','tag':'tag','hook':'hook'
};
const NAMES={
  vi:{pre:'Tiền điệp khúc',chorus:'Điệp khúc',verse:'Lời',bridge:'Cầu nối',intro:'Dạo đầu',outro:'Kết',interlude:'Gian tấu',tag:'Tag',hook:'Hook'},
  en:{pre:'Pre-Chorus',chorus:'Chorus',verse:'Verse',bridge:'Bridge',intro:'Intro',outro:'Outro',interlude:'Interlude',tag:'Tag',hook:'Hook'}
};
const keys=Object.keys(WORDS).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
const LABEL_RE=new RegExp('^[\\[(]?\\s*('+keys.join('|')+')(?:\\s*(\\d+))?\\s*(?:[\\])]\\s*[:.\\-–]?|[:.\\-–]|$)\\s*(.*)$','iu');
/* Dòng lệnh chèn slide (đứng 1 mình trên 1 dòng):
   title | tựa đề            → slide tựa đề của bài
   title: Tên Việt | Tên Anh → slide tựa đề tuỳ ý (VD: bài thứ 2 trong mashup)
   empty | trống             → slide trống (chỉ có nền, không chữ) */
const MARK_RE=/^[\[(]?\s*(title|tựa đề|empty|trống)\s*[\])]?\s*(?:[:\-–]\s*(.*))?$/iu;
const MARKS={'title':'title','tựa đề':'title','empty':'empty','trống':'empty'};
const CHORD=/^[A-G](?:#|b)?(?:maj|min|m|M|sus|dim|aug|add)?\d*(?:(?:sus|add|maj|b|#)\d+)*(?:\/[A-G](?:#|b)?)?$/;
function isChordLine(l){const t=l.replace(/[|()\-–]/g,' ').trim().split(/\s+/).filter(Boolean);return t.length>0&&t.every(x=>CHORD.test(x));}

/* Lời copy từ web hay có dòng trống giữa MỌI dòng. Nhận ra kiểu này khi phần lớn
   các khối (ngăn bởi dòng trống, không tính dòng chỉ có tên đoạn) chỉ có 1 dòng. */
function isSpaced(lines){
  let blocks=0,single=0,n=0;
  const end=()=>{if(n){blocks++;if(n===1)single++;}n=0;};
  for(const raw of lines){
    const l=raw.trim();
    if(!l){end();continue;}
    if(MARK_RE.test(l)) continue;
    const m=l.match(LABEL_RE);
    if(m&&!(m[3]||'').trim()) continue;
    n++;
  }
  end();
  return blocks>=4&&single/blocks>=.6;
}
/* Bỏ dòng trống đơn; 2+ dòng trống liền nhau vẫn là ranh giới đoạn */
function collapseSingleBlanks(lines){
  const out=[];
  for(let i=0;i<lines.length;i++){
    if(lines[i].trim()){out.push(lines[i]);continue;}
    let j=i;while(j<lines.length&&!lines[j].trim()) j++;
    if(j-i>=2) out.push('');
    i=j-1;
  }
  return out;
}
/* Tên đoạn hiển thị; 'both' = "Lời 1 · Verse 1" */
function labelName(kind,num,lang){
  const n=num?' '+num:'';
  if(lang==='both') return NAMES.vi[kind]===NAMES.en[kind]?NAMES.en[kind]+n:`${NAMES.vi[kind]}${n} · ${NAMES.en[kind]}${n}`;
  return (NAMES[lang]||NAMES.vi)[kind]+n;
}
/* Ghép đoạn tiếng Anh với đoạn tiếng Việt theo TÊN đoạn (Lời 1 / Phiên khúc 1 ↔ Verse 1, ĐK / Điệp khúc ↔ Chorus, Cầu nối ↔ Bridge…),
   không phụ thuộc thứ tự. Trả về mảng cùng độ dài với vi (phần tử null = không có lời tiếng Anh).
   - cùng loại + cùng số  → ghép thẳng
   - không ghi số         → đoạn cùng loại thứ k ↔ đoạn cùng loại thứ k; thiếu thì dùng đoạn đầu tiên của loại đó
                            (VD: "ĐK" lặp lại 3 lần, bên tiếng Anh chỉ ghi Chorus 1 lần)
   - đoạn không có tên    → ghép theo thứ tự giữa các đoạn không có tên
   - cả hai bên đều không có tên đoạn → ghép theo thứ tự như cũ */
function matchSections(vi,en){
  const named=a=>a.some(s=>s.kind);
  if(!named(vi)||!named(en)) return vi.map((s,i)=>en[i]||null);
  const byKind={},byKey={},plain=en.filter(s=>!s.kind);
  for(const s of en){if(!s.kind) continue;(byKind[s.kind]=byKind[s.kind]||[]).push(s);const k=s.kind+'#'+s.num;if(!byKey[k]) byKey[k]=s;}
  const seen={};let pi=0;
  return vi.map(s=>{
    if(!s.kind) return plain[pi++]||null;
    const occ=seen[s.kind]=(seen[s.kind]||0)+1,list=byKind[s.kind]||[];
    if(s.num){const c=list[occ-1];return byKey[s.kind+'#'+s.num]||(list.length===1?list[0]:c&&!c.num?c:null);}
    return list[occ-1]||list[0]||null;
  });
}
function parse(text,o){
  let lines=text.normalize('NFC').replace(/\r/g,'').split('\n');
  if(isSpaced(lines)) lines=collapseSingleBlanks(lines);
  const secs=[];let cur=null;
  const start=(label,kind,num)=>{cur={label,kind:kind||'',num:num||'',lines:[]};secs.push(cur);};
  for(const raw of lines){
    let l=raw.trim();
    if(!l){cur=null;continue;}
    const mk=l.match(MARK_RE);
    if(mk){secs.push({marker:MARKS[mk[1].toLowerCase()],text:(mk[2]||'').trim(),label:'',kind:'',num:'',lines:[]});cur=null;continue;}
    const m=l.match(LABEL_RE);
    if(m){
      const kind=WORDS[m[1].toLowerCase()];
      start(labelName(kind,m[2],o.labLang),kind,m[2]);
      l=(m[3]||'').trim();
      if(!l) continue;
    }
    if(o.chords){
      if(isChordLine(l)) continue;
      l=l.replace(/\[([^\]]+)\]/g,(s,c)=>CHORD.test(c.trim())?'':s).replace(/\s{2,}/g,' ').trim();
      if(!l) continue;
    }
    if(!cur) start('');
    cur.lines.push(l);
  }
  const first={};
  for(const s of secs){
    const k=s.label.toLowerCase();
    if(s.lines.length){ if(k&&!first[k]) first[k]=s.lines; }
    else if(k&&o.repeat&&first[k]){ s.lines=first[k].slice(); s.rep=true; }
  }
  return secs.filter(s=>s.marker||s.lines.length);
}
/* Màu theo loại đoạn: dark = cho nền tối, light = cho nền sáng */
const KIND_COLORS={
  chorus:['#FFC94D','#A86A00'],verse:['#7CC8FF','#1F6FB2'],pre:['#FF9F5A','#C25A12'],
  bridge:['#FF7EB6','#C2185B'],intro:['#7EE0A6','#1E8A55'],interlude:['#7EE0A6','#1E8A55'],
  outro:['#B8A6FF','#5B43C0'],tag:['#E3A6FF','#8A3FB8'],hook:['#E3A6FF','#8A3FB8']
};
function kindColor(kind,light){const c=KIND_COLORS[kind];return c?c[light?1:0]:null;}
function chunk(lines,n){
  if(!n||lines.length<=n) return [lines];
  const k=Math.ceil(lines.length/n),base=Math.floor(lines.length/k),extra=lines.length%k,out=[];
  let i=0;for(let j=0;j<k;j++){const sz=base+(j<extra?1:0);out.push(lines.slice(i,i+sz));i+=sz;}
  return out;
}
