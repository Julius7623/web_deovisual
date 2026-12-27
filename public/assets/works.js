(()=>{const CATS=['Event','Wedding','Pernikahan Adat','Ulang Tahun','Upacara','Photoshoot','Yearbook','Graduation','Mingle Booth','Creative Production','Lainnya'];
let queue=[],busy=false;
const auth=()=>({authorization:'Bearer '+tok});
const markBad=inp=>{if(!inp)return;inp.classList.add('bad');shakeEl(inp);inp.focus()};
// WebP sweet-spot untuk D1 5GB Free Tier: foto 1600px <= 380KB (q80), thumb 720px <= 120KB (q76)
let enc;
const encoder=()=>enc||(enc=Promise.all([import('/vendor/webp_enc.js'),import('/vendor/webp_meta.js')]).then(async([m,d])=>({lib:await m.default(),def:d.defaultOptions})).catch(()=>null));
const toNativeWebp=(c,q)=>new Promise(res=>c.toBlob(b=>res(b&&b.type==='image/webp'?b:null),'image/webp',q/100));
const shrink=async(file,side,limit,quality)=>{
 const wasm=await encoder(),bm=await createImageBitmap(file,{imageOrientation:'from-image'}).catch(()=>createImageBitmap(file));
 try{
  let s=Math.min(1,side/Math.max(bm.width,bm.height)),q=quality;
  for(let step=0;step<24;step++){
   const c=document.createElement('canvas');c.width=Math.max(1,Math.round(bm.width*s));c.height=Math.max(1,Math.round(bm.height*s));
   const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(bm,0,0,c.width,c.height);
   let blob=null;
   if(wasm){
    const out=wasm.lib.encode(x.getImageData(0,0,c.width,c.height).data,c.width,c.height,{...wasm.def,quality:q,use_sharp_yuv:1});
    if(out)blob=new Blob([out],{type:'image/webp'});
   }else{
    blob=await toNativeWebp(c,q);
   }
   if(!blob)throw new Error('encode');
   if(blob.size<=limit)return{blob,canvas:c};
   if(q>66)q-=4;else s*=.85;
  }
  throw new Error('limit');
 }finally{bm.close()}
};
const field=(text,node)=>el('label',{text},[node]);
const nameBox=v=>{const i=el('input',{type:'text',maxlength:'60',placeholder:'Contoh: Wisuda Ayu'});i.value=v||'';i.addEventListener('input',()=>i.classList.remove('bad'));return i};
const catBox=v=>{const c=el('select',{},[...new Set([...CATS,v||CATS[0]])].map(c=>el('option',{text:c})));c.value=v||CATS[0];return c};
const paint=()=>{const q=$('#wq');q.replaceChildren(...queue.map(it=>it.node));$('#wu').hidden=!queue.length;$('#wu').textContent='Upload '+queue.length+' foto ke web'};
$('#vc').append(...CATS.map(c=>el('option',{text:c})));
$('#vu').addEventListener('input',()=>$('#vu').classList.remove('bad'));
$('#vt').addEventListener('input',()=>$('#vt').classList.remove('bad'));
$('#vb').onclick=async()=>{const u=$('#vu'),t=$('#vt'),b=$('#vb');
 if(!u.value.trim()){markBad(u);toast('Isi link YouTube dulu.','err');return}
 if(!t.value.trim()){markBad(t);toast('Isi nama video dulu.','err');return}
 b.disabled=true;b.textContent='Menambahkan…';const d=new FormData();d.append('video',u.value.trim());d.append('title',t.value.trim());d.append('category',$('#vc').value);
 const r=await fetch('/api/admin/works',{method:'POST',headers:auth(),body:d}).catch(()=>null),x=r&&await r.json().catch(()=>null);
 b.disabled=false;b.textContent='Tambahkan video';
 if(r&&r.status===401){logout(why(r));return}
 if(!r||!r.ok){toast((x&&x.message)||'Gagal. Cek internet lalu coba lagi.','err');return}u.value=t.value='';toast('Video sudah tampil di web.');list()};
$('#wf').onchange=async e=>{const files=[...e.target.files];e.target.value='';
 if(!files.length)return;
 if(busy){toast('Tunggu upload selesai dulu.','err');return}
 const pickLab=$('.pick span');const prevTxt=pickLab?pickLab.textContent:'Upload Foto';
 if(pickLab)pickLab.textContent='Menyiapkan…';
 for(const f of files){
  if(f.size>25*1024*1024){toast('File "'+f.name+'" terlalu besar (maks 25 MB).','err');continue}
  try{const t=await shrink(f,720,120000,76),full=await shrink(f,1600,380000,80);
  const title=nameBox(),cat=catBox(),it={title,cat,full:full.blob,thumb:t.blob};t.canvas.className='prev';
  const rm=el('button',{type:'button',className:'b b-del'},[ic('ic-trash','ic-s'),el('span',{text:'Batalkan foto ini'})]);rm.onclick=()=>{queue=queue.filter(x=>x!==it);paint()};
  it.node=el('article',{className:'rc'},[t.canvas,field('Nama foto',title),field('Masuk ke kategori',cat),rm]);queue.push(it);paint()}
  catch(_){toast('Foto "'+f.name+'" tidak bisa dibuka. Coba format JPG.','err')}}
 if(pickLab)pickLab.textContent=prevTxt};
$('#wu').onclick=async()=>{if(busy)return;const empty=queue.find(i=>!i.title.value.trim());if(empty){markBad(empty.title);toast('Isi nama foto dulu.','err');return}
 busy=true;const btn=$('#wu');btn.disabled=true;let ok=0;const total=queue.length;
 for(const it of [...queue]){btn.textContent=`Mengupload ${ok+1}/${total}… jangan tutup halaman`;const d=new FormData();d.append('title',it.title.value.trim());d.append('category',it.cat.value);d.append('full',it.full,'f.webp');d.append('thumb',it.thumb,'t.webp');
  const r=await fetch('/api/admin/works',{method:'POST',headers:auth(),body:d}).catch(()=>null),x=r&&await r.json().catch(()=>null);
  if(r&&r.status===401){busy=false;btn.disabled=false;paint();logout(why(r));return}
  if(!r||!r.ok){toast((x&&x.message)||'Gagal upload. Cek internet lalu coba lagi.','err');break}queue=queue.filter(x=>x!==it);ok++}
 busy=false;btn.disabled=false;paint();if(ok){toast(ok+' foto sudah tampil di web.');list()}};
let lastWorkSig='';
const list=async(force=false)=>{const box=$('#wl');
 if(!box.children.length)box.replaceChildren(el('div',{className:'empty'},[el('p',{text:'Memuat karya\u2026'})]));
 const r=await call('/api/works');
 if(!r.ok){lastWorkSig='';const rt=el('button',{type:'button',className:'b b-sec',text:'Coba lagi'});rt.onclick=()=>list(true);box.replaceChildren(el('div',{className:'empty'},[el('b',{text:'Gagal memuat karya'}),el('p',{text:'Periksa internet kamu lalu coba lagi.'}),rt]));return}
 const items=(r.data&&r.data.items)||[];
 const sig=JSON.stringify(items.map(w=>[w.id,w.title,w.category,w.video,w.inall]));
 if(!force&&sig===lastWorkSig&&box.querySelector('.zone'))return;
 lastWorkSig=sig;
 if(!items.length){box.replaceChildren(el('div',{className:'empty'},[el('b',{text:'Belum ada karya'}),el('p',{text:'Foto dan video yang kamu upload muncul di sini.'})]));return}
 const send=async(id,method,body,ok,srcBtn)=>{if(srcBtn)srcBtn.disabled=true;const x=await call('/api/admin/works/'+id,{method,body:body&&JSON.stringify(body)});if(x.status===401){logout(why(x));return}if(x.ok){toast(ok);list(true)}else{if(srcBtn)srcBtn.disabled=false;toast((x.data&&x.data.message)||'Gagal. Coba lagi.','err')}};
 const zone=(title,hint,rows,isAll)=>{const z=el('div',{className:'zone'},rows);z.dataset.all=isAll?'1':'';return[el('h3',{className:'zh',text:title}),el('p',{className:'zp',text:hint}),z]};
 const row=w=>{const title=nameBox(w.title),cat=catBox(w.category),btn=(text,cls,fn,iconId)=>{const b=el('button',{type:'button',className:cls},[iconId?ic(iconId,'ic-s'):null,el('span',{text})]);b.onclick=()=>fn(b);return b};
  const grip=el('button',{type:'button',className:'grip','aria-label':'Geser '+w.title+' (bisa juga pakai tombol panah)',title:'Geser untuk mengurutkan'});
  const edit=el('div',{className:'wx'},[field('Nama',title),field('Kategori',cat),
   btn('Simpan','b b-pri',b=>{if(!title.value.trim()){markBad(title);toast('Nama karya tidak boleh kosong.','err');return}send(w.id,'PATCH',{title:title.value.trim(),category:cat.value},'Perubahan disimpan.',b)},'ic-check'),
   btn('Hapus dari web','b del',async b=>{if(await ask('Hapus "'+w.title+'"?','Akan hilang dari web dan tidak bisa dikembalikan.','Ya, hapus',true))send(w.id,'DELETE',null,'Sudah dihapus.',b)},'ic-trash')]);edit.hidden=true;
  const ub=el('button',{type:'button',className:'ub',text:'Ubah','aria-expanded':'false'});
  ub.onclick=()=>{edit.hidden=!edit.hidden;ub.textContent=edit.hidden?'Ubah':'Tutup';ub.setAttribute('aria-expanded',String(!edit.hidden))};
  const r=el('div',{className:'wi'},[el('div',{className:'wt'},[el('img',{src:w.thumb,alt:'',loading:'lazy',draggable:'false'}),el('span',{},[el('b',{text:w.title}),el('small',{text:(w.video?'Video · ':'')+w.category})]),ub,grip]),edit]);
  r.dataset.id=w.id;grip.onpointerdown=e=>drag(e,r,grip);grip.onkeydown=e=>key(e,r,grip);return r};
 box.replaceChildren(...zone('Tampil di "Semua"','Tab pertama galeri. Geser ≡ untuk urutkan.',items.filter(w=>w.inall!==0).map(row),true),...zone('Hanya di kategori','Tampil saat kategorinya dipilih.',items.filter(w=>w.inall===0).map(row),false))};
let saving=Promise.resolve();
const state=()=>{const rows=[...$('#wl').querySelectorAll('.wi')];return JSON.stringify({order:rows.map(r=>+r.dataset.id),all:rows.filter(r=>r.parentNode.dataset.all).map(r=>+r.dataset.id)})};
const save=()=>{const body=state();saving=saving.then(async()=>{const x=await call('/api/admin/works',{method:'PATCH',body});if(x.status===401){logout(why(x));return}if(x.ok){lastWorkSig='';toast('Urutan disimpan.')}else{toast((x.data&&x.data.message)||'Gagal menyimpan urutan.','err');list(true)}})};
function drag(e,r,grip){if(e.button)return;e.preventDefault();const before=state(),off=e.clientY-r.getBoundingClientRect().top,id=e.pointerId;let y=e.clientY,raf;r.classList.add('drag');
 try{grip.setPointerCapture(id)}catch(_){}
 const place=()=>{r.style.transform='';const zones=[...$('#wl').querySelectorAll('.zone')];if(zones.length<2)return;const z=y<zones[1].previousElementSibling.previousElementSibling.getBoundingClientRect().top?zones[0]:zones[1];
  const next=[...z.children].find(c=>{if(c===r)return false;const b=c.getBoundingClientRect();return y<b.top+b.height/2})||null;
  if(r.parentNode!==z||r.nextElementSibling!==next)z.insertBefore(r,next);r.style.transform='translateY('+(y-off-r.getBoundingClientRect().top)+'px)'};
 const tick=()=>{const d=y<110?-9:y>innerHeight-80?9:0;if(d){scrollBy(0,d);place()}raf=requestAnimationFrame(tick)};tick();
 const move=v=>{if(v.pointerId===id){y=v.clientY;place()}};
 const end=v=>{if(v.pointerId!==id)return;cancelAnimationFrame(raf);try{if(grip.hasPointerCapture(id))grip.releasePointerCapture(id)}catch(_){}removeEventListener('pointermove',move);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);r.classList.remove('drag');r.style.transform='';if(state()!==before)save()};
 addEventListener('pointermove',move);addEventListener('pointerup',end);addEventListener('pointercancel',end)}
function key(e,r,grip){const up=e.key==='ArrowUp';if(!up&&e.key!=='ArrowDown')return;e.preventDefault();const zones=[...$('#wl').querySelectorAll('.zone')],z=r.parentNode,sib=up?r.previousElementSibling:r.nextElementSibling;
 if(sib)z.insertBefore(r,up?sib:sib.nextSibling);else if(up&&z===zones[1])zones[0].append(r);else if(!up&&z===zones[0])zones[1].prepend(r);else return;grip.focus();save()}
$('#vo').onclick=()=>{const p=$('#vp'),sp=$('#vo span');p.hidden=!p.hidden;$('#vo').setAttribute('aria-expanded',String(!p.hidden));if(sp)sp.textContent=p.hidden?'Upload Video':'Tutup Video'};
const show=w=>{$('#vw').hidden=!w;$('#vr').hidden=w;$('#mw').className='tab'+(w?' on':'');$('#mr').className='tab'+(w?'':' on');$('#mw').setAttribute('aria-selected',String(w));$('#mr').setAttribute('aria-selected',String(!w));if(w)list()};
$('#mw').onclick=()=>show(true);$('#mr').onclick=()=>show(false);
addEventListener('adm:logout',()=>{lastWorkSig='';queue=[];paint();$('#wl').replaceChildren();const p=$('#vp'),sp=$('#vo span');p.hidden=true;$('#vo').setAttribute('aria-expanded','false');if(sp)sp.textContent='Upload Video';$('#vu').value=$('#vt').value='';$('#vu').classList.remove('bad');$('#vt').classList.remove('bad');show(false)})})();
