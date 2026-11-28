/* Giao diện: tuỳ chọn, xem trước, trình chiếu */
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* gimg: id ảnh nền đang dùng ('' = không ảnh)
   bgMode: 'static' (ảnh tĩnh) | 'dynamic' (GIF); sel nhớ ảnh đã chọn của từng chế độ */
const state={slides:[],gimg:'',bgMode:'static',sel:{static:'',dynamic:''}};
let dl=null;

/* ---------- Options ---------- */
/* Tên bài có thể nhiều dòng (mashup): bỏ dòng trống, khoảng trắng thừa */
const cleanTitle=v=>v.split('\n').map(l=>l.trim()).filter(Boolean).join('\n');
const titleOneLine=t=>t.split('\n').join(' + ');
function opts(){
  return{
    title:cleanTitle($('title').value),titleEn:cleanTitle($('titleEn').value),artist:$('artist').value.trim(),
    per:+$('per').value,repeat:$('repeat').checked,chords:$('chords').checked,
    titleSlide:$('titleSlide').checked,endBlank:$('endBlank').checked,showLabel:$('showLabel').checked,labLang:$('labLang').value,
    colorLyrics:$('colorLyrics').checked,
    fontName:$('font').value,pos:$('pos').value,scale:+$('scale').value,
    bold:$('bold').checked,upper:$('upper').checked,shadow:$('shadow').checked,sameSize:$('sameSize').checked,fgEn:$('fgEn').value,
    bgc:$('bgc').value,bg2:$('bg2').value,fg:$('fgc').value,grad:$('grad').checked,dim:+$('dim').value
  };
}
function applyVars(o){
  const r=document.documentElement.style;
  r.setProperty('--fg',o.fg);
  r.setProperty('--font',`'${o.fontName}'`);
  r.setProperty('--weight',o.bold?700:500);
  r.setProperty('--tt',o.upper?'uppercase':'none');
  r.setProperty('--shadow',o.shadow?'0 .25cqw 1.2cqw rgba(0,0,0,.65)':'none');
  $('scaleVal').textContent=o.scale+'%';
  $('dimVal').textContent=o.dim+'%';
}

/* ---------- Ảnh nền (ảnh có sẵn 'p:<id>', ảnh tải lên/dán 'u<n>') ----------
   Lưu dạng data URI để canvas và .pptx đọc được cả khi mở bằng file:// */
const IMGS=new Map();let upN=0;
const isGif=src=>/^data:image\/gif/i.test(src);
function regImg(id,src){if(!IMGS.has(id)) IMGS.set(id,{src,gif:isGif(src)});return IMGS.get(id);}
function loadImg(id){
  const r=IMGS.get(id);if(!r) return Promise.reject(new Error('no image'));
  if(!r.p){r.p=new Promise((res,rej)=>{const im=new Image();im.onload=()=>{r.el=im;res(im);};im.onerror=rej;im.src=r.src;});r.p.catch(()=>{});}
  return r.p;
}
const readUrl=blob=>new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(f.result);f.onerror=rej;f.readAsDataURL(blob);});
async function addUpload(blob){
  const id='u'+(++upN);regImg(id,await readUrl(blob));
  try{await loadImg(id);}catch(e){IMGS.delete(id);throw e;}
  return id;
}

/* ---------- Nền (canvas, dùng chung cho xem trước, trình chiếu & pptx) ----------
   spec = {bgc,bg2,grad,dim,img,fg,fgEn} lấy từ ô tuỳ chọn.
   Ảnh tĩnh: vẽ hết (màu + ảnh + làm tối) vào 1 ảnh JPEG.
   GIF: JPEG chỉ có màu nền; GIF là lớp riêng phía trên (để còn chuyển động) + lớp làm tối. */
