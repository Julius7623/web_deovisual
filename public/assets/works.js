(()=>{const CATS=['Ulang Tahun','Event','Upacara','Photoshoot','Graduation','Yearbook','Mingle Booth','Creative Production'];
let queue=[],busy=false;
const auth=()=>({authorization:'Bearer '+tok});
// WebP lossy: mutu 82 (foto) / 78 (kecil), turun hanya kalau berkas masih terlalu besar
let enc;
const encoder=()=>enc||(enc=Promise.all([import('/vendor/webp_enc.js'),import('/vendor/webp_meta.js')]).then(async([m,d])=>({lib:await m.default(),def:d.defaultOptions})));
const shrink=async(file,side,limit,quality)=>{const {lib,def}=await encoder(),bm=await createImageBitmap(file,{imageOrientation:'from-image'});let s=Math.min(1,side/Math.max(bm.width,bm.height)),q=quality;
 for(;;){const c=document.createElement('canvas');c.width=Math.round(bm.width*s);c.height=Math.round(bm.height*s);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(bm,0,0,c.width,c.height);
  const out=lib.encode(x.getImageData(0,0,c.width,c.height).data,c.width,c.height,{...def,quality:q,use_sharp_yuv:1});
  if(out.length<=limit)return{blob:new Blob([out],{type:'image/webp'}),canvas:c};
  if(q>70)q-=4;else s*=.85}};
const field=(text,node)=>el('label',{text},[node]);
const nameBox=v=>{const i=el('input',{type:'text',maxlength:'60',placeholder:'Contoh: Wisuda Ayu'});i.value=v||'';return i};
const catBox=v=>{const c=el('select',{},[...new Set([...CATS,v||CATS[0]])].map(c=>el('option',{text:c})));c.value=v||CATS[0];return c};
const paint=()=>{const q=$('#wq');q.replaceChildren(...queue.map(it=>it.node));$('#wu').hidden=!queue.length;$('#wu').textContent='Unggah '+queue.length+' foto ke web'};
$('#vc').append(...CATS.map(c=>el('option',{text:c})));
$('#vb').onclick=async()=>{const u=$('#vu'),t=$('#vt'),b=$('#vb');if(!u.value.trim()||!t.value.trim()){toast('Isi link dan nama video dulu.');(u.value.trim()?t:u).focus();return}
 b.disabled=true;b.textContent='Menambahkan…';const d=new FormData();d.append('video',u.value.trim());d.append('title',t.value.trim());d.append('category',$('#vc').value);
 const r=await fetch('/api/admin/works',{method:'POST',headers:auth(),body:d}).catch(()=>null),x=r&&await r.json().catch(()=>null);
 b.disabled=false;b.textContent='Tambahkan video';if(!r||!r.ok){toast((x&&x.message)||'Gagal. Cek internet lalu coba lagi.');return}u.value=t.value='';toast('Video sudah tampil di web.');list()};
$('#wf').onchange=async e=>{const files=[...e.target.files];e.target.value='';
 for(const f of files){try{const t=await shrink(f,800,290000,78),full=await shrink(f,2000,900000,82);
  const title=nameBox(),cat=catBox(),it={title,cat,full:full.blob,thumb:t.blob};t.canvas.className='prev';
  const rm=el('button',{type:'button',className:'b b-del',text:'Batalkan foto ini'});rm.onclick=()=>{queue=queue.filter(x=>x!==it);paint()};
  it.node=el('article',{className:'rc'},[t.canvas,field('Nama foto',title),field('Masuk ke kategori',cat),rm]);queue.push(it);paint()}
  catch(_){toast('Foto "'+f.name+'" tidak bisa dibuka. Coba format JPG.')}}};
$('#wu').onclick=async()=>{if(busy)return;const empty=queue.find(i=>!i.title.value.trim());if(empty){toast('Isi nama foto dulu.');empty.title.focus();return}
 busy=true;const btn=$('#wu');btn.disabled=true;let ok=0;
 for(const it of [...queue]){btn.textContent='Mengunggah… jangan tutup halaman';const d=new FormData();d.append('title',it.title.value.trim());d.append('category',it.cat.value);d.append('full',it.full,'f.webp');d.append('thumb',it.thumb,'t.webp');
  const r=await fetch('/api/admin/works',{method:'POST',headers:auth(),body:d}).catch(()=>null);if(!r||!r.ok){toast('Gagal mengunggah. Cek internet lalu coba lagi.');break}queue=queue.filter(x=>x!==it);ok++}
 busy=false;btn.disabled=false;paint();if(ok)toast(ok+' foto sudah tampil di web.');list()};
const list=async()=>{const box=$('#wl'),r=await call('/api/works');const items=(r.data&&r.data.items)||[];
 if(!items.length){box.replaceChildren(el('div',{className:'empty'},[el('b',{text:'Belum ada foto yang diunggah'}),el('p',{text:'Foto yang kamu unggah muncul di sini.'})]));return}
 const send=async(id,method,body,ok)=>{const x=await call('/api/admin/works/'+id,{method,body:body&&JSON.stringify(body)});toast(x.ok?ok:'Gagal. Coba lagi.');if(x.ok)list()};
 box.replaceChildren(...items.map((w,i)=>{const title=nameBox(w.title),cat=catBox(w.category),btn=(text,cls,fn)=>{const b=el('button',{type:'button',className:cls,text});b.onclick=fn;return b};
  const arrow=(dir,off,label)=>{const b=el('button',{type:'button',className:'mv '+dir,'aria-label':label+' '+w.title});b.disabled=off;b.onclick=async()=>{box.querySelectorAll('.mv').forEach(x=>x.disabled=true);const x=await call('/api/admin/works/'+w.id,{method:'PATCH',body:JSON.stringify({move:dir})});if(!x.ok)toast('Gagal memindahkan. Coba lagi.');list()};return b};
  const edit=el('div',{className:'wx'},[field('Nama',title),field('Kategori',cat),
   btn('Simpan','b b-pri',()=>send(w.id,'PATCH',{title:title.value,category:cat.value},'Perubahan disimpan.')),
   btn('Hapus dari web','b del',async()=>{if(await ask('Hapus "'+w.title+'"?','Akan hilang dari web dan tidak bisa dikembalikan.','Ya, hapus',true))send(w.id,'DELETE',null,'Sudah dihapus.')})]);edit.hidden=true;
  const ub=btn('Ubah','ub',()=>{edit.hidden=!edit.hidden;ub.textContent=edit.hidden?'Ubah':'Tutup'});
  return el('div',{className:'wi'},[el('div',{className:'wt'},[el('div',{className:'mvs'},[arrow('up',!i,'Naikkan'),arrow('down',i===items.length-1,'Turunkan')]),el('img',{src:w.thumb,alt:'',loading:'lazy'}),el('span',{},[el('b',{text:w.title}),el('small',{text:(w.video?'Video · ':'')+w.category})]),ub]),edit])}))};
$('#vo').onclick=()=>{const p=$('#vp');p.hidden=!p.hidden;$('#vo').setAttribute('aria-expanded',String(!p.hidden));$('#vo').textContent=p.hidden?'Upload Video':'Tutup Video'};
const show=w=>{$('#vw').hidden=!w;$('#vr').hidden=w;$('#mw').className='tab'+(w?' on':'');$('#mr').className='tab'+(w?'':' on');if(w)list()};
$('#mw').onclick=()=>show(true);$('#mr').onclick=()=>show(false)})();
