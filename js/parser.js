/* Tách lời bài hát thành các đoạn và chia slide */
const WORDS={
  'tiền điệp khúc':'pre','pre-chorus':'pre','pre chorus':'pre','prechorus':'pre',
  'điệp khúc':'chorus','đk':'chorus','dk':'chorus','chorus':'chorus','refrain':'chorus',
  'phiên khúc':'verse','pk':'verse','câu':'verse','verse':'verse',
  'cầu nối':'bridge','bridge':'bridge',
  'dạo đầu':'intro','intro':'intro',
  'đoạn kết':'outro','kết':'outro','outro':'outro','ending':'outro','coda':'outro',
  'gian tấu':'interlude','interlude':'interlude','tag':'tag','hook':'hook'
};
const NAMES={
  vi:{pre:'Tiền điệp khúc',chorus:'Điệp khúc',verse:'Phiên khúc',bridge:'Cầu nối',intro:'Dạo đầu',outro:'Kết',interlude:'Gian tấu',tag:'Tag',hook:'Hook'},
  en:{pre:'Pre-Chorus',chorus:'Chorus',verse:'Verse',bridge:'Bridge',intro:'Intro',outro:'Outro',interlude:'Interlude',tag:'Tag',hook:'Hook'}
};
const keys=Object.keys(WORDS).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
const LABEL_RE=new RegExp('^[\\[(]?\\s*('+keys.join('|')+')(?:\\s*(\\d+))?\\s*(?:[\\])]\\s*[:.\\-–]?|[:.\\-–]|$)\\s*(.*)$','iu');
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
function parse(text,o){
  let lines=text.normalize('NFC').replace(/\r/g,'').split('\n');
  if(isSpaced(lines)) lines=collapseSingleBlanks(lines);
  const secs=[];let cur=null;
  const start=label=>{cur={label,lines:[]};secs.push(cur);};
  for(const raw of lines){
    let l=raw.trim();
    if(!l){cur=null;continue;}
    const m=l.match(LABEL_RE);
    if(m){
      const label=(NAMES[o.labLang]||NAMES.vi)[WORDS[m[1].toLowerCase()]]+(m[2]?' '+m[2]:'');
      start(label);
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
  return secs.filter(s=>s.lines.length);
}
function chunk(lines,n){
  if(!n||lines.length<=n) return [lines];
  const k=Math.ceil(lines.length/n),base=Math.floor(lines.length/k),extra=lines.length%k,out=[];
  let i=0;for(let j=0;j<k;j++){const sz=base+(j<extra?1:0);out.push(lines.slice(i,i+sz));i+=sz;}
  return out;
}
