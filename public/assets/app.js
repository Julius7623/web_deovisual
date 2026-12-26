const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const el=(t,o={},k=[])=>{const e=document.createElement(t);for(const a in o){if(a==='text')e.textContent=o[a];else if(a==='className')e.className=o[a];else e.setAttribute(a,o[a])}[].concat(k).forEach(c=>c&&e.append(c));return e};
const get=u=>fetch(u).then(r=>r.json()).catch(()=>({items:[]}));
const CATS=["Wedding","Pernikahan Adat","Ulang Tahun","Upacara","Yearbook","Graduation","Mingle Booth","Lainnya"];
const NB='\u00A0',yt=u=>{const m=(u||'').match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/);return m&&m[1]};
const safe=u=>/^https?:\/\//.test(u||'');
const nb=s=>String(s||'').replace(/(\d)\s+(jam|hari|menit|rb|jt)\b/gi,'$1'+NB+'$2');
const unit=u=>u.toLowerCase()==='k'?'rb':'jt';
const fmt=s=>{s=String(s||'').trim();let m=s.match(/^(\d+(?:[.,]\d+)?)\s*(k|jt)$/i);if(m)return'Rp'+NB+m[1]+NB+unit(m[2]);m=s.match(/^(\d+)\s*[-\u2013]\s*(\d+)\s*(k|jt)$/i);if(m)return'Rp'+NB+m[1]+'\u2013'+m[2]+NB+unit(m[3]);return s};
const val=x=>typeof x==='string'?x:(x&&x.harga)||'';
const BL=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const tgl=d=>{const m=(d||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?`${+m[3]} ${BL[+m[2]-1]} ${m[1]}`:d};
const RATE_LABELS=['','Kurang','Cukup','Bagus','Sangat bagus','Luar biasa'];

// reveal
const io='IntersectionObserver'in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px',threshold:.05}):null;
const rv=n=>io?io.observe(n):n.classList.add('in');

// image dengan fade-in
const okimg=u=>/^(\/(?!\/)|https?:\/\/)/.test(u||'');
const img=(src,alt,eager,src2)=>{const i=el('img',{className:'im',src:okimg(src)?src:'',alt:alt||'',loading:eager?'eager':'lazy',decoding:'async'});if(src2&&okimg(src)&&okimg(src2)){i.setAttribute('srcset',src+' 480w, '+src2+' 800w');i.setAttribute('sizes','(min-width:1000px) 340px, (min-width:640px) calc((100vw - 76px)/3), calc((100vw - 60px)/2)')}i.setAttribute('fetchpriority',eager?'high':'low');const f=()=>i.classList.add('ld');i.onload=f;i.onerror=()=>i.classList.add('ld','er');if(i.complete)f();return i};

// segmented control dengan thumb bergeser
const SEGS=new Set();addEventListener('resize',()=>SEGS.forEach(s=>{if(s.box.isConnected)s.fn();else SEGS.delete(s)}));
const seg=(box,names,fn,first=0)=>{box.replaceChildren();box.classList.remove('ready');box.setAttribute('role','tablist');const th=el('i',{className:'th'});box.append(th);
 const mv=()=>{const b=box.querySelector('button.on');if(!b)return;th.style.width=b.offsetWidth+'px';th.style.transform=`translateX(${b.offsetLeft}px)`};
 const ov=()=>{box.classList.toggle('mL',box.scrollLeft>4);box.classList.toggle('mR',box.scrollLeft+box.clientWidth<box.scrollWidth-4)};
 const btns=[];
 const pick=(i,user)=>{btns.forEach((x,k)=>{x.classList.toggle('on',k===i);x.setAttribute('aria-selected',k===i);x.tabIndex=k===i?0:-1});mv();if(user){const b=btns[i];box.scrollTo({left:b.offsetLeft-(box.clientWidth-b.offsetWidth)/2,behavior:'smooth'});fn(i,false)}};
 names.forEach((n,i)=>{const b=el('button',{type:'button',role:'tab',text:n});b.onclick=()=>{if(!b.classList.contains('on'))pick(i,true)};btns.push(b);box.append(b)});
 box.onkeydown=e=>{const k=btns.findIndex(x=>x.classList.contains('on'));let j=-1;if(e.key==='ArrowRight')j=(k+1)%btns.length;if(e.key==='ArrowLeft')j=(k-1+btns.length)%btns.length;if(e.key==='Home')j=0;if(e.key==='End')j=btns.length-1;if(j>=0){e.preventDefault();pick(j,true);btns[j].focus({preventScroll:true})}};
 box.addEventListener('scroll',ov,{passive:true});
 pick(first,false);fn(first,true);requestAnimationFrame(()=>{mv();ov();requestAnimationFrame(()=>box.classList.add('ready'))});SEGS.add({box,fn:()=>{mv();ov()}})};

const stag=b=>b.querySelectorAll('.sg,.vn,.pc,.one,.ls,.cn,.item').forEach((n,i)=>n.style.animationDelay=Math.min(i,5)*45+'ms');
const swap=(box,fn)=>{clearTimeout(box._a);clearTimeout(box._b);const h=box.offsetHeight;box.style.height=h+'px';box.style.overflow='hidden';box.classList.add('out');
 box._a=setTimeout(()=>{fn();stag(box);box.classList.add('go');box.style.height='auto';const nh=box.offsetHeight;box.style.height=h+'px';void box.offsetHeight;box.style.height=nh+'px';box.classList.remove('out');box._b=setTimeout(()=>{box.style.height='';box.style.overflow=''},380)},120)};

let list=[],listBtns=[],cur=0;

Promise.all([
 get('/content/settings.json'),
 Promise.all([get('/content/portfolio.json'),get('/api/works')]).then(([a,b])=>b.seeded?{...a,items:b.items}:a),
 get('/content/packages.json')
]).then(([S,P,K])=>{
 const B=S.brand||'Studio',num=(()=>{let n=String(S.whatsapp||'').replace(/\D/g,'');if(n.startsWith('00'))n=n.slice(2);if(n.startsWith('0'))n='62'+n.slice(1);else if(n.startsWith('8'))n='62'+n;return n})();
 const wa=t=>`https://wa.me/${num}?text=${encodeURIComponent(t)}`;
 document.title=B+' | Foto, Video & Produksi Kreatif';
 document.querySelector('meta[name=description]').content=S.seo_description||'';
 $('#logo').textContent=B;
 (S.tagline||'').split(/\s*[\u2022\u00B7|]\s*/).filter(Boolean).map(t=>el('span',{text:t})).forEach((s,i)=>{if(!i)$('#tag').replaceChildren();$('#tag').append(s)});
 $('#intro').textContent=S.intro||'';
 const w=B.split(' ');$('#h1').replaceChildren(document.createTextNode(w[0]+(w[1]?' ':'')),w[1]?el('span',{text:w.slice(1).join(' ')}):'');
 $('#hwa').href=wa(S.wa_greeting||'');
 if(safe(S.instagram))$('#ig').href=S.instagram;else $('#mw').remove();

 // tautan cepat di footer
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

 // karya
 const items=P.items||[],used=[...new Set(items.map(i=>i.category).filter(Boolean))].sort((a,b)=>{const x=CATS.indexOf(a),y=CATS.indexOf(b);return(x<0?99:x)-(y<0?99:y)||a.localeCompare(b,'id')});
 const hi=S.hero_image;if(hi)$('#hv').append(img(hi,'',true));
 const countUp=(e,to)=>{if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const f=x=>x.toFixed(1).replace('.',',');e.textContent=f(0);
  const o=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;o.disconnect();const t0=performance.now(),s=now=>{const p=Math.min(1,(now-t0)/900);e.textContent=f(to*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(s)};requestAnimationFrame(s)});o.observe(e)};
 const cols=(n,max)=>n===4?Math.min(2,max):Math.min(n,max);
 const dyn=(box,n,m,t,d)=>{box.dataset.n=Math.min(n||1,5);box.style.setProperty('--c1',cols(n||1,m));box.style.setProperty('--c2',cols(n||1,t));box.style.setProperty('--c3',cols(n||1,d))};

 let first=1;
 const draw=n=>{
  const c=['Semua',...used][n],g=$('#grid');g.replaceChildren();
  const pick=items.filter(i=>i.inall!==0),fl=c==='Semua'?(pick.length?pick:items):items.filter(i=>i.category===c);
  const nv=fl.filter(i=>i.video).length,vl=nv?el('div',{className:'vl'}):null;
  const btns=[];
  if(!fl.length)g.append(el('p',{className:'empty',text:'Belum ada karya di kategori ini.'}));
  fl.forEach((i,k)=>{
   const ph=el('div',{className:'ph'},[img(i.thumb||i.image,i.title,k<2,i.thumb?i.thumb2:''),i.video?el('span',{className:'play','aria-hidden':'true'}):null]);
   if(/^#[0-9a-f]{6}$/i.test(i.color||''))ph.style.setProperty('--c',i.color);
   const b=el('button',{className:'item',type:'button','aria-label':'Buka '+(i.title||'karya')},[ph,el('b',{text:i.title}),el('small',{text:i.category})]);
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
   m.onclick=()=>{const open=extra[0].hidden,y=m.getBoundingClientRect().top;extra.forEach(x=>{x.hidden=!open;x.classList.add('in')});m.textContent=open?'Tampilkan lebih sedikit':'Lihat lebih banyak';m.classList.toggle('quiet',open);m.classList.toggle('ghost',!open);if(!open)scrollBy({top:m.getBoundingClientRect().top-y,behavior:'instant'})};
   g.append(m);
  }
  if(vl)g.append(el('div',{className:'vids'},[el('h3',{text:'Video'}),vl]));
  dyn(g,nv?3:fl.length,2,3,3);
  g.removeAttribute('aria-busy');
  if(first){first=0;[...g.children].forEach((n,k)=>{n.classList.add('rv');n.style.setProperty('--i',k%3);rv(n)})}
 };
 if(items.length>6||items.some(i=>i.inall===0))seg($('#flt'),['Semua',...used],(i,init)=>init?draw(i):swap($('#grid'),()=>draw(i)));
 else{$('#flt').remove();draw(0)}

 // harga
 const cats=K.items||[],ev=$('#ev');
 let evTouched=false;
 ev.addEventListener('change',()=>{evTouched=true});
 cats.forEach(c=>ev.append(el('option',{text:c.title})));
 ev.append(el('option',{text:'Lainnya'}));
 const order=(c,v,r)=>wa(`Halo ${B}, saya ingin memesan ${c.title}${v.name?' ('+v.name+')':''}, pilihan ${r.label}. Tanggal acara: `);
 const view=(c,v)=>{
  const cols=c.columns||[],box=el('div');
  if(cols.length>1){
   const g=el('div',{className:'cards dyn p'});
   (v.rows||[]).forEach(r=>{
    const vs=r.values||[];
    const card=el('div',{className:'pc'},[el('h4',{text:nb(r.label)})]);
    cols.forEach((n,i)=>{
     const hl=/include/i.test(n);
     card.append(el('div',{className:'pr'+(hl?' hl':'')},[
      el('span',{},[
       document.createTextNode(hl?'Paket lengkap':n),
       hl?el('span',{className:'pr-badge',text:'Lebih hemat'}):null,
       hl?el('small',{text:'Foto + video'}):null
      ]),
      el('b',{text:fmt(val(vs[i]))})
     ]));
    });
    card.append(el('a',{className:'btn',href:order(c,v,r),target:'_blank',rel:'noopener noreferrer',text:'Booking paket ini'}));
    g.append(card);
   });
   dyn(g,g.children.length,1,3,3);
   box.append(g);
  }else{
   const l=el('div',{className:'ls'});
   (v.rows||[]).forEach(r=>l.append(el('div',{className:'li'},[
    el('span',{text:nb(r.label)}),
    el('b',{text:fmt(val((r.values||[])[0]))}),
    el('a',{className:'btn sm',href:order(c,v,r),target:'_blank',rel:'noopener noreferrer',text:'Booking'})
   ])));
   box.append(l);
  }
  return box;
 };
 const showCat=n=>{
  const c=cats[n],pb=$('#pb'),vs=c.variants||[],tot=vs.reduce((a,v)=>a+(v.rows||[]).length,0);
  if(!evTouched&&c&&c.title)ev.value=c.title;
  pb.replaceChildren(c.subtitle?el('p',{text:c.subtitle}):null);
  if(tot===1&&(c.columns||[]).length<=1){
   const v=vs.find(x=>(x.rows||[]).length),r=v.rows[0];
   pb.append(el('div',{className:'one'},[
    el('span',{text:nb(r.label)}),
    el('b',{text:fmt(val((r.values||[])[0]))}),
    c.note?el('em',{className:'nt',text:nb(c.note)}):null,
    el('a',{className:'btn',href:order(c,v,r),target:'_blank',rel:'noopener noreferrer',text:'Booking'})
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

 // ulasan (butuh /api dari Worker; kalau API tidak ada, section tetap tersembunyi)
 const api=(u,o)=>fetch(u,o).then(async r=>{let d=null;try{d=await r.json()}catch(_){}return{ok:r.ok,status:r.status,data:d}}).catch(()=>({ok:false,status:0,data:null}));
 (async()=>{
  const rsec=$('#ulasan'),ask=location.hash==='#ulasan',r0=await api('/api/reviews?limit=6');
  if(!r0.ok||!r0.data||!Array.isArray(r0.data.items))return;
  const D=r0.data;
  rsec.hidden=false;
  const nvu=$('#nvu');if(nvu)nvu.hidden=false;
  const stars=n=>el('span',{className:'stars',role:'img','aria-label':n+' dari 5 bintang'},[document.createTextNode('\u2605'.repeat(n)),el('i',{text:'\u2605'.repeat(5-n)})]);
  const card=r=>{
   const d=new Date(r.date*1000),init=(r.name||'D').trim().charAt(0).toUpperCase();
   return el('article',{className:'rw-card'},[
    stars(r.rating),
    el('p',{text:r.text}),
    el('small',{},[
     el('span',{className:'rw-av','aria-hidden':'true',text:init}),
     el('span',{},[el('b',{text:r.name}),document.createTextNode(' \u00B7 '+BL[d.getUTCMonth()].slice(0,3)+' '+d.getUTCFullYear())])
    ])
   ]);
  };
  if(D.count){
   $('#rs').append(el('b',{text:D.avg.toFixed(1).replace('.',',')}),stars(Math.round(D.avg)),el('span',{text:'dari '+D.count+' ulasan'}));
   countUp($('#rs b'),D.avg);
   D.items.forEach(r=>$('#rl').append(card(r)));dyn($('#rl'),$('#rl').children.length,1,2,3);
   let off=D.items.length;
   if(off<D.count){
    const first=off,more=el('button',{className:'btn ghost',type:'button',text:'Lihat lebih banyak'}),less=el('button',{className:'btn quiet',type:'button',text:'Tampilkan lebih sedikit'});
    less.hidden=true;
    const cards=()=>[...$('#rl').children],fit=()=>dyn($('#rl'),cards().filter(x=>!x.hidden).length,1,2,3);
    const sync=()=>{const shut=cards().some(x=>x.hidden);more.hidden=!shut&&off>=D.count;less.hidden=cards().filter(x=>!x.hidden).length<=first;fit()};
    more.onclick=async()=>{const shut=cards().filter(x=>x.hidden);if(shut.length){shut.forEach(x=>x.hidden=false);sync();return}more.disabled=true;const r=await api('/api/reviews?limit=20&offset='+off);if(r.ok&&r.data){r.data.items.forEach(x=>$('#rl').append(card(x)));off+=r.data.items.length;if(!r.data.items.length)off=D.count}more.disabled=false;sync()};
    less.onclick=()=>{const y=less.getBoundingClientRect().top;cards().forEach((x,i)=>x.hidden=i>=first);sync();scrollBy({top:more.getBoundingClientRect().top-y,behavior:'instant'})};
    $('#ra').append(more,less);
   }
  }else{$('#rs').remove();$('#rl').replaceChildren(el('p',{className:'rw-none',text:'Belum ada ulasan.'}))}

  const rf=$('#rf'),wr=el('button',{className:'btn ghost',type:'button',text:'Tulis ulasan','aria-expanded':'false'});
  const openForm=o=>{rf.hidden=!o;wr.setAttribute('aria-expanded',o);wr.textContent=o?'Batal menulis':'Tulis ulasan';wr.className='btn '+(o?'quiet':'ghost');if(o){rf.querySelectorAll('textarea').forEach(grow);rf.scrollIntoView({behavior:'smooth',block:'center'})}};
  wr.onclick=()=>openForm(rf.hidden);$('#ra').prepend(wr);if(ask)openForm(true);

  let rate=0;const sp=$('#sp'),spl=$('#spl');
  const sb=[1,2,3,4,5].map(n=>{
   const b=el('button',{type:'button',role:'radio','aria-checked':'false','aria-label':n+' bintang',text:'\u2605'});
   b.onclick=()=>{rate=n;sb.forEach((x,k)=>{x.classList.toggle('on',k<n);x.setAttribute('aria-checked',k===n-1)});if(spl)spl.textContent=RATE_LABELS[n];$('#er').textContent=''};
   b.onpointerenter=()=>{if(spl)spl.textContent=RATE_LABELS[n]};
   sp.append(b);return b;
  });
  sp.onpointerleave=()=>{if(spl)spl.textContent=RATE_LABELS[rate]||''};

  rf.onsubmit=async e=>{
   e.preventDefault();const f=e.target,er=$('#er'),btn=$('#rsb'),lb=btn.firstElementChild;
   if(f.n.value.trim().length<2){f.n.focus();er.textContent='Nama wajib diisi.';return}
   if(!rate){er.textContent='Pilih jumlah bintang.';return}
   if(f.t.value.trim().length<10){f.t.focus();er.textContent='Ulasan minimal 10 karakter.';return}
   btn.disabled=true;lb.textContent='Mengirim\u2026';er.textContent='';
   const r=await api('/api/reviews',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:f.n.value,rating:rate,text:f.t.value,website:f.website.value})});
   if(r.ok){const ok=el('p',{className:'rw-ok',role:'status'});ok.innerHTML='<svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7 12.5l3.2 3.2L17 9"/></svg>';ok.append(document.createTextNode('Terima kasih, ulasanmu sudah diterima dan akan muncul setelah kami setujui.'));rf.replaceChildren(ok)}
   else{er.textContent=(r.data&&r.data.message)||'Gagal mengirim. Coba lagi nanti.';btn.disabled=false;lb.textContent='Kirim ulasan'}
  };
 })();

 // tentang
 const ab=$('#ab');
 if(S.about_image){ab.classList.add('has');ab.append(img(S.about_image,B))}
 const pillars=el('div',{className:'ab-pillars'},[
  el('div',{className:'ab-pillar'},[el('b',{text:'Event & Upacara Adat'}),el('span',{text:'Dokumentasi rapi untuk ulang tahun, acara kantor, hingga upacara adat Bali.'})]),
  el('div',{className:'ab-pillar'},[el('b',{text:'Photoshoot & Potret'}),el('span',{text:'Sesi model, produk, villa/properti, kehamilan, wisuda, hingga buku tahunan.'})]),
  el('div',{className:'ab-pillar'},[el('b',{text:'Produksi Kreatif'}),el('span',{text:'Film pendek dan konten media sosial dengan arahan visual yang terkonsep.'})])
 ]);
 ab.append(el('div',{},[el('h2',{className:'h2',text:S.about_title}),el('p',{text:S.about_text}),pillars]));

 // kontak & tanggal
 const dt=$('#dt'),dw=$('#dw'),dh=$('#dh'),dcl=$('#dcl'),t0=new Date();
 const syncDate=()=>{const has=!!dt.value;dw.classList.toggle('has',has);dh.textContent=has?tgl(dt.value):'Pilih tanggal (opsional)';if(dcl)dcl.hidden=!has};
 dt.onchange=syncDate;
 dt.min=`${t0.getFullYear()}-${String(t0.getMonth()+1).padStart(2,'0')}-${String(t0.getDate()).padStart(2,'0')}`;
 if(dw)dw.addEventListener('click',e=>{if(e.target===dcl)return;try{if(dt.showPicker)dt.showPicker()}catch(_){}});
 if(dcl)dcl.onclick=e=>{e.preventDefault();e.stopPropagation();dt.value='';syncDate()};

 $('#f').onsubmit=e=>{
  e.preventDefault();const f=e.target,sb=$('#sb');
  window.open(wa(`Halo ${B}, saya ${f.n.value.trim()}. Saya ingin memesan jasa untuk ${f.e.value}`+(f.d.value?` pada ${tgl(f.d.value)}`:'')+'.'+(f.m.value.trim()?`\n${f.m.value.trim()}`:'')),'_blank','noopener');
  const st=sb.querySelector('span');st.textContent='Membuka WhatsApp\u2026';setTimeout(()=>st.textContent='Lanjut ke WhatsApp',2500);
 };

 $$('.rv').forEach(rv);
 $('#ft').textContent='\u00A9 '+new Date().getFullYear()+' '+B;
});

// lightbox
const lb=$('#lb'),FOC='button,iframe,[href],[tabindex]:not([tabindex="-1"])',INERT=['main','#hd','footer','#mbnav'];
let opener=null,lbHist=false;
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
 if(th&&!yt(i.video)&&ready(i.image)&&th.getClientRects().length){tag(th);morph(()=>{th.style.viewTransitionName='';show(k);tag($('#lbc img'))})}
 else show(k);
}
function show(n){
 const first=!lb.classList.contains('on');if(first)opener=document.activeElement;
 cur=(n+list.length)%list.length;
 const i=list[cur],id=yt(i.video),im=el('img',{src:okimg(i.image)?i.image:'',alt:i.title||''});
 $('#lbc').replaceChildren(
  id?el('iframe',{src:'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1',referrerpolicy:'strict-origin-when-cross-origin',allow:'autoplay; encrypted-media; fullscreen',title:i.title||'Video'}):im,
  el('p',{id:'lbt',text:(i.title||'')+(i.category?(i.title?' \u00B7 ':'')+i.category:'')+(list.length>1?' \u00B7 '+(cur+1)+' dari '+list.length:'')})
 );
 lb.classList.toggle('one',list.length<2);lb.classList.add('on');document.body.classList.add('lock');inert(true);
 if(first){if(!lbHist){history.pushState({lb:1},'');lbHist=true}setTimeout(()=>lb.classList.contains('on')&&lb.querySelector('.x').focus({preventScroll:true}),40)}
 if(list.length>1){pre(cur+1);pre(cur-1)}
}
const closeNow=pop=>{
 if(!lb.classList.contains('on'))return;
 lb.classList.remove('on');document.body.classList.remove('lock');inert(false);
 if(lbHist){lbHist=false;if(pop!==true)history.back()}
 if(opener&&opener.isConnected)opener.focus({preventScroll:true});opener=null;
 setTimeout(()=>{if(!lb.classList.contains('on'))$('#lbc').replaceChildren()},350);
};
const close=pop=>{
 if(!lb.classList.contains('on'))return;
 const li=$('#lbc img'),btn=listBtns[cur],th=btn&&btn.querySelector('img'),r=th&&th.getBoundingClientRect();
 if(li&&r&&r.bottom>0&&r.top<innerHeight&&!yt((list[cur]||{}).video)){tag(li);morph(()=>{li.style.viewTransitionName='';closeNow(pop);tag(th)})}
 else closeNow(pop);
};
addEventListener('popstate',()=>close(true));
lb.onclick=e=>{const c=e.target.classList;if(e.target.id==='lb'||c.contains('x'))close();else if(c.contains('pv'))show(cur-1);else if(c.contains('nx'))show(cur+1)};
let tx=0,ty=0;
lb.addEventListener('touchstart',e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
lb.addEventListener('touchend',e=>{
 const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;
 if(dy>90&&Math.abs(dy)>Math.abs(dx)*1.3){close();return}
 if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)&&list.length>1)show(cur+(dx<0?1:-1));
});
addEventListener('keydown',e=>{
 if(!lb.classList.contains('on'))return;
 if(e.key==='Escape')close();
 if(e.key==='ArrowLeft')show(cur-1);
 if(e.key==='ArrowRight')show(cur+1);
 if(e.key==='Tab'){const f=[...lb.querySelectorAll(FOC)].filter(x=>!x.disabled&&x.getClientRects().length),a=document.activeElement,i=f.indexOf(a);if(!f.length)return;if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&(i<0||i===f.length-1)){e.preventDefault();f[0].focus()}}
});

// tema
const root=document.documentElement,tc=$('#tc');
const sync=()=>tc.content=root.dataset.theme==='light'?'#fbf8f1':'#0f0d08';sync();
const setTheme=(t,save)=>{root.dataset.theme=t;if(save){try{localStorage.setItem('theme',t)}catch(e){}}sync()};
const switchTheme=(t,save)=>{if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion:reduce)').matches)document.startViewTransition(()=>setTheme(t,save));else{root.classList.add('tx');setTheme(t,save);setTimeout(()=>root.classList.remove('tx'),600)}};
matchMedia('(prefers-color-scheme:light)').addEventListener('change',e=>{let t=null;try{t=localStorage.getItem('theme')}catch(_){}if(!t)switchTheme(e.matches?'light':'dark',false)});
$('#tt').onclick=()=>{const t=$('#tt');t.classList.remove('spin');void t.offsetWidth;t.classList.add('spin');switchTheme(root.dataset.theme==='light'?'dark':'light',true)};
addEventListener('storage',e=>{if(e.key==='theme'&&(e.newValue==='light'||e.newValue==='dark')&&root.dataset.theme!==e.newValue)setTheme(e.newValue,false)});

// jaring pengaman reveal
const rescue=()=>$$('.rv:not(.in)').forEach(n=>{const r=n.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0)n.classList.add('in')});
setTimeout(rescue,2500);let rt;addEventListener('scroll',()=>{clearTimeout(rt);rt=setTimeout(rescue,900)},{passive:true});

