/* Xuất file PowerPoint bằng PptxGenJS (tải từ CDN khi cần) */
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s);});}
async function loadPptx(){
  if(window.PptxGenJS) return;
  for(const src of['https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js','https://unpkg.com/pptxgenjs@3.12.0/dist/pptxgen.bundle.js']){
    try{await loadScript(src);if(window.PptxGenJS) return;}catch(e){}
  }
  throw new Error('Không tải được thư viện PowerPoint');
}
async function exportPptx(){
  const o=opts(),slides=state.slides;
  if(!slides.length){toast('Chưa có slide nào');return;}
  const b=$('btnPptx');b.disabled=true;
  try{
    await loadPptx();
    const p=new PptxGenJS();p.layout='LAYOUT_WIDE';p.title=titleOneLine(o.title)||'Lời bài hát';
    const W=13.333,H=7.5,hex=c=>c.replace('#',''),up=t=>o.upper?t.toLocaleUpperCase('vi'):t;
    const shadow=o.shadow?{type:'outer',blur:8,offset:2,angle:90,color:'000000',opacity:.6}:null;
    const VALIGN={c:'middle',e:'bottom',s:'top'},Y=pc=>H*pc/100;
    // Section của PowerPoint (thanh bên trái / Slide Sorter): mỗi đoạn một section, tên không trùng
    const SEC=o.labLang==='vi'?{title:'Tựa đề',end:'Kết thúc',none:'Đoạn'}:{title:'Title',end:'End',none:'Lyrics'};
    const used={};let lastSi=null,secName=null;
    const newSec=name=>{used[name]=(used[name]||0)+1;secName=used[name]>1?`${name} (${used[name]})`:name;p.addSection({title:secName});};
    for(const s of slides){
      if(s.type==='title') newSec(SEC.title);
      else if(s.type==='blank') newSec(SEC.end);
      else if(s.type==='empty'){if(!secName) newSec(SEC.none);}
      else if(s.si!==lastSi){newSec(s.label||SEC.none);lastSi=s.si;}
      const sl=p.addSlide({sectionTitle:secName});
      if(s.type==='blank'){sl.background={color:'000000'};continue;}
      // Nền: ảnh JPEG (màu + ảnh tĩnh). GIF = ảnh phủ kín slide (PowerPoint chạy chuyển động khi trình chiếu) + lớp làm tối
      const B=s.bg,fg=hex(s.sp.fg);
      sl.background={data:B.jpg.replace(/^data:/,'')};
      if(B.gif){
        sl.addImage({data:B.gif.replace(/^data:/,''),x:0,y:0,w:W,h:W*B.gh/B.gw,sizing:{type:'cover',w:W,h:H},altText:'Ảnh nền'});
        if(B.dim) sl.addShape(p.ShapeType.rect,{x:0,y:0,w:W,h:H,fill:{color:'000000',transparency:100-B.dim},line:{type:'none'}});
      }
      if(s.type==='empty') continue;
      const pt=Math.max(8,Math.round(s.fs*.75)),L=s.lay;
      const base={x:W*.07,w:W*.86,align:'center',fontFace:o.fontName,fontSize:pt,color:s.lyricColor?hex(s.lyricColor):fg,bold:o.bold,margin:0,lineSpacingMultiple:1.1,fit:'shrink'};
      if(shadow) base.shadow=shadow;
      const lines=ls=>ls.map((l,i)=>({text:up(l),options:{breakLine:i<ls.length-1}}));
      let blocks;
      if(s.type==='title'){
        // Tên nhiều dòng (mashup) → mỗi dòng 1 đoạn văn
        const runsOf=t=>t.split('\n').map(l=>({text:up(l),options:{breakLine:true}}));
        const t=s.t,vi=runsOf(t.title),last=s.bi?runsOf(t.titleEn):vi;
        if(t.artist) last.push({text:t.artist,options:{fontSize:Math.round(pt*.45),bold:false}});
        else last[last.length-1].options.breakLine=false;
        if(s.bi) vi[vi.length-1].options.breakLine=false;
        blocks=s.bi?[vi,last]:[vi];
      }else blocks=s.bi?[lines(s.lines),lines(s.en)]:[lines(s.lines)];
      L.boxes.forEach((b,i)=>{
        const en=s.bi&&i===1?{fontSize:Math.round(pt)-2,color:hex(s.sp.fgEn)}:{};
        sl.addText(blocks[i],{...base,...en,y:Y(b[0]),h:Y(b[1]-b[0]),valign:VALIGN[b[2]]});
      });
      // Tên đoạn (Verse, Chorus…): ô chữ riêng, màu theo loại đoạn — 2.6cqw của 1280px ≈ 25pt
      if(L.lb) sl.addText(s.label.toUpperCase(),{x:W*.07,w:W*.86,y:Y(L.lb[0]),h:Y(L.lb[1]-L.lb[0]),align:'center',valign:'middle',
        fontFace:o.fontName,fontSize:25,bold:true,charSpacing:4,color:s.color?hex(s.color):fg,margin:0,...(shadow?{shadow}:{})});
      // Đường kẻ ngăn 2 ngôn ngữ: rộng 3/4 slide, ở giữa
      if(L.div!=null) sl.addShape(p.ShapeType.line,{x:W*.125,y:Y(L.div),w:W*.75,h:0,line:{color:fg,width:1.5,transparency:45}});
    }
    const blob=await p.write({outputType:'blob'});
    const name=((titleOneLine(o.title)||'loi-bai-hat').replace(/[\\/:*?"<>|]+/g,'').trim()||'loi-bai-hat')+'.pptx';
    if(dl){
      try{await dl.save({filename:name,data:blob});toast('Đã tải '+name);}
      catch(e){if(e&&e.code!=='declined') toast('Không tải được: '+(e.message||e.code));}
    }else{
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();
    }
  }catch(e){toast(e.message||'Có lỗi khi tạo file');}
  finally{b.disabled=false;}
}