function globalSpec(o){return{bgc:o.bgc,bg2:o.bg2,grad:o.grad,dim:o.dim,img:state.gimg,fg:o.fg,fgEn:o.fgEn};}
const bgCache=new Map();let bgN=0,bgRulesKey='';
function bgOf(sp){
  const im=sp.img&&IMGS.get(sp.img),ok=!!(im&&im.el);
  const key=[sp.bgc,sp.grad?sp.bg2:'',ok?sp.img:'',ok?sp.dim:''].join('|');
  let b=bgCache.get(key);if(b) return b;
  const c=document.createElement('canvas');c.width=1920;c.height=1080;
  const x=c.getContext('2d');
  if(sp.grad){const g=x.createLinearGradient(0,0,1920,1080);g.addColorStop(0,sp.bgc);g.addColorStop(1,sp.bg2);x.fillStyle=g;}else x.fillStyle=sp.bgc;
  x.fillRect(0,0,1920,1080);
  if(ok&&!im.gif){
    const e=im.el,r=Math.max(1920/e.naturalWidth,1080/e.naturalHeight),w=e.naturalWidth*r,h=e.naturalHeight*r;
    x.drawImage(e,(1920-w)/2,(1080-h)/2,w,h);
    x.fillStyle=`rgba(0,0,0,${sp.dim/100})`;x.fillRect(0,0,1920,1080);
  }
  const lum=h=>{const n=parseInt(h.slice(1),16);return(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))/255;};
  b={key,cls:'bg'+(++bgN),jpg:c.toDataURL('image/jpeg',.88),gif:ok&&im.gif?im.src:null,gw:ok?im.el.naturalWidth:0,gh:ok?im.el.naturalHeight:0,
     dim:ok?sp.dim:0,light:ok&&sp.dim>=25?false:(sp.grad?(lum(sp.bgc)+lum(sp.bg2))/2:lum(sp.bgc))>.55};
  bgCache.set(key,b);return b;
}
function bgCss(b){
  const L=[];
  if(b.gif){if(b.dim) L.push(`linear-gradient(rgba(0,0,0,${b.dim/100}),rgba(0,0,0,${b.dim/100}))`);L.push(`url("${b.gif}") center/cover no-repeat`);}
  L.push(`url("${b.jpg}") center/cover no-repeat #000`);
  return `.slide.${b.cls}{background:${L.join(',')}}`;
}
/* Mỗi nền 1 class CSS (data URI chỉ nằm 1 chỗ dù nhiều slide dùng chung); bỏ nền không còn dùng */
function syncBgRules(used){
  for(const [k,b] of bgCache) if(!used.has(b)) bgCache.delete(k);
  const key=[...used].map(b=>b.cls).sort().join();
  if(key===bgRulesKey) return;
  bgRulesKey=key;$('bgRules').textContent=[...used].map(bgCss).join('\n');
}

/* ---------- Layout (dùng chung cho xem trước, trình chiếu và .pptx) ----------
   Mọi vị trí tính theo % chiều cao slide. boxes: [top, bottom, căn dọc c|e|s] */
function layout(o,bi,lab){
  let r0,r1,lb=null;
  if(o.pos==='bottom'){r0=bi?54:64;r1=bi?96:95;if(lab) lb=[r0-6.5,r0-1];}
  else{r0=lab?12:8;r1=bi&&lab?88:92;if(lab) lb=[3.5,10];}
  if(!bi) return{boxes:[[r0,r1,'c']],lb};
  const m=(r0+r1)/2,g=2.2;
  return{boxes:[[r0,m-g,'e'],[m+g,r1,'s']],lb,div:m};
}

