const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
// Tinggi kolom mengikuti isi, dengan batas karakter yang terlihat.
for (const field of $$('textarea[maxlength]')) {
  const counter = document.getElementById(field.getAttribute('aria-describedby'));
  const resize = () => {
    if (!field.getClientRects().length) return;
    field.style.height = 'auto';
    field.style.height = field.scrollHeight + 3 + 'px';
  };
  const update = () => {
    if (counter) counter.textContent = field.value.length + ' / ' + field.maxLength + ' karakter';
    resize();
  };
  field.addEventListener('input', update);
  field.addEventListener('focus', resize);
  window.addEventListener('resize', resize);
  update();
}
const el=(t,o={},k=[])=>{const e=document.createElement(t);for(const a in o){if(a==='text')e.textContent=o[a];else if(a==='className')e.className=o[a];else e.setAttribute(a,o[a])}[].concat(k).forEach(c=>c&&e.append(c));return e};
const get=u=>fetch(u).then(r=>r.ok?r.json():null).catch(()=>null);
const CATS=["Wedding","Pernikahan Adat","Ulang Tahun","Upacara","Yearbook","Graduation","Mingle Booth","Lainnya"];
const NB='\u00A0',yt=u=>{const m=(u||'').match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/);return m&&m[1]};
const safe=u=>/^https?:\/\//.test(u||'');
const nb=s=>String(s||'').replace(/(\d)\s+(jam|hari|menit|rb|jt)\b/gi,'$1'+NB+'$2');
const unit=u=>u.toLowerCase()==='k'?'rb':'jt';
const fmt=s=>{s=String(s||'').trim();let m=s.match(/^(\d+(?:[.,]\d+)?)\s*(k|jt)$/i);if(m)return'Rp'+NB+m[1]+NB+unit(m[2]);m=s.match(/^(\d+)\s*[-\u2013]\s*(\d+)\s*(k|jt)$/i);if(m)return'Rp'+NB+m[1]+'\u2013'+m[2]+NB+unit(m[3]);return s};
const val=x=>typeof x==='string'?x:(x&&x.harga)||'';
const BL=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const tgl=d=>{const m=(d||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?`${+m[3]} ${BL[+m[2]-1]} ${m[1]}`:d};
// reveal
const io='IntersectionObserver'in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px',threshold:.05}):null;
const rv=n=>io?io.observe(n):n.classList.add('in');
if(io)document.documentElement.classList.add('reveal-ready');
$$('.rv').forEach(rv);
// image dengan fade-in
const okimg=u=>/^(\/(?!\/)|https?:\/\/)/.test(u||'');
const img=(src,alt,eager)=>{const i=el('img',{className:'im',src:okimg(src)?src:'',alt,loading:eager?'eager':'lazy',decoding:'async'});if(eager)i.setAttribute('fetchpriority','high');const f=()=>i.classList.add('ld');i.onload=f;i.onerror=f;if(i.complete)f();return i};
// segmented control dengan thumb bergeser
const seg=(box,names,fn,first=0)=>{box.replaceChildren();box.classList.remove('ready');box.setAttribute('role','tablist');const th=el('i',{className:'th'});box.append(th);
 const mv=()=>{const b=box.querySelector('button.on');if(!b)return;th.style.width=b.offsetWidth+'px';th.style.transform=`translateX(${b.offsetLeft}px)`};
 const ov=()=>{box.classList.toggle('mL',box.scrollLeft>4);box.classList.toggle('mR',box.scrollLeft+box.clientWidth<box.scrollWidth-4)};
 const btns=[];
 const pick=(i,user)=>{btns.forEach((x,k)=>{x.classList.toggle('on',k===i);x.setAttribute('aria-selected',k===i);x.tabIndex=k===i?0:-1});mv();if(user){btns[i].scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'});fn(i,false)}};
 names.forEach((n,i)=>{const b=el('button',{type:'button',role:'tab',text:n});b.onclick=()=>{if(!b.classList.contains('on'))pick(i,true)};btns.push(b);box.append(b)});
 box.onkeydown=e=>{const k=btns.findIndex(x=>x.classList.contains('on'));let j=-1;if(e.key==='ArrowRight')j=(k+1)%btns.length;if(e.key==='ArrowLeft')j=(k-1+btns.length)%btns.length;if(j>=0){e.preventDefault();pick(j,true);btns[j].focus()}};
 box.addEventListener('scroll',ov,{passive:true});
 pick(first,false);fn(first,true);requestAnimationFrame(()=>{mv();ov();requestAnimationFrame(()=>box.classList.add('ready'))});addEventListener('resize',()=>{mv();ov()})};
const swaps = new WeakMap();
const swap = async (box, render) => {
  const previous = swaps.get(box);
  if (previous) previous.cancel();
  if (!box.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    render();
    return;
  }
  const fade = box.animate([{opacity: 1}, {opacity: 0}], {
    duration: 100, easing: 'ease-out', fill: 'forwards'
  });
  swaps.set(box, fade);
  try { await fade.finished; } catch (_) { return; }
  if (swaps.get(box) !== fade) return;
  const height = box.offsetHeight;
  fade.cancel();
  render();
  const nextHeight = box.offsetHeight;
  box.style.overflow = 'clip';
  const enter = box.animate([
    {height: height + 'px', opacity: 0},
    {height: nextHeight + 'px', opacity: 1}
  ], {duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)'});
  swaps.set(box, enter);
  try { await enter.finished; } catch (_) {}
  if (swaps.get(box) === enter) {
    box.style.overflow = '';
    swaps.delete(box);
  }
};
let list=[],cur=0;
Promise.all([get('/content/settings.json'),get('/content/portfolio.json'),get('/content/packages.json')]).then(([S,P,K])=>{
 const portfolioFailed=!P, packagesFailed=!K;
 S=S||{};P=P||{};K=K||{};
 const B=S.brand||'Studio',num=(S.whatsapp||'').replace(/\D/g,'');
 const wa=t=>`https://wa.me/${num}?text=${encodeURIComponent(t)}`;
 document.title=B+' | Foto, Video & Produksi Kreatif';
 document.querySelector('meta[name=description]').content=S.seo_description||'';
 $('#logo').textContent=B;
 if(S.intro)$('#intro').textContent=S.intro;
 if(num)$('#hwa').href=wa(S.wa_greeting||'');
 if(safe(S.instagram))$('#ig').href=S.instagram;else $('#mw').remove();
 const ld=el('script',{type:'application/ld+json'});ld.textContent=JSON.stringify({'@context':'https://schema.org','@type':'ProfessionalService',name:B,description:S.seo_description||'',telephone:'+'+num,sameAs:[S.instagram,S.tiktok,S.youtube].filter(safe),areaServed:'Bali'});document.head.append(ld);
 // karya
 const items=P.items||[],used=CATS.filter(c=>items.some(i=>i.category===c));
 const hi=S.hero_image;if(hi){
  const hero=$('#hero-image');hero.src=hi;hero.alt='Karya pilihan '+B;
  $('#hero-caption').textContent=B;
 }
 const unavailable=(box,message)=>{
  const retry=el('button',{className:'btn ghost sm',type:'button',text:'Muat ulang halaman'});
  retry.onclick=()=>location.reload();
  box.replaceChildren(el('div',{className:'load-message',role:'status'},[el('p',{text:message}),retry]));
 };
 const draw=n=>{const c=['Semua',...used][n],g=$('#grid');g.setAttribute('aria-busy','false');g.removeAttribute('aria-label');g.replaceChildren();const fl=items.filter(i=>c==='Semua'||i.category===c);
  if(!fl.length)g.append(el('p',{className:'empty',text:'Belum ada karya di kategori ini.'}));
  fl.forEach((i,k)=>{const b=el('button',{className:'item',type:'button','aria-label':'Buka '+i.title},[el('div',{className:'ph'},[img(i.thumb||i.image,i.title,k<2),i.video?el('span',{className:'play',text:'Video'}):null]),el('b',{text:i.title}),el('small',{text:i.category})]);b.onclick=()=>{list=fl;show(k)};g.append(b)})};
 if(portfolioFailed){$('#flt').remove();$('#grid').setAttribute('aria-busy','false');unavailable($('#grid'),'Karya belum berhasil dimuat.')}
 else if(items.length>6)seg($('#flt'),['Semua',...used],(i,init)=>init?draw(i):swap($('#grid'),()=>draw(i)));else{$('#flt').remove();draw(0)}
 // harga
 
 const cats=K.items||[],ev=$('#ev');cats.forEach(c=>ev.append(el('option',{text:c.title})));ev.append(el('option',{text:'Lainnya'}));
 const order=(c,v,r)=>wa(`Halo ${B}, saya ingin memesan ${c.title}${v.name?' ('+v.name+')':''}, pilihan ${r.label}. Tanggal acara: `);
 const view=(c,v)=>{const cols=c.columns||[],box=el('div');
  if(cols.length>1){const g=el('div',{className:'cards'});
   (v.rows||[]).forEach(r=>{const vs=r.values||[];const card=el('div',{className:'pc'},[el('h4',{text:nb(r.label)})]);
    cols.forEach((n,i)=>{const hl=/include/i.test(n);card.append(el('div',{className:'pr'+(hl?' hl':'')},[el('span',{},[document.createTextNode(n),hl?el('small',{text:'Foto + video'}):null]),el('b',{text:fmt(val(vs[i]))})]))});
    card.append(el('a',{className:'btn',href:order(c,v,r),target:'_blank',rel:'noopener noreferrer',text:'Pesan paket ini'}));g.append(card)});box.append(g)}
  else{const l=el('div',{className:'ls'});(v.rows||[]).forEach(r=>l.append(el('div',{className:'li'},[el('span',{text:nb(r.label)}),el('b',{text:fmt(val((r.values||[])[0]))}),el('a',{className:'btn sm',href:order(c,v,r),target:'_blank',rel:'noopener noreferrer',text:'Pesan'})])));box.append(l)}
  return box};
 const showCat=n=>{const c=cats[n],pb=$('#pb'),vs=c.variants||[],tot=vs.reduce((a,v)=>a+(v.rows||[]).length,0);pb.replaceChildren(c.subtitle?el('p',{text:c.subtitle}):null);
  if(tot===1&&(c.columns||[]).length<=1){const v=vs.find(x=>(x.rows||[]).length),r=v.rows[0];pb.append(el('div',{className:'one'},[el('span',{text:nb(r.label)}),el('b',{text:fmt(val((r.values||[])[0]))}),c.note?el('em',{className:'nt',text:nb(c.note)}):null,el('a',{className:'btn',href:order(c,v,r),target:'_blank',rel:'noopener noreferrer',text:'Pesan'})]))}
  else if(c.tabs&&vs.length>1){const sg=el('div',{className:'seg sg'}),box=el('div',{className:'sw'});pb.append(sg,box);seg(sg,vs.map(v=>v.name),(k,init)=>init?box.replaceChildren(view(c,vs[k])):swap(box,()=>box.replaceChildren(view(c,vs[k]))))}
  else vs.forEach(v=>{if(v.name)pb.append(el('p',{className:'vn',text:v.name}));pb.append(view(c,v))});
  if(c.note&&!(tot===1&&(c.columns||[]).length<=1))pb.append(el('p',{className:'cn',text:nb(c.note)}))};
 $('#pb').replaceChildren();$('#pb').setAttribute('aria-busy','false');
 if(packagesFailed){$('#hp').remove();unavailable($('#pb'),'Paket belum berhasil dimuat.')}
 else if(cats.length)seg($('#hp'),cats.map(c=>c.title),(i,init)=>init?showCat(i):swap($('#pb'),()=>showCat(i)));
 else{$('#hp').remove();$('#pb').append(el('p',{className:'empty',text:'Belum ada paket tersedia.'}))}
 // ulasan (butuh /api dari Worker; kalau API tidak ada, section tetap tersembunyi)
 const api=(u,o)=>fetch(u,o).then(async r=>{let d=null;try{d=await r.json()}catch(_){}return{ok:r.ok,status:r.status,data:d}}).catch(()=>({ok:false,status:0,data:null}));
 (async()=>{
  const rsec=$('#ulasan'),ask=location.hash==='#ulasan',r0=await api('/api/reviews?limit=6');
  if(!r0.ok||!r0.data||!Array.isArray(r0.data.items))return;
  const D=r0.data;
  rsec.hidden=false;
  const stars=n=>el('span',{className:'stars',role:'img','aria-label':n+' dari 5 bintang'},[document.createTextNode('\u2605'.repeat(n)),el('i',{text:'\u2605'.repeat(5-n)})]);
  const card=r=>{const d=new Date(r.date*1000);return el('article',{className:'rw-card'},[stars(r.rating),el('p',{text:r.text}),el('small',{},[el('b',{text:r.name}),document.createTextNode(' \u00B7 '+BL[d.getUTCMonth()].slice(0,3)+' '+d.getUTCFullYear())])])};
  if(D.count){
   $('#rs').append(el('b',{text:D.avg.toFixed(1).replace('.',',')}),stars(Math.round(D.avg)),el('span',{text:'dari '+D.count+' ulasan'}));
   D.items.forEach(r=>$('#rl').append(card(r)));
   let off=D.items.length;
   if(off<D.count){const more=el('button',{className:'btn ghost',type:'button',text:'Lihat lebih banyak'});more.onclick=async()=>{more.disabled=true;const r=await api('/api/reviews?limit=20&offset='+off);if(r.ok&&r.data){r.data.items.forEach(x=>$('#rl').append(card(x)));off+=r.data.items.length}if(!r.ok||off>=D.count)more.remove();else more.disabled=false};$('#ra').append(more)}
  }else{$('#rs').remove();$('#rl').replaceChildren(el('p',{className:'rw-none',text:'Belum ada ulasan.'}))}
  const rf=$('#rf'),wr=el('button',{className:'btn ghost',type:'button',text:'Tulis ulasan','aria-expanded':'false'});
  const openForm=o=>{rf.hidden=!o;wr.setAttribute('aria-expanded',o);if(o)rf.scrollIntoView({behavior:'smooth',block:'center'})};
  wr.onclick=()=>openForm(rf.hidden);$('#ra').prepend(wr);if(ask)openForm(true);
  let rate=0;const sp=$('#sp'),sb=[1,2,3,4,5].map(n=>{const b=el('button',{type:'button',role:'radio','aria-checked':'false','aria-label':n+' bintang',text:'\u2605'});b.onclick=()=>{rate=n;sb.forEach((x,k)=>{x.classList.toggle('on',k<n);x.setAttribute('aria-checked',k===n-1)});$('#er').textContent=''};sp.append(b);return b});
  rf.onsubmit=async e=>{e.preventDefault();const f=e.target,er=$('#er'),btn=$('#rsb'),lb=btn.firstElementChild;
   if(f.n.value.trim().length<2){f.n.focus();er.textContent='Nama wajib diisi.';return}
   if(!rate){er.textContent='Pilih jumlah bintang.';return}
   if(f.t.value.trim().length<10){f.t.focus();er.textContent='Ulasan minimal 10 karakter.';return}
   btn.disabled=true;lb.textContent='Mengirim\u2026';er.textContent='';
   const r=await api('/api/reviews',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:f.n.value,rating:rate,text:f.t.value,website:f.website.value})});
   if(r.ok){rf.replaceChildren(el('p',{className:'rw-ok',role:'status',text:'Terima kasih, ulasanmu sudah diterima dan akan tampil setelah dikonfirmasi.'}))}
   else{er.textContent=(r.data&&r.data.message)||'Gagal mengirim. Coba lagi nanti.';btn.disabled=false;lb.textContent='Kirim ulasan'}};
 })();
 // tentang
 const ab=$('#ab');ab.replaceChildren();if(S.about_image){ab.classList.add('has');ab.append(img(S.about_image,B))}
 ab.append(el('div',{},[el('p',{className:'eyebrow',text:'Tentang studio'}),el('h2',{className:'h2',text:S.about_title||'Tentang kami'}),el('p',{className:'about-copy',text:S.about_text||'Studio foto dan video untuk dokumentasi acara.'})]));
 // kontak
 const dt=$('#dt'),t0=new Date();dt.onchange=()=>{dt.parentElement.classList.toggle('has',!!dt.value);$('#dh').textContent=dt.value?tgl(dt.value):'Pilih tanggal'};dt.min=`${t0.getFullYear()}-${String(t0.getMonth()+1).padStart(2,'0')}-${String(t0.getDate()).padStart(2,'0')}`;
 $('#f').onsubmit=e=>{e.preventDefault();const f=e.target,sb=$('#sb');
  window.open(wa(`Halo ${B}, saya ${f.n.value.trim()}. Saya ingin memesan jasa untuk ${f.e.value}`+(f.d.value?` pada ${tgl(f.d.value)}`:'')+'.'+(f.m.value.trim()?`\n${f.m.value.trim()}`:'')),'_blank','noopener');
  const st=sb.querySelector('span');st.textContent='Membuka WhatsApp\u2026';setTimeout(()=>st.textContent='Lanjut ke WhatsApp',2500)};
 
 $('#ft').textContent='\u00A9 '+new Date().getFullYear()+' '+B;
});
// lightbox
const lb=$('#lb');
function show(n){cur=(n+list.length)%list.length;const i=list[cur],id=yt(i.video),im=el('img',{src:okimg(i.image)?i.image:'',alt:i.title});
 $('#lbc').replaceChildren(id?el('iframe',{src:'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1',referrerpolicy:'strict-origin-when-cross-origin',allow:'autoplay; encrypted-media; fullscreen',title:i.title}):im,el('p',{id:'lbt',text:i.title+(i.category?' \u00B7 '+i.category:'')+(list.length>1?' \u00B7 '+(cur+1)+' dari '+list.length:'')}));
 lb.classList.add('on');document.body.classList.add('lock')}
const close=()=>{lb.classList.remove('on');document.body.classList.remove('lock');setTimeout(()=>{if(!lb.classList.contains('on'))$('#lbc').replaceChildren()},350)};
lb.onclick=e=>{const c=e.target.classList;if(e.target.id==='lb'||c.contains('x'))close();else if(c.contains('pv'))show(cur-1);else if(c.contains('nx'))show(cur+1)};
let tx=0;lb.addEventListener('touchstart',e=>{tx=e.touches[0].clientX},{passive:true});
lb.addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-tx;if(Math.abs(d)>60&&list.length>1)show(cur+(d<0?1:-1))});
addEventListener('keydown',e=>{if(e.key==='Escape')close();if(!lb.classList.contains('on'))return;if(e.key==='ArrowLeft')show(cur-1);if(e.key==='ArrowRight')show(cur+1)});
// tema
const root=document.documentElement,tc=$('#tc');
const sync=()=>tc.content=root.dataset.theme==='light'?'#faf7f1':'#0d0c0a';sync();
matchMedia('(prefers-color-scheme:light)').addEventListener('change',e=>{let t=null;try{t=localStorage.getItem('theme')}catch(_){}if(!t){root.dataset.theme=e.matches?'light':'dark';sync()}});
$('#tt').onclick=()=>{const t=root.dataset.theme==='light'?'dark':'light';root.classList.add('tx');root.dataset.theme=t;try{localStorage.setItem('theme',t)}catch(e){}sync();setTimeout(()=>root.classList.remove('tx'),500)};
const hd=$('#hd');addEventListener('scroll',()=>hd.classList.toggle('s',scrollY>20),{passive:true});
const menu=$('#menu-toggle');
const setMenu=open=>{
  hd.classList.toggle('menu-open',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'Tutup navigasi':'Buka navigasi');
};
menu.onclick=()=>setMenu(menu.getAttribute('aria-expanded')!=='true');
$('#nv').addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});
document.addEventListener('click',e=>{if(!hd.contains(e.target))setMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&hd.classList.contains('menu-open')){setMenu(false);menu.focus()}
});
matchMedia('(min-width: 701px)').addEventListener('change',e=>{if(e.matches)setMenu(false)});
if('IntersectionObserver'in window){
 const links=$$('#nv a');const so=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(a=>a.hash==='#'+e.target.id?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))}),{rootMargin:'-45% 0px -50% 0px'});
 ['karya','tentang','harga','kontak'].forEach(id=>so.observe($('#'+id)));
 }
