const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const el=(t,o={},k=[])=>{const e=document.createElement(t);for(const a in o){if(a==='text')e.textContent=o[a];else if(a==='className')e.className=o[a];else e.setAttribute(a,o[a])}[].concat(k).forEach(c=>c&&e.append(c));return e};
const ic=(id,cls='ic-s')=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('class',cls);s.setAttribute('aria-hidden','true');const u=document.createElementNS('http://www.w3.org/2000/svg','use');u.setAttribute('href','#'+id);s.append(u);return s};
const get=u=>fetch(u).then(r=>r.ok?r.json():{items:[]}).catch(()=>({items:[]}));
const CATS=["Wedding","Pernikahan Adat","Ulang Tahun","Upacara","Yearbook","Graduation","Mingle Booth","Lainnya"];
const NB='\u00A0',yt=u=>{const m=(u||'').match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/);return m&&m[1]};
const safe=u=>/^https?:\/\//.test(u||'');
const nb=s=>String(s||'').replace(/(\d)\s+(jam|hari|menit|rb|jt)\b/gi,'$1'+NB+'$2');
const unit=u=>u.toLowerCase()==='k'?'rb':'jt';
const fmt=s=>{s=String(s||'').trim();let m=s.match(/^(\d+(?:[.,]\d+)?)\s*(k|jt)$/i);if(m)return'Rp'+NB+m[1]+NB+unit(m[2]);m=s.match(/^(\d+)\s*[-\u2013]\s*(\d+)\s*(k|jt)$/i);if(m)return'Rp'+NB+m[1]+'\u2013'+m[2]+NB+unit(m[3]);return s};
const val=x=>typeof x==='string'?x:(x&&x.harga)||'';
const HR=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
const BL=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const tgl=d=>{const m=(d||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return d;const dt=new Date(+m[1],+m[2]-1,+m[3]);return`${HR[dt.getDay()]}, ${+m[3]} ${BL[+m[2]-1]} ${m[1]}`};
const RATE_LABELS=['Pilih bintang','Kurang','Cukup','Bagus','Sangat bagus','Luar biasa'];

// toast notifikasi non-intrusif dengan ikon bermakna
let toastTm;
const toast=(msg,type='ok')=>{
 const t=$('#toast');if(!t)return;
 t.replaceChildren(ic(type==='err'?'ic-alert':'ic-check','ic-s'),el('span',{text:msg}));
 t.classList.toggle('is-err',type==='err');
 t.classList.add('show');
 clearTimeout(toastTm);
 toastTm=setTimeout(()=>t.classList.remove('show'),2800);
};

// pesan error inline dengan ikon alert + getar halus pada field
const setErr=(field,msg)=>{
 const box=field&&field.closest('.fld');if(!box)return;
 const errEl=box.querySelector('.f-err');
 if(msg){
  field.classList.add('bad');field.classList.remove('ok');
  field.setAttribute('aria-invalid','true');
  if(errEl){errEl.replaceChildren(ic('ic-alert','ic-s'),el('span',{text:msg}))}
  box.classList.remove('shake');void box.offsetWidth;box.classList.add('shake');
 }else{
  field.classList.remove('bad');field.removeAttribute('aria-invalid');
  if(errEl)errEl.replaceChildren();
 }
};

// image
const okimg=u=>/^(\/(?!\/)|https?:\/\/)/.test(u||'');
const img=(src,alt,eager,src2)=>{
 const i=el('img',{className:'im',src:okimg(src)?src:'',alt:alt||'',loading:eager?'eager':'lazy',decoding:'async'});
 if(src2&&okimg(src)&&okimg(src2)){i.setAttribute('srcset',src+' 480w, '+src2+' 800w');i.setAttribute('sizes','(min-width:920px) 380px, (min-width:560px) calc((100vw - 64px)/2), calc(100vw - 36px)')}
 i.setAttribute('fetchpriority',eager?'high':'low');
 i.onerror=()=>i.classList.add('er');
 return i;
};

// tab / filter dengan indikator garis geser & fade tepi dinamis saat bisa digeser
const SEGS=new Set();addEventListener('resize',()=>SEGS.forEach(s=>{if(s.box.isConnected)s.fn();else SEGS.delete(s)}));
const seg=(box,names,fn,first=0)=>{box.replaceChildren();box.classList.remove('ready','fade-l','fade-r');box.setAttribute('role','tablist');const th=el('i',{className:'th'});box.append(th);
 const fade=()=>{const max=box.scrollWidth-box.clientWidth;box.classList.toggle('fade-l',max>2&&box.scrollLeft>2);box.classList.toggle('fade-r',max>2&&box.scrollLeft<max-2)};
 const mv=()=>{const b=box.querySelector('button.on');if(b){th.style.width=b.offsetWidth+'px';th.style.transform=`translateX(${b.offsetLeft}px)`}fade()};
 const btns=[];
 const pick=(i,user)=>{btns.forEach((x,k)=>{x.classList.toggle('on',k===i);x.setAttribute('aria-selected',k===i);x.tabIndex=k===i?0:-1});mv();if(user){const b=btns[i];box.scrollTo({left:b.offsetLeft-(box.clientWidth-b.offsetWidth)/2,behavior:'smooth'});fn(i,false)}};
 names.forEach((n,i)=>{const b=el('button',{type:'button',role:'tab',text:n});b.onclick=()=>{if(!b.classList.contains('on'))pick(i,true)};btns.push(b);box.append(b)});
 box.onkeydown=e=>{const k=btns.findIndex(x=>x.classList.contains('on'));let j=-1;if(e.key==='ArrowRight')j=(k+1)%btns.length;if(e.key==='ArrowLeft')j=(k-1+btns.length)%btns.length;if(e.key==='Home')j=0;if(e.key==='End')j=btns.length-1;if(j>=0){e.preventDefault();pick(j,true);btns[j].focus({preventScroll:true})}};
 box.addEventListener('scroll',fade,{passive:true});
 pick(first,false);fn(first,true);requestAnimationFrame(()=>{mv();requestAnimationFrame(()=>box.classList.add('ready'))});SEGS.add({box,fn:mv})};

// scroll-reveal halus (sekali muncul, tidak menyembunyikan konten yang sudah lewat / hero)
const rvIO=('IntersectionObserver' in window)&&!matchMedia('(prefers-reduced-motion:reduce)').matches
 ? new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');rvIO.unobserve(e.target)}})},{rootMargin:'0px 0px -16px 0px',threshold:.01})
 : null;
const reveal=(nodes,stagger=false)=>{
 if(!rvIO)return;
 [].concat(nodes).filter(Boolean).forEach((n,i)=>{
  if(n.classList.contains('rv')||n.classList.contains('in'))return;
  const r=n.getBoundingClientRect();
  if(r.top<innerHeight*.96){return}
  n.classList.add('rv');
  if(stagger){const st=i%3;if(st)n.dataset.st=String(st)}
  rvIO.observe(n);
 });
};

const swap=(box,fn)=>{clearTimeout(box._a);clearTimeout(box._b);const h=box.offsetHeight;box.style.height=h+'px';box.style.overflow='hidden';box.classList.add('out');
 box._a=setTimeout(()=>{fn();box.style.height='auto';const nh=box.offsetHeight;box.style.height=h+'px';void box.offsetHeight;box.style.height=nh+'px';box.classList.remove('out');box._b=setTimeout(()=>{box.style.height='';box.style.overflow=''},280)},90)};

let list=[],listBtns=[],cur=0;

Promise.all([
 get('/content/settings.json'),
 get('/api/works').then(b=>b&&b.seeded?b:get('/content/portfolio.json')),
 get('/content/packages.json')
]).then(([S,P,K])=>{
 const B=S.brand||'Studio',num=(()=>{let n=String(S.whatsapp||'').replace(/\D/g,'');if(n.startsWith('00'))n=n.slice(2);if(n.startsWith('0'))n='62'+n.slice(1);else if(n.startsWith('8'))n='62'+n;return n})();
 const wa=t=>`https://wa.me/${num}?text=${encodeURIComponent(t)}`;
 const fmtPhone=n=>n?('+'+n.replace(/^(\d{2})(\d{3})(\d{4})(\d+)$/,'$1 $2-$3-$4')):'';
 const igHandle=u=>{const m=String(u||'').match(/instagram\.com\/([^/?#]+)/i);return m?'@'+m[1]:''};

 document.title=B+' | Foto, Video & Produksi Kreatif';
 document.querySelector('meta[name=description]').content=S.seo_description||'';
 $('#logo').textContent=B;
 (S.tagline||'').split(/\s*[\u2022\u00B7|]\s*/).filter(Boolean).map(t=>el('span',{text:t})).forEach((s,i)=>{if(!i)$('#tag').replaceChildren();$('#tag').append(s)});
 $('#h1').textContent=B;
 $('#intro').textContent=S.intro||'';
 if(S.location&&$('#hloc'))$('#hloc').textContent=S.location;
 $('#hwa').href=wa(S.wa_greeting||'');
 if(safe(S.instagram))$('#ig').href=S.instagram;else $('#mw').remove();

 // info kontak langsung dengan tombol salin nomor sekali klik
 const cgl=$('#cgl');
 if(cgl){
  const addRow=(k,nodes)=>cgl.append(el('div',{className:'cg-row'},[el('dt',{text:k}),el('dd',{},nodes)]));
  if(num){
   const cpBtn=el('button',{type:'button',className:'cp-btn','aria-label':'Salin nomor WhatsApp',title:'Salin nomor'},[ic('ic-copy','ic-s')]);
   cpBtn.onclick=async()=>{
    try{await navigator.clipboard.writeText('+'+num);cpBtn.replaceChildren(ic('ic-check','ic-s'));cpBtn.classList.add('done');toast('Nomor WhatsApp disalin');setTimeout(()=>{cpBtn.replaceChildren(ic('ic-copy','ic-s'));cpBtn.classList.remove('done')},1800)}
    catch(_){toast('Gagal menyalin nomor','err')}
   };
   addRow('WhatsApp',[el('a',{href:wa(S.wa_greeting||''),target:'_blank',rel:'noopener noreferrer',text:fmtPhone(num)}),cpBtn]);
  }
  if(safe(S.instagram))addRow('Instagram',[el('a',{href:S.instagram,target:'_blank',rel:'noopener noreferrer',text:igHandle(S.instagram)||'Instagram'})]);
  if(S.email&&/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(S.email))addRow('Email',[el('a',{href:'mailto:'+S.email,text:S.email})]);
  addRow('Lokasi',[document.createTextNode(S.location||'Bali, Indonesia')]);
 }

 // tautan footer
 const fts=$('#fts');
 if(fts){
  if(num)fts.append(el('a',{href:wa(S.wa_greeting||''),target:'_blank',rel:'noopener noreferrer',text:'WhatsApp'}));
  if(safe(S.instagram))fts.append(el('a',{href:S.instagram,target:'_blank',rel:'noopener noreferrer',text:'Instagram'}));
  if(safe(S.youtube))fts.append(el('a',{href:S.youtube,target:'_blank',rel:'noopener noreferrer',text:'YouTube'}));
  if(safe(S.tiktok))fts.append(el('a',{href:S.tiktok,target:'_blank',rel:'noopener noreferrer',text:'TikTok'}));
 }

 const ld=el('script',{type:'application/ld+json'});
 ld.textContent=JSON.stringify({'@context':'https://schema.org','@type':'ProfessionalService',name:B,description:S.seo_description||'',telephone:num?'+'+num:undefined,sameAs:[S.instagram,S.tiktok,S.youtube].filter(safe),areaServed:'Bali'});
 document.head.append(ld);

 // hero visual interaktif (klik perbesar, panah, dan gestur geser sentuh)
 const items=P.items||[],used=[...new Set(items.map(i=>i.category).filter(Boolean))].sort((a,b)=>{const x=CATS.indexOf(a),y=CATS.indexOf(b);return(x<0?99:x)-(y<0?99:y)||a.localeCompare(b,'id')});
 const hv=$('#hv'),heroGrid=$('.hero-grid');
 if(S.hero_image){
  hv.append(img(S.hero_image,B,true));
 }else{
  const rawFeatured=items.filter(i=>!i.video&&okimg(i.image||i.thumb)).slice(0,5);
  if(rawFeatured.length){
   const leadIdx=rawFeatured.findIndex(x=>/upacara|ngaben/i.test((x.category||'')+' '+(x.title||'')));
   const featured=leadIdx>0?[rawFeatured[leadIdx],...rawFeatured.slice(0,leadIdx),...rawFeatured.slice(leadIdx+1)]:rawFeatured;
   let hi=0;
   const frame=el('button',{type:'button',className:'hv-frame','aria-label':'Buka pratinjau karya'});
   const titleEl=el('span',{className:'hv-title'});
   const catEl=el('span',{className:'hv-cat'});
   const idxEl=el('span',{className:'hv-idx'});
   const prevBtn=el('button',{type:'button','aria-label':'Karya sebelumnya',title:'Sebelumnya'},[ic('ic-left','ic-s')]);
   const nextBtn=el('button',{type:'button','aria-label':'Karya berikutnya',title:'Berikutnya'},[ic('ic-right','ic-s')]);
   const ctrl=featured.length>1?el('div',{className:'hv-ctrl'},[idxEl,prevBtn,nextBtn]):null;
   const bar=el('div',{className:'hv-bar'},[el('div',{className:'hv-meta'},[titleEl,catEl]),ctrl]);
   const renderHero=(n,dir=0)=>{
    hi=(n+featured.length)%featured.length;
    const it=featured[hi];
    const pic=img(it.image||it.thumb,it.title,true);
    if(dir)pic.classList.add(dir>0?'sl-r':'sl-l');
    const cue=el('span',{className:'exp-cue','aria-hidden':'true'},[ic('ic-expand','ic-s')]);
    frame.replaceChildren(pic,cue);
    frame.setAttribute('aria-label','Lihat '+(it.title||'karya')+' layar penuh');
    titleEl.textContent=it.title||'';
    catEl.textContent=it.category||'';
    idxEl.textContent=(hi+1)+' / '+featured.length;
    warm(featured[(hi+1)%featured.length].image);
   };
   frame.onclick=()=>{list=featured;listBtns=[];openLb(hi,frame)};
   prevBtn.onclick=()=>renderHero(hi-1,-1);
   nextBtn.onclick=()=>renderHero(hi+1,1);
   // geser sentuh kiri/kanan pada sorotan hero di mobile
   let hx=0,hy=0;
   frame.addEventListener('touchstart',e=>{hx=e.touches[0].clientX;hy=e.touches[0].clientY},{passive:true});
   frame.addEventListener('touchend',e=>{
    const dx=e.changedTouches[0].clientX-hx,dy=e.changedTouches[0].clientY-hy;
    if(featured.length>1&&Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.2){e.preventDefault();renderHero(hi+(dx<0?1:-1),dx<0?1:-1)}
   });
   renderHero(hi,0);
   hv.append(frame,bar);
  }else if(heroGrid){
   heroGrid.classList.add('no-media');
  }
 }

 // galeri karya dengan ikon affordance yang jelas (perbesar foto / putar video)
 const draw=n=>{
  const c=['Semua',...used][n],g=$('#grid');g.replaceChildren();
  const pick=items.filter(i=>i.inall!==0),fl=c==='Semua'?(pick.length?pick:items):items.filter(i=>i.category===c);
  const photos=fl.filter(i=>!i.video),videos=fl.filter(i=>i.video);
  const vl=videos.length?el('div',{className:'vl'}):null;
  const btns=[];
  if(!fl.length)g.append(el('p',{className:'empty',text:'Belum ada karya di kategori ini.'}));
  const isFive=photos.length===5;
  const wideCount=photos.length<=2?photos.length:(isFive?2:0);
  let pIdx=0;
  fl.forEach((i,k)=>{
   const useFull=!i.video&&pIdx<wideCount;
   if(!i.video)pIdx++;
   const src=useFull?(i.image||i.thumb):(i.thumb||i.image);
   const src2=useFull?'':(i.thumb?i.thumb2:'');
   const cue=i.video
    ? el('span',{className:'play','aria-hidden':'true'},[ic('ic-play','ic-s'),el('span',{text:'Putar'})])
    : el('span',{className:'exp-cue','aria-hidden':'true'},[ic('ic-expand','ic-s')]);
   const ph=el('div',{className:'ph'},[img(src,i.title,k<2,src2),cue]);
   const cap=el('div',{className:'item-cap'},[el('b',{text:i.title}),el('small',{text:i.category})]);
   const b=el('button',{className:'item',type:'button','aria-label':(i.video?'Putar video ':'Lihat foto ')+(i.title||'karya')},[ph,cap]);
   btns[k]=b;
   b.onclick=()=>{list=fl;listBtns=btns;openLb(k,b)};
   b.addEventListener('pointerenter',()=>warm(i.image),{once:true});
   b.addEventListener('touchstart',()=>warm(i.image),{once:true,passive:true});
   (i.video?vl:g).append(b);
  });
  const extra=c==='Semua'?[...g.querySelectorAll(':scope>.item')].slice(12):[];
  if(extra.length){
   extra.forEach(x=>x.hidden=true);
   const m=el('button',{type:'button',className:'btn ghost more-ph',text:'Lihat lebih banyak'});
   m.onclick=()=>{const open=extra[0].hidden,y=m.getBoundingClientRect().top;extra.forEach(x=>x.hidden=!open);m.textContent=open?'Tampilkan lebih sedikit':'Lihat lebih banyak';m.classList.toggle('quiet',open);m.classList.toggle('ghost',!open);if(!open)scrollBy({top:m.getBoundingClientRect().top-y,behavior:'instant'})};
   g.append(m);
  }
  if(vl)g.append(el('div',{className:'vids'},[el('h3',{text:'Video'}),vl]));
  g.dataset.n=String(Math.min(photos.length||1,6));
  g.removeAttribute('aria-busy');
 };
 if(used.length>1)seg($('#flt'),['Semua',...used],(i,init)=>init?draw(i):swap($('#grid'),()=>draw(i)));
 else{$('#flt').remove();draw(0)}

 // state paket terpilih (jembatan mulus dari Harga -> Booking)
 let selectedPkg=null;
 const pkgChip=$('#pkg-chip'),pkgVal=$('#pkg-val'),pkgClr=$('#pkg-clr');
 const ev=$('#ev'),fn=$('#fn'),dt=$('#dt'),fm=$('#fm'),dw=$('#dw'),dh=$('#dh'),dcl=$('#dcl'),wapTxt=$('#wap-txt');

 const buildWaMsg=()=>{
  const name=fn.value.trim(),eventVal=ev.value,dateVal=dt.value,noteVal=fm.value.trim();
  let line=name
   ? `Halo ${B}, saya ${name}. Saya ingin menanyakan jadwal & booking untuk ${eventVal}`
   : `Halo ${B}, saya ingin menanyakan jadwal & booking untuk ${eventVal}`;
  if(selectedPkg)line+=` — paket ${selectedPkg.summary}`;
  if(dateVal)line+=` pada ${tgl(dateVal)}`;
  line+='.';
  if(noteVal)line+=`\nCatatan: ${noteVal}`;
  return line;
 };
 const syncPreview=()=>{if(wapTxt)wapTxt.textContent=buildWaMsg()};

 const applyPkg=(catTitle,summary)=>{
  selectedPkg={catTitle,summary};
  if(catTitle&&[...ev.options].some(o=>o.value===catTitle))ev.value=catTitle;
  pkgVal.textContent=`${catTitle} · ${summary}`;
  pkgChip.hidden=false;
  syncPreview();
  toast('Paket dipilih — lengkapi detail di form booking');
  $('#kontak').scrollIntoView({behavior:'smooth',block:'start'});
  setTimeout(()=>{if(!fn.value.trim())fn.focus({preventScroll:true})},520);
 };
 const clearPkg=(silent)=>{
  selectedPkg=null;pkgChip.hidden=true;pkgVal.textContent='';syncPreview();
  if(!silent)toast('Pilihan paket dihapus');
 };
 if(pkgClr)pkgClr.onclick=()=>clearPkg(false);

 // harga interaktif: tiap baris opsi (Foto / Video / Paket lengkap) bisa dipilih langsung
 const cats=K.items||[];
 let evTouched=false;
 ev.addEventListener('change',()=>{evTouched=true;if(selectedPkg&&selectedPkg.catTitle!==ev.value)clearPkg(true);syncPreview()});
 cats.forEach(c=>ev.append(el('option',{text:c.title})));
 ev.append(el('option',{text:'Lainnya'}));

 const optIcon=n=>/include/i.test(n)?'ic-layers':(/video/i.test(n)?'ic-vid':'ic-cam');
 const view=(c,v)=>{
  const cols=c.columns||[],box=el('div');
  if(cols.length>1){
   const g=el('div',{className:'cards dyn'});
   (v.rows||[]).forEach(r=>{
    const vs=r.values||[];
    const defIdx=Math.max(0,cols.findIndex(n=>/include/i.test(n)));
    let picked=defIdx;
    const rowsBox=el('div',{className:'pc-rows',role:'radiogroup','aria-label':`Pilihan paket ${r.label}`});
    const rowBtns=[];
    const ctaBtn=el('button',{type:'button',className:'btn ghost pc-go'});
    const syncCard=()=>{
     rowBtns.forEach((rb,idx)=>{rb.classList.toggle('sel',idx===picked);rb.setAttribute('aria-checked',String(idx===picked))});
     const optName=/include/i.test(cols[picked])?'Foto + video':cols[picked];
     const priceTxt=fmt(val(vs[picked]));
     ctaBtn.replaceChildren(el('span',{text:`Pilih ${optName} · ${priceTxt}`}));
    };
    cols.forEach((n,i)=>{
     const hl=/include/i.test(n);
     const optName=hl?'Foto + video':n;
     const rb=el('button',{type:'button',role:'radio',className:'pr-opt'+(hl?' is-rec':''),'aria-checked':String(i===picked)},[
      el('span',{className:'rad','aria-hidden':'true'}),
      ic(optIcon(n),'ic-opt'),
      el('div',{className:'pr-k'},[el('span',{text:optName})]),
      el('b',{text:fmt(val(vs[i]))})
     ]);
     rb.onclick=()=>{picked=i;syncCard()};
     rowBtns.push(rb);
     rowsBox.append(rb);
    });
    ctaBtn.onclick=()=>{
     const optName=/include/i.test(cols[picked])?'Foto + video':cols[picked];
     const priceTxt=fmt(val(vs[picked]));
     const summary=`${v.name?v.name+' · ':''}${nb(r.label)} · ${optName} (${priceTxt})`;
     applyPkg(c.title,summary);
    };
    syncCard();
    const card=el('div',{className:'pc'},[el('h4',{text:nb(r.label)}),rowsBox,ctaBtn]);
    g.append(card);
   });
   g.dataset.n=String(Math.min(g.children.length,3));
   box.append(g);
  }else{
   const l=el('div',{className:'ls'});
   (v.rows||[]).forEach(r=>{
    const priceTxt=fmt(val((r.values||[])[0]));
    const b=el('button',{type:'button',className:'btn sm ghost',text:'Pilih paket'});
    b.onclick=()=>applyPkg(c.title,`${v.name?v.name+' · ':''}${nb(r.label)} (${priceTxt})`);
    l.append(el('div',{className:'li'},[el('span',{text:nb(r.label)}),el('b',{text:priceTxt}),b]));
   });
   box.append(l);
  }
  return box;
 };
 const showCat=n=>{
  const c=cats[n],pb=$('#pb'),vs=c.variants||[],tot=vs.reduce((a,v)=>a+(v.rows||[]).length,0);
  if(!evTouched&&!selectedPkg&&c&&c.title){ev.value=c.title;syncPreview()}
  pb.replaceChildren(c.subtitle?el('p',{className:'pn-sub',text:c.subtitle}):null);
  if(tot===1&&(c.columns||[]).length<=1){
   const v=vs.find(x=>(x.rows||[]).length),r=v.rows[0],priceTxt=fmt(val((r.values||[])[0]));
   const b=el('button',{type:'button',className:'btn',text:'Pilih paket ini'});
   b.onclick=()=>applyPkg(c.title,`${nb(r.label)} (${priceTxt})`);
   pb.append(el('div',{className:'one'},[
    el('div',{className:'one-info'},[
     el('span',{text:nb(r.label)}),
     el('b',{text:priceTxt}),
     c.note?el('em',{className:'nt',text:nb(c.note)}):null
    ]),
    b
   ]));
  }else if(c.tabs&&vs.length>1){
   const sg=el('div',{className:'seg sg'}),box=el('div',{className:'sw'});
   pb.append(sg,box);
   seg(sg,vs.map(v=>v.name),(k,init)=>init?box.replaceChildren(view(c,vs[k])):swap(box,()=>box.replaceChildren(view(c,vs[k]))));
  }else{
   vs.forEach(v=>{if(v.name)pb.append(el('p',{className:'vn',text:v.name}));pb.append(view(c,v))});
  }
  if(c.note&&!(tot===1&&(c.columns||[]).length<=1))pb.append(el('p',{className:'cn',text:nb(c.note)}));
 };
 if(cats.length===1){($('#hp').closest('.hpw')||$('#hp')).remove();showCat(0)}
 else if(cats.length)seg($('#hp'),cats.map(c=>c.title),(i,init)=>init?showCat(i):swap($('#pb'),()=>showCat(i)));

 // ulasan dengan validasi per field yang jelas
 const api=(u,o)=>fetch(u,o).then(async r=>{let d=null;try{d=await r.json()}catch(_){}return{ok:r.ok,status:r.status,data:d}}).catch(()=>({ok:false,status:0,data:null}));
 (async()=>{
  const rsec=$('#ulasan'),ask=location.hash==='#ulasan',r0=await api('/api/reviews?limit=6');
  if(!r0.ok||!r0.data||!Array.isArray(r0.data.items))return;
  const D=r0.data;
  rsec.hidden=false;
  const nvu=$('#nvu'),mbu=$('#mbu');if(nvu)nvu.hidden=false;if(mbu)mbu.hidden=false;
  const stars=n=>el('span',{className:'stars',role:'img','aria-label':n+' dari 5 bintang'},[document.createTextNode('\u2605'.repeat(n)),el('i',{text:'\u2605'.repeat(5-n)})]);
  const card=r=>{
   const d=new Date(r.date*1000);
   return el('article',{className:'rw-card'},[
    stars(r.rating),
    el('p',{text:r.text}),
    el('small',{},[el('b',{text:r.name}),document.createTextNode(' \u00B7 '+BL[d.getUTCMonth()].slice(0,3)+' '+d.getUTCFullYear())])
   ]);
  };
  if(D.count){
   $('#rs').append(el('b',{text:D.avg.toFixed(1).replace('.',',')}),stars(Math.round(D.avg)),el('span',{text:'('+D.count+' ulasan)'}));
   D.items.forEach(r=>$('#rl').append(card(r)));$('#rl').dataset.n=String(Math.min($('#rl').children.length,3));
   reveal([...$('#rl').children],true);
   let off=D.items.length;
   if(off<D.count){
    const first=off,more=el('button',{className:'btn sm ghost',type:'button',text:'Lihat lebih banyak'}),less=el('button',{className:'btn sm quiet',type:'button',text:'Lebih sedikit'});
    less.hidden=true;
    const cards=()=>[...$('#rl').children],fit=()=>{$('#rl').dataset.n=String(Math.min(cards().filter(x=>!x.hidden).length,3))};
    const sync=()=>{const shut=cards().some(x=>x.hidden);more.hidden=!shut&&off>=D.count;less.hidden=cards().filter(x=>!x.hidden).length<=first;fit()};
    more.onclick=async()=>{const shut=cards().filter(x=>x.hidden);if(shut.length){shut.forEach(x=>x.hidden=false);sync();return}more.disabled=true;const r=await api('/api/reviews?limit=20&offset='+off);if(r.ok&&r.data){r.data.items.forEach(x=>$('#rl').append(card(x)));off+=r.data.items.length;if(!r.data.items.length)off=D.count}more.disabled=false;sync()};
    less.onclick=()=>{const y=less.getBoundingClientRect().top;cards().forEach((x,i)=>x.hidden=i>=first);sync();scrollBy({top:more.getBoundingClientRect().top-y,behavior:'instant'})};
    $('#ra').append(more,less);
   }
  }else{$('#rs').remove();$('#rl').replaceChildren(el('p',{className:'rw-none',text:'Belum ada ulasan.'}))}

  const rf=$('#rf'),wr=el('button',{className:'btn sm ghost',type:'button',text:'Tulis ulasan','aria-expanded':'false'});
  const openForm=o=>{rf.hidden=!o;wr.setAttribute('aria-expanded',o);wr.textContent=o?'Batal':'Tulis ulasan';wr.className='btn sm '+(o?'quiet':'ghost');if(o){rf.querySelectorAll('textarea').forEach(grow);rf.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>$('#rn-inp')?.focus({preventScroll:true}),300)}};
  wr.onclick=()=>openForm(rf.hidden);$('#ra').prepend(wr);if(ask)openForm(true);

  let rate=0;const sp=$('#sp'),spl=$('#spl'),erSt=$('#er-st');
  const sb=[1,2,3,4,5].map(n=>{
   const b=el('button',{type:'button',role:'radio','aria-checked':'false','aria-label':n+' bintang',text:'\u2605'});
   b.onclick=()=>{rate=n;sb.forEach((x,k)=>{x.classList.toggle('on',k<n);x.setAttribute('aria-checked',k===n-1)});if(spl)spl.textContent=RATE_LABELS[n];if(erSt)erSt.replaceChildren()};
   b.onpointerenter=()=>{sb.forEach((x,k)=>x.classList.toggle('hv',k<n));if(spl)spl.textContent=RATE_LABELS[n]};
   sp.append(b);return b;
  });
  sp.onpointerleave=()=>{sb.forEach(x=>x.classList.remove('hv'));if(spl)spl.textContent=RATE_LABELS[rate]};

  $('#rn-inp')?.addEventListener('input',e=>{if(e.target.value.trim().length>=2)setErr(e.target,'')});
  $('#rt-inp')?.addEventListener('input',e=>{if(e.target.value.trim().length>=10)setErr(e.target,'')});

  rf.onsubmit=async e=>{
   e.preventDefault();const f=e.target,er=$('#er'),btn=$('#rsb'),lb=btn.firstElementChild;
   er.replaceChildren();
   let bad=false;
   if(f.n.value.trim().length<2){setErr(f.n,'Masukkan nama minimal 2 karakter.');f.n.focus();bad=true}else setErr(f.n,'');
   if(!rate){erSt.replaceChildren(ic('ic-alert','ic-s'),el('span',{text:'Pilih penilaian 1 sampai 5 bintang.'}));if(!bad)sb[0].focus();bad=true}else erSt.replaceChildren();
   const tLen=f.t.value.trim().length;
   if(tLen<10){setErr(f.t,`Ulasan minimal 10 karakter (kurang ${10-tLen} karakter lagi).`);if(!bad)f.t.focus();bad=true}else setErr(f.t,'');
   if(bad)return;
   btn.disabled=true;lb.textContent='Mengirim\u2026';
   const r=await api('/api/reviews',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:f.n.value,rating:rate,text:f.t.value,website:f.website.value})});
   if(r.ok){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('class','ck');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    const c1=document.createElementNS('http://www.w3.org/2000/svg','circle');c1.setAttribute('cx','12');c1.setAttribute('cy','12');c1.setAttribute('r','10');
    const p1=document.createElementNS('http://www.w3.org/2000/svg','path');p1.setAttribute('d','M7 12.5l3.2 3.2L17 9');
    svg.append(c1,p1);
    const ok=el('p',{className:'rw-ok',role:'status'},[svg,document.createTextNode('Terima kasih, ulasanmu sudah diterima dan akan muncul setelah kami setujui.')]);
    rf.replaceChildren(ok);toast('Ulasan terkirim');
   }
   else{er.replaceChildren(ic('ic-alert','ic-s'),el('span',{text:(r.data&&r.data.message)||'Gagal mengirim. Coba lagi nanti.'}));btn.disabled=false;lb.textContent='Kirim ulasan'}
  };
 })();

 // tentang: 2 kolom seimbang tanpa teks berulang
 const ab=$('#ab');
 const left=el('div',{className:'ab-side'},[
  el('h2',{className:'h2',text:S.about_title||'Tentang'}),
  el('p',{className:'ab-txt',text:S.about_text||''})
 ]);
 const caps=el('div',{className:'ab-caps'},[
  ['ic-cal','Event & Adat','Ulang tahun, acara kantor, upacara adat Bali.'],
  ['ic-cam','Photoshoot','Model, produk, villa, wisuda, yearbook.'],
  ['ic-vid','Produksi Kreatif','Film pendek & konten media sosial.']
 ].map(([iconId,t,d])=>el('div',{className:'ab-cap'},[
  el('div',{className:'ab-cap-h'},[ic(iconId,'ic-s'),el('b',{text:t})]),
  el('p',{text:d})
 ])));

 const right=el('div',{className:'ab-body'},[
  S.about_image?el('div',{className:'ab-media'},[img(S.about_image,B)]):null,
  caps
 ]);
 ab.append(left,right);

 // booking: tanggal interaktif, pratinjau pesan live, validasi spesifik
 const t0=new Date();
 const syncDate=()=>{const has=!!dt.value;dw.classList.toggle('has',has);dh.textContent=has?tgl(dt.value):'Opsional';if(dcl)dcl.hidden=!has;syncPreview()};
 dt.onchange=syncDate;
 dt.min=`${t0.getFullYear()}-${String(t0.getMonth()+1).padStart(2,'0')}-${String(t0.getDate()).padStart(2,'0')}`;
 if(dw)dw.addEventListener('click',e=>{if(e.target.closest('.dcl'))return;try{if(dt.showPicker)dt.showPicker()}catch(_){}});
 if(dcl)dcl.onclick=e=>{e.preventDefault();e.stopPropagation();dt.value='';syncDate()};

 fn.addEventListener('input',()=>{
  const v=fn.value.trim();
  if(v.length>=2){setErr(fn,'');fn.classList.add('ok')}else fn.classList.remove('ok');
  syncPreview();
 });
 fm.addEventListener('input',syncPreview);
 syncPreview();

 $('#f').onsubmit=e=>{
  e.preventDefault();
  const v=fn.value.trim();
  if(!v){setErr(fn,'Masukkan nama kamu dulu supaya kami bisa menyapamu.');fn.focus();return}
  if(v.length<2){setErr(fn,'Nama minimal 2 karakter.');fn.focus();return}
  setErr(fn,'');
  const sb=$('#sb'),st=sb.querySelector('span');
  window.open(wa(buildWaMsg()),'_blank','noopener,noreferrer');
  st.textContent='Membuka WhatsApp\u2026';
  toast('Pesan siap dikirim di WhatsApp');
  setTimeout(()=>st.textContent='Lanjut ke WhatsApp',2400);
 };

 $('#ft').textContent='\u00A9 '+new Date().getFullYear()+' '+B;
 // aktifkan fade scroll halus per kelompok elemen di bawah layar awal
 reveal($$('#karya .item'),true);
 reveal([$('#ab .ab-side'),...$$('#ab .ab-cap')],true);
 reveal($$('#pb .pc'),true);
 reveal([$('#kontak .cg-info'),$('#f')],true);
});

// lightbox dengan ikon jelas & slide arah (display:none saat tertutup agar tidak memengaruhi chrome browser)
const lb=$('#lb'),FOC='button,iframe,[href],[tabindex]:not([tabindex="-1"])',INERT=['main','#hd','footer','#mbnav'];
let opener=null,lbHist=false,lbTm;
const inert=on=>INERT.forEach(s=>{const n=$(s);if(n)n.inert=on});
const warmed=new Map();
const warm=u=>{if(!okimg(u)||warmed.has(u))return;const im=new Image();im.decoding='async';im.src=u;warmed.set(u,im)};
const ready=u=>{const im=warmed.get(u);return!!(im&&im.complete&&im.naturalWidth)};
const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const tag=n=>{if(n){n.style.viewTransitionName='ph';n.setAttribute('data-vt','')}};
const morph=fn=>{if(!document.startViewTransition||reduced())return fn();const root=document.documentElement;lb.classList.add('vt');root.classList.add('vt-photo');
 const t=document.startViewTransition(fn),done=()=>{lb.classList.remove('vt');root.classList.remove('vt-photo');$$('[data-vt]').forEach(n=>{n.style.viewTransitionName='';n.removeAttribute('data-vt')})};t.finished.then(done,done)};
const pre=n=>{const i=list[(n+list.length)%list.length];if(i&&!yt(i.video))warm(i.image)};

function openLb(k,btn){
 const i=list[k],th=btn&&btn.querySelector('img');
 if(th&&!yt(i.video)&&ready(i.image)&&th.getClientRects().length){tag(th);morph(()=>{th.style.viewTransitionName='';show(k,0);tag($('#lbc img'))})}
 else show(k,0);
}
function show(n,dir=0){
 clearTimeout(lbTm);
 const first=!lb.classList.contains('on');if(first)opener=document.activeElement;
 cur=(n+list.length)%list.length;
 const i=list[cur],id=yt(i.video),im=el('img',{src:okimg(i.image)?i.image:'',alt:i.title||''});
 if(dir)im.classList.add(dir>0?'sl-r':'sl-l');
 $('#lbc').replaceChildren(
  id?el('iframe',{src:'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1',referrerpolicy:'strict-origin-when-cross-origin',allow:'autoplay; encrypted-media; fullscreen',title:i.title||'Video'}):im,
  el('p',{id:'lbt',text:(i.title||'')+(i.category?(i.title?' \u00B7 ':'')+i.category:'')+(list.length>1?' \u00B7 '+(cur+1)+' / '+list.length:'')})
 );
 lb.classList.toggle('one',list.length<2);
 if(first){
  lb.classList.add('open');
  if(!lb.classList.contains('vt'))void lb.offsetWidth;
 }
 lb.classList.add('on');document.body.classList.add('lock');inert(true);
 if(first){if(!lbHist){history.pushState({lb:1},'');lbHist=true}setTimeout(()=>lb.classList.contains('on')&&lb.querySelector('.x').focus({preventScroll:true}),40)}
 if(list.length>1){pre(cur+1);pre(cur-1)}
}
const closeNow=pop=>{
 if(!lb.classList.contains('on'))return;
 clearTimeout(lbTm);
 lb.classList.remove('on');document.body.classList.remove('lock');inert(false);
 if(lbHist){lbHist=false;if(pop!==true)history.back()}
 if(opener&&opener.isConnected)opener.focus({preventScroll:true});opener=null;
 if(lb.classList.contains('vt')||reduced()){lb.classList.remove('open');$('#lbc').replaceChildren()}
 else lbTm=setTimeout(()=>{if(!lb.classList.contains('on')){lb.classList.remove('open');$('#lbc').replaceChildren()}},260);
};
const close=pop=>{
 if(!lb.classList.contains('on'))return;
 const li=$('#lbc img'),btn=listBtns[cur],th=btn&&btn.querySelector('img'),r=th&&th.getBoundingClientRect();
 if(li&&r&&r.bottom>0&&r.top<innerHeight&&!yt((list[cur]||{}).video)){tag(li);morph(()=>{li.style.viewTransitionName='';closeNow(pop);tag(th)})}
 else closeNow(pop);
};
addEventListener('popstate',()=>close(true));
lb.onclick=e=>{
 const b=e.target.closest('button');
 if(e.target.id==='lb'||b?.classList.contains('x'))close();
 else if(b?.classList.contains('pv'))show(cur-1,-1);
 else if(b?.classList.contains('nx'))show(cur+1,1);
};
let tx=0,ty=0;
lb.addEventListener('touchstart',e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
lb.addEventListener('touchend',e=>{
 const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;
 if(dy>85&&Math.abs(dy)>Math.abs(dx)*1.3){close();return}
 if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)&&list.length>1)show(cur+(dx<0?1:-1),dx<0?1:-1);
});
addEventListener('keydown',e=>{
 if(!lb.classList.contains('on'))return;
 if(e.key==='Escape')close();
 if(e.key==='ArrowLeft')show(cur-1,-1);
 if(e.key==='ArrowRight')show(cur+1,1);
 if(e.key==='Tab'){const f=[...lb.querySelectorAll(FOC)].filter(x=>!x.disabled&&x.getClientRects().length),a=document.activeElement,i=f.indexOf(a);if(!f.length)return;if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&(i<0||i===f.length-1)){e.preventDefault();f[0].focus()}}
});