// auto-grow textarea + penghitung karakter
const grow=t=>{if(!t.getClientRects().length)return;t.style.height='auto';t.style.height=(t.scrollHeight+t.offsetHeight-t.clientHeight)+'px'};
const TAS=new Set();addEventListener('resize',()=>TAS.forEach(t=>t.isConnected?grow(t):TAS.delete(t)));
$$('textarea[maxlength]').forEach(t=>{
 const max=+t.maxLength,min=+(t.dataset.min||0),cc=el('small',{className:'cc'},[el('span',{text:min?'Minimal '+min+' karakter':'Maksimal '+max+' karakter'}),el('span',{className:'cn2'})]),n=cc.lastChild;
 const upd=()=>{const l=t.value.length;n.textContent=l+'/'+max;cc.classList.toggle('near',l>=max*.9&&l<max);cc.classList.toggle('full',l>=max);grow(t)};
 t.addEventListener('input',upd);t.form&&t.form.addEventListener('reset',()=>setTimeout(upd));t.after(cc);TAS.add(t);upd();
});

// progress scroll di header
const hd=$('#hd');let tk=0;
const prog=()=>{tk=0;const h=document.documentElement.scrollHeight-innerHeight;hd.style.setProperty('--p',h>0?Math.min(1,scrollY/h).toFixed(4):0);hd.classList.toggle('s',scrollY>20)};
addEventListener('scroll',()=>{if(!tk){tk=1;requestAnimationFrame(prog)}},{passive:true});prog();

// scroll-spy untuk desktop nav (#nv) dan mobile bottom nav (#mbnav)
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
  const y=scrollY+((document.querySelector('header')||{}).offsetHeight||64)+44;let found=null;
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

// validasi form halus
const unbad=t=>{t.classList.remove('bad');const m=t.closest('label');m&&m.querySelector('.bad-msg')?.remove()};
document.addEventListener('invalid',e=>{
 e.preventDefault();const t=e.target,l=t.closest('label');unbad(t);t.classList.add('bad');
 if(l){const m=document.createElement('span');m.className='bad-msg';m.setAttribute('role','alert');m.textContent='Bagian ini belum diisi dengan benar.';l.append(m)}
 if(t===t.form?.querySelector(':invalid'))t.focus();
},true);
document.addEventListener('input',e=>{if(e.target.classList.contains('bad'))unbad(e.target)});