/* ---------- Build & fit ---------- */
const meas=$('meas'),measBox=meas.querySelector('.box'),measT=meas.querySelector('.t');
const linesHtml=ls=>ls.map(l=>`<span class="ln">${esc(l)}</span>`).join('');
/* Tựa đề: có tên tiếng Anh thì song ngữ (tên Việt nửa trên, tên Anh + tác giả nửa dưới) */
function titleParts(t){
  const sub=t.artist?`<span class="sub">${esc(t.artist)}</span>`:'';
  const vi=linesHtml(t.title.split('\n'));
  return t.titleEn?[vi,linesHtml(t.titleEn.split('\n'))+sub]:[vi+sub];
}
/* Nội dung slide tựa đề: mặc định = tên bài; dòng "title: A | B" = tựa đề tuỳ ý (A tiếng Việt, B tiếng Anh) */
function titleOf(o,text){
  if(!text) return{title:o.title,titleEn:o.titleEn,artist:o.artist};
  const [vi,en]=text.split('|').map(x=>x.trim());
  return vi?{title:vi,titleEn:en||'',artist:''}:{title:en||'',titleEn:'',artist:''};
}
function fit(html,base,scale,box){
  measBox.style.top=box[0]+'%';measBox.style.bottom=(100-box[1])+'%';
  measT.innerHTML=html;
  const bh=measBox.clientHeight,top=Math.round(base*scale/100);
  const ok=f=>{measT.style.fontSize=f+'px';return measT.scrollWidth<=measT.clientWidth+1&&measT.offsetHeight<=bh+1;};
  const search=()=>{let hi=top,lo=12;if(ok(hi)) return hi;while(hi-lo>1){const m=(hi+lo)>>1;ok(m)?lo=m:hi=m;}return lo;};
  // Ưu tiên giữ mỗi câu trên 1 dòng; chỉ cho xuống dòng khi chữ sẽ quá nhỏ
  measT.classList.add('nw');const n=search();measT.classList.remove('nw');
  fit.nw=n>=Math.min(top,44);
  return fit.nw?n:search();
}
function slideNode(s,o){
  const d=document.createElement('div');
  d.className='slide';
  if(s.type==='blank'){d.classList.add('blank');return d;}
  if(s.bg) d.classList.add(s.bg.cls);
  if(s.sp) d.style.setProperty('--fg',s.sp.fg);
  if(s.type==='empty') return d;
  const L=s.lay,cq=px=>`font-size:${(px/12.8).toFixed(3)}cqw`,col=s.lyricColor?`;color:${s.lyricColor}`:'';
  const sty=s.bi?[cq(s.fs)+col,cq(s.fsEn)+`;color:${s.sp.fgEn}`]:[cq(s.fs)+col];
  const parts=s.type==='title'?titleParts(s.t):s.bi?[linesHtml(s.lines),linesHtml(s.en)]:[linesHtml(s.lines)];
  let h='';
  if(L.lb) h+=`<div class="sl" style="top:${L.lb[0]}%;bottom:${100-L.lb[1]}%;color:${s.color||'var(--fg)'}">${esc(s.label)}</div>`;
  L.boxes.forEach((b,i)=>{h+=`<div class="box al-${b[2]}" style="top:${b[0]}%;bottom:${100-b[1]}%"><div class="t${s.nw?' nw':''}" style="${sty[i]}">${parts[i]}</div></div>`;});
  if(L.div!=null) h+=`<div class="dv" style="top:${L.div}%"></div>`;
  d.innerHTML=h;
  return d;
}
/* Ghép lời tiếng Anh vào từng slide: đoạn thứ i ↔ đoạn thứ i; trong đoạn, chia dòng theo tỉ lệ */
function buildSlides(o){
  const vi=parse($('lyrics').value,o),enText=$('lyricsEn').value,enAll=enText.trim()?parse(enText,o):[];
  const lyr=vi.filter(s=>!s.marker),en=enAll.filter(s=>!s.marker),pairOf=new Map(),slides=[];
  // Mashup: dòng "title" chia lời thành từng bài. Nếu 2 bên có cùng số bài thì ghép đoạn trong phạm vi từng bài
  // (Verse 1 của bài 2 ↔ Verse 1 của bài 2); không thì ghép trên toàn bộ lời.
  const songs=a=>{const out=[[]];for(const x of a){if(x.marker==='title') out.push([]);else if(!x.marker) out[out.length-1].push(x);}return out.filter(g=>g.length);};
  const vs=songs(vi),es=songs(enAll);
  const groups=vs.length>1&&vs.length===es.length?vs.map((g,i)=>[g,es[i]]):[[lyr,en]];
  for(const [g,e] of groups){const p=matchSections(g,e);g.forEach((x,i)=>pairOf.set(x,p[i]));}
  // Đoạn lặp lại (VD "ĐK" ghi lại ở bài 2) chưa có lời Anh → dùng lời Anh của đoạn gốc cùng tên
  for(const x of lyr) if(x.rep&&!pairOf.get(x)){const src=lyr.find(y=>y.label===x.label&&pairOf.get(y));if(src) pairOf.set(x,pairOf.get(src));}
  const used=new Set(pairOf.values());
  // Tựa đề tự động ở đầu — bỏ qua nếu lời đã bắt đầu bằng dòng "title"
  if(o.titleSlide&&o.title&&!(vi[0]&&vi[0].marker==='title')) slides.push({type:'title',t:titleOf(o)});
  vi.forEach((s,si)=>{
    if(s.marker==='empty'){slides.push({type:'empty'});return;}
    if(s.marker==='title'){const t=titleOf(o,s.text);if(t.title||t.titleEn) slides.push({type:'title',t});return;}
    const e=pairOf.get(s),vN=s.lines.length;let a=0;
    for(const c of chunk(s.lines,o.per)){
      const b=a+c.length;
      const el=e?e.lines.slice(Math.round(a*e.lines.length/vN),Math.round(b*e.lines.length/vN)):[];
      slides.push({type:'lyric',lines:c,en:el,label:s.label,kind:s.kind,rep:s.rep,si});
      a=b;
    }
  });
  if(o.endBlank&&slides.length) slides.push({type:'blank'});
  const hint=$('biHint');
  const miss=en.length?[...new Set(lyr.filter(s=>!pairOf.get(s)).map(s=>s.label||t('unnamed')))]:[];
  const unused=en.filter(e=>!used.has(e)).map(e=>e.label||t('unnamed'));
  if(miss.length||unused.length){
    hint.textContent='⚠ '+[miss.length?t('biMissing',{x:miss.join(', ')}):'',unused.length?t('biUnused',{x:unused.join(', ')}):''].filter(Boolean).join(' ')+' '+t('biFix');
    hint.style.color='var(--acc-txt)';
  }
  else{hint.textContent=t('biHint');hint.style.color='';}
  return slides;
}
const EN_DIFF=2; // tiếng Anh nhỏ hơn ~2px để ô tiếng Anh không bị tràn sau khi làm tròn pt
let renderId=0;
async function render(){
  const id=++renderId,o=opts();
  applyVars(o);
  try{await document.fonts.load(`${o.bold?700:500} 64px '${o.fontName}'`);}catch(e){}
  // Nạp trước ảnh nền
  const g0=globalSpec(o);
  if(g0.img&&IMGS.has(g0.img)) await loadImg(g0.img).catch(()=>{});
  if(id!==renderId) return;
  const slides=buildSlides(o),used=new Set();
  slides.forEach(s=>{if(s.type!=='blank'){s.sp=g0;s.bg=bgOf(g0);used.add(s.bg);}});
  syncBgRules(used);
  for(const s of slides){
    if(s.type==='blank'||s.type==='empty'){s.fs=0;continue;}
    const light=s.bg.light;
    if(s.type==='title'){
      const tp=titleParts(s.t),base=o.pos==='bottom'?64:100;
      s.bi=tp.length>1;s.lay=layout(o,s.bi,false);
      s.fs=fit(tp[0],base,o.scale,s.lay.boxes[0]);
      if(s.bi) s.fs=Math.min(s.fs,fit(tp[1],base,o.scale,s.lay.boxes[1])+EN_DIFF);
      continue;
    }
    s.bi=s.en.length>0;
    s.lay=layout(o,s.bi,o.showLabel&&!!s.label);
    s.color=kindColor(s.kind,light);
    s.lyricColor=o.colorLyrics?s.color:null;
    s.fs=fit(linesHtml(s.lines),84,o.scale,s.lay.boxes[0]);s.nw=fit.nw;
    if(s.bi){s.fs=Math.min(s.fs,fit(linesHtml(s.en),84,o.scale,s.lay.boxes[1])+EN_DIFF);s.nw=s.nw&&fit.nw;}
  }
  // Cỡ chữ đồng đều: mọi slide lời dùng chung cỡ nhỏ nhất (slide dài nhất quyết định)
  const ly=slides.filter(s=>s.type==='lyric');
  if(o.sameSize&&ly.length){const f=Math.min(...ly.map(s=>s.fs)),nw=ly.every(s=>s.nw);ly.forEach(s=>{s.fs=f;s.nw=nw;});}
  // Tiếng Anh nhỏ hơn tiếng Việt 2pt (trong PowerPoint: pt = px × 0.75)
  for(const s of slides) if(s.bi) s.fsEn=Math.max(12,(Math.round(s.fs*.75)-2)/.75);
  state.slides=slides;
  const g=$('grid');g.innerHTML='';
  slides.forEach((s,i)=>{
    const th=document.createElement('div');th.className='thumb';
    const c=kindColor(s.kind,false);
    if(c){th.style.setProperty('--sc',c);th.style.setProperty('--sct','#141414');}
    th.innerHTML=`<span class="num">${i+1}</span>`+
      (s.type==='title'?`<span class="tag">${t('tagTitle')}</span>`:s.type==='blank'?`<span class="tag">${t('tagBlank')}</span>`:s.type==='empty'?`<span class="tag">${t('tagEmpty')}</span>`:s.label?`<span class="tag">${esc(s.label.toUpperCase())}${s.rep?' ↻':''}</span>`:'');
    th.appendChild(slideNode(s,o));
    th.onclick=()=>present(i);
    g.appendChild(th);
  });
  $('empty').hidden=slides.length>0;
  $('count').textContent=slides.length?t('count',{n:slides.length}):'';
  save();
}

