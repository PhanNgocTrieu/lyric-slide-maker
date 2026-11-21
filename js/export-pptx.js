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
    const p=new PptxGenJS();p.layout='LAYOUT_WIDE';p.title=o.title||'Lời bài hát';
    const W=13.333,H=7.5,bg=state.bg.replace(/^data:/,''),fg=o.fg.replace('#',''),up=t=>o.upper?t.toLocaleUpperCase('vi'):t;
    const box=o.pos==='bottom'?{x:W*.07,y:H*.64,w:W*.86,h:H*.31}:{x:W*.07,y:H*.08,w:W*.86,h:H*.84};
    for(const s of slides){
      const sl=p.addSlide();
      if(s.type==='blank'){sl.background={color:'000000'};continue;}
      sl.background={data:bg};
      const pt=Math.max(8,Math.round(s.fs*.75));
      let runs;
      if(s.type==='title'){
        runs=[{text:up(o.title),options:{breakLine:!!o.artist}}];
        if(o.artist) runs.push({text:o.artist,options:{fontSize:Math.round(pt*.45),bold:false}});
      }else{
        runs=s.lines.map((l,i)=>({text:up(l),options:{breakLine:i<s.lines.length-1}}));
        // Tên đoạn: dòng nhỏ phía trên lời — giống CSS min(2.8cqw, .55em); 2.8cqw của 1280px = 35.84px → pt
        if(o.showLabel&&s.label){
          const lp=Math.max(8,Math.round(Math.min(35.84,s.fs*.55)*.75));
          runs.unshift({text:s.label.toUpperCase(),options:{breakLine:true,fontSize:lp,bold:true,transparency:25,paraSpaceAfter:Math.round(lp*.45)}});
        }
      }
      const opt={...box,align:'center',valign:'middle',fontFace:o.fontName,fontSize:pt,color:fg,bold:o.bold,margin:0,lineSpacingMultiple:1.1,fit:'shrink'};
      if(o.shadow) opt.shadow={type:'outer',blur:8,offset:2,angle:90,color:'000000',opacity:.6};
      sl.addText(runs,opt);
    }
    const blob=await p.write({outputType:'blob'});
    const name=((o.title||'loi-bai-hat').replace(/[\\/:*?"<>|]+/g,'').trim()||'loi-bai-hat')+'.pptx';
    if(dl){
      try{await dl.save({filename:name,data:blob});toast('Đã tải '+name);}
      catch(e){if(e&&e.code!=='declined') toast('Không tải được: '+(e.message||e.code));}
    }else{
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();
    }
  }catch(e){toast(e.message||'Có lỗi khi tạo file');}
  finally{b.disabled=false;}
}