// tema dengan transisi single-clock serempak (menjaga backdrop-filter tetap halus tanpa ghosting)
const root=document.documentElement,tbtn=$('#tt');
const sync=()=>{
 const light=root.dataset.theme==='light';
 if(tbtn){const lab=light?'Ganti ke mode gelap':'Ganti ke mode terang';tbtn.setAttribute('aria-label',lab);tbtn.title=lab}
};sync();
const setTheme=(t,save)=>{root.dataset.theme=t;if(save){try{localStorage.setItem('theme',t)}catch(e){}}sync()};
let txTm;
const switchTheme=(t,save)=>{
 if(matchMedia('(prefers-reduced-motion:reduce)').matches){setTheme(t,save);return}
 clearTimeout(txTm);
 root.classList.add('tx');
 void root.offsetWidth;
 setTheme(t,save);
 txTm=setTimeout(()=>root.classList.remove('tx'),270);
};
matchMedia('(prefers-color-scheme:light)').addEventListener('change',e=>{let t=null;try{t=localStorage.getItem('theme')}catch(_){}if(!t)switchTheme(e.matches?'light':'dark',false)});
if(tbtn)tbtn.onclick=()=>{
 const next=root.dataset.theme==='light'?'dark':'light';
 tbtn.classList.remove('pop');void tbtn.offsetWidth;tbtn.classList.add('pop');
 switchTheme(next,true);
};
addEventListener('storage',e=>{if(e.key==='theme'&&(e.newValue==='light'||e.newValue==='dark')&&root.dataset.theme!==e.newValue)setTheme(e.newValue,false)});