/* ---------- Persistence ---------- */
const FIELDS=['title','titleEn','artist','link','lyrics','lyricsEn','colorLyrics','per','repeat','chords','titleSlide','endBlank','showLabel','labLang','font','pos','scale','bold','upper','shadow','sameSize','bgc','bg2','fgc','fgEn','grad','dim'];
function save(){
  // Ảnh tự tải lên/dán không được lưu (quá lớn cho localStorage) — chỉ nhớ ảnh có sẵn
  const keep=id=>id&&id.startsWith('p:')?id.slice(2):'';
  try{const d={};FIELDS.forEach(f=>{const el=$(f);d[f]=el.type==='checkbox'?el.checked:el.value;});
    state.sel[state.bgMode]=state.gimg;
    d.bgMode=state.bgMode;d.bgStatic=keep(state.sel.static);d.bgDynamic=keep(state.sel.dynamic);
    localStorage.setItem('lyricSlides.v1',JSON.stringify(d));}catch(e){}
}
function restore(){
  try{const d=JSON.parse(localStorage.getItem('lyricSlides.v1')||'null');if(!d) return;
    FIELDS.forEach(f=>{if(!(f in d)) return;const el=$(f);if(el.type==='checkbox') el.checked=d[f];else el.value=d[f];});
    const ok=(id,gif)=>id&&IMGS.has('p:'+id)&&IMGS.get('p:'+id).gif===gif?'p:'+id:'';
    if(d.bgPreset){const g=ok(d.bgPreset,true);if(g){d.bgDynamic=d.bgPreset;d.bgMode='dynamic';}else d.bgStatic=d.bgPreset;} // bản lưu cũ
    state.sel={static:ok(d.bgStatic,false),dynamic:ok(d.bgDynamic,true)};
    state.bgMode=d.bgMode==='dynamic'?'dynamic':'static';
    state.gimg=state.sel[state.bgMode];
  }catch(e){}
}

