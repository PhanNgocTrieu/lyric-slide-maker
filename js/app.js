/* Giao diện: tuỳ chọn, xem trước, trình chiếu */
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const state={slides:[],img:null,bg:null};
let dl=null;

/* ---------- Options ---------- */
function opts(){
  return{
    title:$('title').value.trim(),artist:$('artist').value.trim(),
    per:+$('per').value,repeat:$('repeat').checked,chords:$('chords').checked,
    titleSlide:$('titleSlide').checked,endBlank:$('endBlank').checked,showLabel:$('showLabel').checked,labLang:$('labLang').value,
    fontName:$('font').value,pos:$('pos').value,scale:+$('scale').value,
    bold:$('bold').checked,upper:$('upper').checked,shadow:$('shadow').checked,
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
  r.setProperty('--bgc',o.bgc);
  $('scaleVal').textContent=o.scale+'%';
  $('dimVal').textContent=o.dim+'%';
}

/* ---------- Background (canvas, shared by preview & pptx) ---------- */
function makeBg(){
  const o=opts(),c=document.createElement('canvas');c.width=1920;c.height=1080;
  const x=c.getContext('2d');
  if(o.grad){const g=x.createLinearGradient(0,0,1920,1080);g.addColorStop(0,o.bgc);g.addColorStop(1,o.bg2);x.fillStyle=g;}else x.fillStyle=o.bgc;
  x.fillRect(0,0,1920,1080);
  if(state.img){
    const im=state.img,r=Math.max(1920/im.naturalWidth,1080/im.naturalHeight),w=im.naturalWidth*r,h=im.naturalHeight*r;
    x.drawImage(im,(1920-w)/2,(1080-h)/2,w,h);
    x.fillStyle=`rgba(0,0,0,${o.dim/100})`;x.fillRect(0,0,1920,1080);
  }
  state.bg=c.toDataURL('image/jpeg',.88);
  document.documentElement.style.setProperty('--bgimg',`url("${state.bg}")`);
}

/* ---------- Build & fit ---------- */
const meas=$('meas'),measBox=meas.querySelector('.box'),measT=meas.querySelector('.t');
function inner(s,o){
  if(s.type==='blank') return '';
  if(s.type==='title') return `<span class="ln">${esc(o.title)}</span>${o.artist?`<span class="sub">${esc(o.artist)}</span>`:''}`;
  const lab=o.showLabel&&s.label?`<span class="sl">${esc(s.label)}</span>`:'';
  return lab+s.lines.map(l=>`<span class="ln">${esc(l)}</span>`).join('');
}
function fit(html,base,scale){
  measT.innerHTML=html;
  const bh=measBox.clientHeight;
  const ok=f=>{measT.style.fontSize=f+'px';return measT.scrollWidth<=measT.clientWidth+1&&measT.offsetHeight<=bh+1;};
  let hi=Math.round(base*scale/100),lo=12;
  if(ok(hi)) return hi;
  while(hi-lo>1){const m=(hi+lo)>>1;ok(m)?lo=m:hi=m;}
  return lo;
}
function slideNode(s,o){
  const d=document.createElement('div');
  d.className='slide'+(o.pos==='bottom'?' pos-bottom':'');
  if(s.type==='blank'){d.classList.add('blank');return d;}
  d.innerHTML=`<div class="box"><div class="t" style="font-size:${(s.fs/12.8).toFixed(3)}cqw">${s.html}</div></div>`;
  return d;
}
let renderId=0;
async function render(){
  const id=++renderId,o=opts();
  applyVars(o);
  try{await document.fonts.load(`${o.bold?700:500} 64px '${o.fontName}'`);}catch(e){}
  if(id!==renderId) return;
  const secs=parse($('lyrics').value,o),slides=[];
  if(o.titleSlide&&o.title) slides.push({type:'title'});
  for(const s of secs) for(const c of chunk(s.lines,o.per)) slides.push({type:'lyric',lines:c,label:s.label,rep:s.rep});
  if(o.endBlank&&slides.length) slides.push({type:'blank'});
  meas.className='slide'+(o.pos==='bottom'?' pos-bottom':'');
  for(const s of slides){
    s.html=inner(s,o);
    s.fs=s.type==='blank'?0:fit(s.html,s.type==='title'?(o.pos==='bottom'?64:100):84,o.scale);
  }
  state.slides=slides;
  const g=$('grid');g.innerHTML='';
  slides.forEach((s,i)=>{
    const t=document.createElement('div');t.className='thumb';
    t.innerHTML=`<span class="num">${i+1}</span>`+
      (s.type==='title'?'<span class="tag">TỰA ĐỀ</span>':s.type==='blank'?'<span class="tag">MÀN ĐEN</span>':s.label?`<span class="tag">${esc(s.label.toUpperCase())}${s.rep?' ↻':''}</span>`:'');
    t.appendChild(slideNode(s,o));
    t.onclick=()=>present(i);
    g.appendChild(t);
  });
  $('empty').hidden=slides.length>0;
  $('count').textContent=slides.length?`${slides.length} slide · bấm vào slide để trình chiếu từ đó`:'';
  save();
}

/* ---------- Persistence ---------- */
const FIELDS=['title','artist','link','lyrics','per','repeat','chords','titleSlide','endBlank','showLabel','labLang','font','pos','scale','bold','upper','shadow','bgc','bg2','fgc','grad','dim'];
function save(){
  try{const d={};FIELDS.forEach(f=>{const el=$(f);d[f]=el.type==='checkbox'?el.checked:el.value;});localStorage.setItem('lyricSlides.v1',JSON.stringify(d));}catch(e){}
}
function restore(){
  try{const d=JSON.parse(localStorage.getItem('lyricSlides.v1')||'null');if(!d) return;
    FIELDS.forEach(f=>{if(!(f in d)) return;const el=$(f);if(el.type==='checkbox') el.checked=d[f];else el.value=d[f];});}catch(e){}
}

/* ---------- Events ---------- */
let tmr;
const schedule=(bg)=>{clearTimeout(tmr);tmr=setTimeout(()=>{if(bg) makeBg();render();},bg?60:220);};
document.querySelectorAll('aside input, aside select, aside textarea').forEach(el=>{
  if(el.id==='bgFile'||el.id==='link') return;
  const bg=['bgc','bg2','grad','dim'].includes(el.id);
  el.addEventListener('input',()=>{if(['bgc','bg2','fgc'].includes(el.id)) markTheme();schedule(bg);});
});
$('link').addEventListener('input',()=>{updateLink();save();});
function updateLink(){const v=$('link').value.trim();const a=$('openLink');if(/^https?:\/\//i.test(v)){a.href=v;a.style.opacity=1;a.style.pointerEvents='';}else{a.href='#';a.style.opacity=.5;a.style.pointerEvents='none';}}
document.querySelectorAll('.theme').forEach(b=>b.onclick=()=>{
  $('bgc').value=b.dataset.bg;$('bg2').value=b.dataset.bg2;$('fgc').value=b.dataset.fg;$('grad').checked=b.dataset.grad==='1';
  markTheme();makeBg();render();
});
function markTheme(){
  document.querySelectorAll('.theme').forEach(b=>b.classList.toggle('on',b.dataset.bg===$('bgc').value&&b.dataset.fg===$('fgc').value&&(b.dataset.grad==='1')===$('grad').checked));
}
$('bgFile').onchange=e=>{
  const f=e.target.files[0];if(!f) return;
  const im=new Image();im.onload=()=>{state.img=im;makeBg();render();};im.onerror=()=>toast('Không đọc được ảnh này');
  im.src=URL.createObjectURL(f);
};
$('clearImg').onclick=()=>{state.img=null;$('bgFile').value='';makeBg();render();};

const EXAMPLE=`Phiên khúc 1:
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

Phiên khúc 2:
Khi đêm buông và gió lạnh ngoài hiên
Ngài là ngọn đèn soi sáng lối con đi
Dù lòng con có khi yếu đuối
Ngài vẫn nắm chặt tay con

ĐK`;
$('loadEx').onclick=e=>{
  e.preventDefault();
  if($('lyrics').value.trim()&&!$('lyrics').dataset.ex){toast('Ô lời bài hát đang có nội dung — xoá trước rồi bấm lại');return;}
  $('lyrics').value=EXAMPLE;$('lyrics').dataset.ex='1';
  if(!$('title').value) $('title').value='Bài hát ví dụ';
  render();
};
$('lyrics').addEventListener('input',()=>delete $('lyrics').dataset.ex);

/* ---------- Presenter ---------- */
const ov=$('ov'),stage=$('stage');let pi=0,hudT;
function present(i){
  if(!state.slides.length){toast('Chưa có slide nào');return;}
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
restore();updateLink();markTheme();makeBg();render();
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>render());
if(window.claude&&window.claude.use){window.claude.use('downloads').then(x=>{dl=x;}).catch(()=>{});}