// auto-grow textarea + penghitung karakter yang informatif
const grow=t=>{if(!t.getClientRects().length)return;t.style.height='auto';t.style.height=(t.scrollHeight+t.offsetHeight-t.clientHeight)+'px'};
const TAS=new Set();addEventListener('resize',()=>TAS.forEach(t=>t.isConnected?grow(t):TAS.delete(t)));
$$('textarea[maxlength]').forEach(t=>{
 const max=+t.maxLength,min=+(t.dataset.min||0),cc=el('small',{className:'cc'},[el('span',{text:min?'Min. '+min+' karakter':''}),el('span',{className:'cn2'})]),n=cc.lastChild;
 const upd=()=>{const l=t.value.length;n.textContent=l+'/'+max;cc.classList.toggle('near',l>=max*.9&&l<max);cc.classList.toggle('full',l>=max);grow(t)};
 t.addEventListener('input',upd);t.form&&t.form.addEventListener('reset',()=>setTimeout(upd));t.after(cc);TAS.add(t);upd();
});

// header state on scroll
const hd=$('#hd');let tk=0;
const onScr=()=>{tk=0;hd.classList.toggle('s',scrollY>12)};
addEventListener('scroll',()=>{if(!tk){tk=1;requestAnimationFrame(onScr)}},{passive:true});onScr();