/* ---------- Events ---------- */
let tmr;
const schedule=(bg)=>{clearTimeout(tmr);tmr=setTimeout(render,bg?60:220);};
document.querySelectorAll('aside input, aside select, aside textarea').forEach(el=>{
  if(el.id==='bgFile'||el.id==='link') return;
  const bg=['bgc','bg2','grad','dim'].includes(el.id);
  el.addEventListener('input',()=>{if(['bgc','bg2','fgc'].includes(el.id)) markTheme();schedule(bg);});
});
$('link').addEventListener('input',()=>{updateLink();save();});
function updateLink(){const v=$('link').value.trim();const a=$('openLink');if(/^https?:\/\//i.test(v)){a.href=v;a.style.opacity=1;a.style.pointerEvents='';}else{a.href='#';a.style.opacity=.5;a.style.pointerEvents='none';}}
document.querySelectorAll('.theme').forEach(b=>b.onclick=()=>{
  $('bgc').value=b.dataset.bg;$('bg2').value=b.dataset.bg2;$('fgc').value=b.dataset.fg;if(b.dataset.fgen) $('fgEn').value=b.dataset.fgen;$('grad').checked=b.dataset.grad==='1';
  markTheme();render();
});
function markTheme(){
  document.querySelectorAll('#themes .theme').forEach(b=>b.classList.toggle('on',b.dataset.bg===$('bgc').value&&b.dataset.fg===$('fgc').value&&(b.dataset.grad==='1')===$('grad').checked));
}
/* Ảnh nền có sẵn (js/backgrounds.js, sinh từ assets/images/ + assets/gifs/ bằng tools/build-backgrounds.py) */
const BGS=typeof BACKGROUNDS!=='undefined'?BACKGROUNDS:[];
BGS.forEach(b=>regImg('p:'+b.id,b.src));
function presetBtn(b,onclick){
  const el=document.createElement('button');el.className='preset'+(isGif(b.src)?' gif':'');el.dataset.img='p:'+b.id;el.title=b.name;
  el.style.backgroundImage=`url("${b.thumb}")`;el.onclick=onclick;
  return el;
}
function markPreset(){document.querySelectorAll('#presets .preset').forEach(b=>b.classList.toggle('on',b.dataset.img===state.gimg));}
function pickPreset(id){state.gimg='p:'+id;$('bgFile').value='';markPreset();render();}
BGS.forEach(b=>$('presets').appendChild(presetBtn(b,()=>state.gimg==='p:'+b.id?clearImg():pickPreset(b.id))));
function clearImg(){state.gimg='';$('bgFile').value='';markPreset();render();}
/* Chế độ ảnh nền: Tĩnh = chỉ ảnh thường (assets/images), Động = chỉ GIF (assets/gifs).
   Mỗi chế độ nhớ ảnh đã chọn riêng, đổi qua lại không mất lựa chọn. */
const ACCEPT={static:'.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp',dynamic:'.gif,image/gif'};
function syncBgMode(){
  const dyn=state.bgMode==='dynamic';
  document.querySelectorAll('#bgMode button').forEach(b=>{const on=b.dataset.mode===state.bgMode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
  let n=0;
  document.querySelectorAll('#presets .preset').forEach(b=>{const show=b.classList.contains('gif')===dyn;b.hidden=!show;n+=show;});
  $('presetsWrap').hidden=!n;
  $('presetsLbl').textContent=t(dyn?'presetsDynamic':'presetsStatic');
  $('upLbl').textContent=t(dyn?'upDynamic':'upStatic');
  $('upHint').innerHTML=t(dyn?'hintUpDynamic':'hintUpStatic');
  $('bgFile').accept=ACCEPT[state.bgMode];
  $('pasteImg').hidden=dyn; // clipboard hầu như không giữ GIF động
  markPreset();
}
function setBgMode(m){
  if(m===state.bgMode) return;
  state.sel[state.bgMode]=state.gimg;state.bgMode=m;state.gimg=state.sel[m];
  $('bgFile').value='';syncBgMode();render();
}
document.querySelectorAll('#bgMode button').forEach(b=>b.onclick=()=>setBgMode(b.dataset.mode));
const blobIsGif=b=>b.type==='image/gif'||/\.gif$/i.test(b.name||'');
async function setBgImage(blob,msg){
  if(blobIsGif(blob)!==(state.bgMode==='dynamic')){$('bgFile').value='';toast(t(state.bgMode==='dynamic'?'needGif':'needStatic'));return;}
  try{state.gimg=await addUpload(blob);markPreset();render();if(msg) toast(msg);}
  catch(e){toast(t('badImg'));}
}
$('bgFile').onchange=e=>{const f=e.target.files[0];if(f) setBgImage(f);};
$('clearImg').onclick=clearImg;
/* Dán ảnh nền từ clipboard: Ctrl+V ở bất kỳ đâu, hoặc nút "Dán ảnh" */
document.addEventListener('paste',e=>{
  const it=[...(e.clipboardData&&e.clipboardData.items||[])].find(i=>i.kind==='file'&&i.type.startsWith('image/'));
  if(!it) return;
  e.preventDefault();$('bgFile').value='';
  setBgImage(it.getAsFile(),t('pasted'));
});
async function readClipboardImage(){
  try{
    if(!navigator.clipboard||!navigator.clipboard.read) throw 0;
    for(const item of await navigator.clipboard.read()){
      const type=item.types.find(t=>t.startsWith('image/'));
      if(type) return await item.getType(type);
    }
    toast(t('clipNoImg'));
  }catch(e){toast(t('clipDenied'));}
  return null;
}
$('pasteImg').onclick=async()=>{const b=await readClipboardImage();if(b){$('bgFile').value='';setBgImage(b,t('pasted'));}};


const EXAMPLE=`Lời 1:
Sáng nay con thức dậy giữa ánh bình minh
Lòng con muốn hát lên khúc ca chân thành
Dù đường xa còn bao nhiêu gian khó
Ngài vẫn luôn bước đi cùng con

C        G         Am       F
ĐK:
Con sẽ hát, con sẽ hát
Tình yêu Ngài như biển rộng sông dài
Con sẽ hát, con sẽ hát
Ngày hôm nay và mãi mãi về sau

Lời 2:
Khi đêm buông và gió lạnh ngoài hiên
Ngài là ngọn đèn soi sáng lối con đi
Dù lòng con có khi yếu đuối
Ngài vẫn nắm chặt tay con

ĐK`;
const EXAMPLE_EN=`Verse 1:
This morning I awake in the light of dawn
My heart longs to sing a song so true
Though the road ahead is long and hard
You are always walking with me

Chorus:
I will sing, I will sing
Your love is wide as the sea and rivers long
I will sing, I will sing
Today and forevermore

Verse 2:
When the night falls and the cold wind blows
You're the lamp that lights the path I walk
Though my heart at times grows weak
You still hold my hand so tight

Chorus`;
$('loadEx').onclick=e=>{
  e.preventDefault();
  if($('lyrics').value.trim()&&!$('lyrics').dataset.ex){toast(t('exBusy'));return;}
  $('lyrics').value=EXAMPLE;$('lyrics').dataset.ex='1';
  if(!$('lyricsEn').value.trim()) $('lyricsEn').value=EXAMPLE_EN;
  if(!$('title').value) $('title').value='Bài hát ví dụ';
  if(!$('titleEn').value) $('titleEn').value='Example Song';
  growTitles();
  render();
};
$('lyrics').addEventListener('input',()=>delete $('lyrics').dataset.ex);

/* ---------- Presenter ---------- */
const ov=$('ov'),stage=$('stage');let pi=0,hudT;
function present(i){
  if(!state.slides.length){toast(t('noSlides'));return;}
  pi=i||0;ov.hidden=false;ov.classList.remove('black');showP();hud();
  try{const p=ov.requestFullscreen&&ov.requestFullscreen();if(p&&p.catch)p.catch(()=>{});}catch(e){}
}
function showP(){const o=opts();stage.innerHTML='';stage.appendChild(slideNode(state.slides[pi],o));$('pCtr').textContent=`${pi+1} / ${state.slides.length}`;}
function go(d){ov.classList.remove('black');const n=Math.max(0,Math.min(state.slides.length-1,pi+d));if(n!==pi){pi=n;showP();}}
function closeP(){ov.hidden=true;try{if(document.fullscreenElement){const p=document.exitFullscreen();if(p&&p.catch)p.catch(()=>{});}}catch(e){}}
function hud(){ov.classList.add('hud-on');clearTimeout(hudT);hudT=setTimeout(()=>ov.classList.remove('hud-on'),2200);}
$('btnPresent').onclick=()=>present(0);
$('pPrev').onclick=e=>{e.stopPropagation();go(-1);hud();};
$('pNext').onclick=e=>{e.stopPropagation();go(1);hud();};
$('pBlack').onclick=e=>{e.stopPropagation();ov.classList.toggle('black');};
$('pClose').onclick=e=>{e.stopPropagation();closeP();};
ov.addEventListener('mousemove',hud);
ov.addEventListener('click',e=>{if(e.target.closest('.hud'))return;go(e.clientX<window.innerWidth/3?-1:1);});
let tx=null;
ov.addEventListener('touchstart',e=>{tx=e.touches[0].clientX;},{passive:true});
ov.addEventListener('touchend',e=>{if(tx==null)return;const dx=e.changedTouches[0].clientX-tx;tx=null;if(Math.abs(dx)>40){e.preventDefault();go(dx<0?1:-1);}});
document.addEventListener('keydown',e=>{
  if(ov.hidden) return;
  const k=e.key;
  if(['ArrowRight','ArrowDown','PageDown',' ','Enter'].includes(k)){e.preventDefault();go(1);}
  else if(['ArrowLeft','ArrowUp','PageUp','Backspace'].includes(k)){e.preventDefault();go(-1);}
  else if(k==='Home'){pi=0;showP();}
  else if(k==='End'){pi=state.slides.length-1;showP();}
  else if(k==='b'||k==='B'||k==='.'){ov.classList.toggle('black');}
  else if(k==='Escape'){closeP();}
});
document.addEventListener('fullscreenchange',()=>{ /* Esc in fullscreen exits fullscreen only; second Esc closes */ });

$('btnPptx').onclick=exportPptx;

/* ---------- Toast ---------- */
let toastT;
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2600);}

/* ---------- Init ---------- */
document.querySelector('.lbl-short').style.display='none';
if(matchMedia('(max-width:860px)').matches) document.querySelector('.lbl-short').style.display='';
/* Ô tên bài tự giãn theo số dòng */
const growTitles=()=>['title','titleEn'].forEach(id=>{const el=$(id);el.style.height='auto';el.style.height=el.scrollHeight+2+'px';});
['title','titleEn'].forEach(id=>$(id).addEventListener('input',growTitles));
/* ---------- Thanh kéo: đổi độ rộng phần chỉnh sửa / xem trước ---------- */
(function(){
  const split=$('split'),app=$('app'),KEY='lyricSlides.sideW',DEF=400,MIN=300,MIN_MAIN=280;
  const clamp=w=>Math.round(Math.max(MIN,Math.min(w,window.innerWidth-MIN_MAIN)));
  let cur=DEF;
  const set=(w,keep)=>{cur=clamp(w);app.style.setProperty('--side-w',cur+'px');split.setAttribute('aria-valuenow',cur);if(keep) try{localStorage.setItem(KEY,cur);}catch(e){}};
  try{const v=+localStorage.getItem(KEY);if(v) set(v);}catch(e){}
  split.addEventListener('pointerdown',e=>{
    e.preventDefault();try{split.setPointerCapture(e.pointerId);}catch(_){}
    const x0=e.clientX,w0=cur;split.classList.add('drag');document.body.classList.add('resizing');
    const move=ev=>set(w0+ev.clientX-x0);
    const up=()=>{split.removeEventListener('pointermove',move);split.classList.remove('drag');document.body.classList.remove('resizing');set(cur,true);};
    split.addEventListener('pointermove',move);
    split.addEventListener('pointerup',up,{once:true});split.addEventListener('pointercancel',up,{once:true});
  });
  // Nhấp đúp: chuyển giữa độ rộng mặc định và chế độ chỉnh sửa rộng (~60% màn hình)
  split.addEventListener('dblclick',()=>set(cur>DEF+40?DEF:window.innerWidth*.6,true));
  split.addEventListener('keydown',e=>{
    const d={ArrowLeft:-24,ArrowRight:24}[e.key];
    if(d){e.preventDefault();set(cur+(e.shiftKey?d*4:d),true);}
    else if(e.key==='Home'){e.preventDefault();set(MIN,true);}
    else if(e.key==='End'){e.preventDefault();set(window.innerWidth,true);}
  });
  window.addEventListener('resize',()=>set(cur));
})();

/* Ngôn ngữ giao diện & chế độ sáng / tối (js/i18n.js) */
document.querySelectorAll('#uiLang button').forEach(b=>b.onclick=()=>setLang(b.dataset.lang));
$('uiTheme').onclick=toggleUiTheme;
document.addEventListener('langchange',()=>{syncBgMode();render();});

applyI18n();restore();syncBgMode();growTitles();updateLink();markTheme();render();
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>render());
if(window.claude&&window.claude.use){window.claude.use('downloads').then(x=>{dl=x;}).catch(()=>{});}