// scroll-spy desktop & mobile nav
{
 const allLinks=[...$$('#nv a'),...$$('#mbnav a')];
 const ids=['karya','tentang','ulasan','harga','kontak'];
 let curId=null,lock=0,raf=0,lt=0,prefId=null;
 const set=id=>{
  if(id===curId)return;curId=id;
  allLinks.forEach(l=>{if(id&&l.hash==='#'+id)l.setAttribute('aria-current','true');else l.removeAttribute('aria-current')});
 };
 const spy=()=>{
  raf=0;if(lock)return;
  if(prefId){const s=$('#'+prefId),t=s?s.getBoundingClientRect().top:-999;if(t>-40&&t<innerHeight*.6){set(prefId);return}prefId=null}
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-4){set('kontak');return}
  const hdEl=document.querySelector('header');
  const y=scrollY+Math.max(0,hdEl?hdEl.getBoundingClientRect().bottom:60)+48;let found=null;
  ids.forEach(id=>{const s=$('#'+id);if(s&&!s.hidden&&s.offsetParent!==null&&s.getBoundingClientRect().top+scrollY<=y)found=id});
  set(found);
 };
 const go=()=>{if(!raf)raf=requestAnimationFrame(spy)};
 const unlock=()=>{if(lock){lock=0;clearTimeout(lt);go()}};
 allLinks.forEach(l=>l.addEventListener('click',()=>{const id=l.hash.slice(1);set(id);prefId=id;lock=1;clearTimeout(lt);lt=setTimeout(unlock,1200)}));
 addEventListener('scrollend',unlock);
 ['wheel','touchstart','keydown'].forEach(ev=>addEventListener(ev,()=>{lock=0;prefId=null},{passive:true}));
 addEventListener('scroll',go,{passive:true});addEventListener('resize',go);addEventListener('load',go);
 spy();setTimeout(spy,600);
}
