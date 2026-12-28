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
let lastWorkSig='',workItems=[],wSelMode=false,wBulkBusy=false,listSeq=0,wQuery='',wCatFilter='';
const wSelected=new Set();
const visibleWorkItems=()=>{
 const q=wQuery.trim().toLowerCase();
 if(!q&&!wCatFilter)return workItems;
 return workItems.filter(w=>(!wCatFilter||w.category===wCatFilter)&&(!q||w.title.toLowerCase().includes(q)||w.category.toLowerCase().includes(q)));
};
const catDlg=$('#cat-dlg'),catSel=$('#cat-sel');
if(catSel)catSel.append(...CATS.map(c=>el('option',{text:c})));

const askCat=(count,defCat)=>new Promise(res=>{
 if(!catDlg||!catDlg.showModal){res(null);return}
 const prevFocus=document.activeElement;
 if(catDlg.open)catDlg.close();
 $('#cat-dp').textContent=`Pindahkan ${count} karya terpilih ke kategori:`;
 if(defCat&&CATS.includes(defCat))catSel.value=defCat;
 let done=false;
 const fin=v=>{if(done)return;done=true;if(catDlg.open)catDlg.close();if(prevFocus&&prevFocus.isConnected&&typeof prevFocus.focus==='function')prevFocus.focus({preventScroll:true});res(v)};
 $('#cat-no').onclick=()=>fin(null);
 $('#cat-ok').onclick=()=>fin(catSel.value);
 catDlg.oncancel=()=>fin(null);
 catDlg.onclick=e=>{if(e.target===catDlg)fin(null)};
 catDlg.showModal();catSel.focus();
});

const syncWorkHeader=()=>{
 const vw=$('#vw'),btn=$('#w-sel'),all=$('#w-all'),vis=visibleWorkItems(),has=vis.length>0;
 vw.classList.toggle('sel-mode',wSelMode);
 btn.hidden=!has&&!wSelMode;
 btn.textContent=wSelMode?'Selesai':'Pilih';
 btn.classList.toggle('is-done',wSelMode);
 all.hidden=!wSelMode||!has;
 const allPicked=has&&vis.every(w=>wSelected.has(w.id));
 all.textContent=allPicked?'Batal pilih':'Pilih semua';
};
const syncWorkRows=()=>{
 [...$('#wl').querySelectorAll('.wi')].forEach(n=>{
  const id=+n.dataset.id;if(!id)return;
  const on=wSelMode&&wSelected.has(id);
  n.classList.toggle('is-sel',on);
  if(wSelMode){n.setAttribute('role','checkbox');n.setAttribute('aria-checked',String(on));n.tabIndex=0}
  else{n.removeAttribute('role');n.removeAttribute('aria-checked');n.removeAttribute('tabindex')}
 });
};
const syncWorkBar=(progLabel)=>{
 if(!wSelMode)return;
 const picked=workItems.filter(w=>wSelected.has(w.id));
 const allCatOnly=picked.length>0&&picked.every(w=>w.inall===0);
 const zoneLabel=allCatOnly?'Tampil Semua':'Kategori Saja';
 selBar.open(picked.length,[
  {label:'Kategori',cls:'b-sec',ic:'ic-tag',busy:wBulkBusy,fn:()=>bulkWorkCat(picked)},
  {label:zoneLabel,cls:'b-sec',ic:allCatOnly?'ic-grid':'ic-eye-off',busy:wBulkBusy,fn:()=>bulkWorkZone(picked,allCatOnly)},
  {label:'Hapus',cls:'b-del',ic:'ic-trash',busy:wBulkBusy,fn:()=>bulkWorkDelete(picked)}
 ],progLabel);
};
const exitWorkSel=()=>{
 if(!wSelMode&&!wSelected.size)return;
 wSelMode=false;wSelected.clear();
 syncWorkHeader();syncWorkRows();selBar.close();
};
const enterWorkSel=()=>{
 if(!workItems.length||wBulkBusy)return;
 if(busy){toast('Tunggu upload selesai dulu.','err');return}
 $('#wl').querySelectorAll('.wx').forEach(x=>x.hidden=true);
 $('#wl').querySelectorAll('.ub').forEach(b=>{b.textContent='Ubah';b.setAttribute('aria-expanded','false')});
 wSelMode=true;wSelected.clear();
 syncWorkHeader();syncWorkRows();syncWorkBar();
};
$('#w-sel').onclick=()=>{if(wBulkBusy)return;if(wSelMode)exitWorkSel();else enterWorkSel()};
$('#w-all').onclick=()=>{
 if(wBulkBusy||!wSelMode)return;
 const vis=visibleWorkItems();
 const allPicked=vis.length&&vis.every(w=>wSelected.has(w.id));
 if(allPicked)vis.forEach(w=>wSelected.delete(w.id));
 else vis.forEach(w=>wSelected.add(w.id));
 syncWorkHeader();syncWorkRows();syncWorkBar();
};
addEventListener('keydown',e=>{if(e.key==='Escape'&&wSelMode&&!wBulkBusy&&!$('#dlg').open&&!(catDlg&&catDlg.open))exitWorkSel()});

async function bulkWorkCat(picked){
 if(!picked.length||wBulkBusy)return;
 const nextCat=await askCat(picked.length,picked[0].category);
 if(!nextCat)return;
 wBulkBusy=true;let ok=0;
 for(let i=0;i<picked.length;i++){
  const w=picked[i];
  syncWorkBar(`Menyimpan ${i+1}/${picked.length}…`);
  const r=await call('/api/admin/works/'+w.id,{method:'PATCH',body:JSON.stringify({title:w.title,category:nextCat})});
  if(r.status===401){wBulkBusy=false;logout(why(r));return}
  if(r.ok)ok++;else{toast((r.data&&r.data.message)||'Sebagian gagal disimpan.','err');break}
 }
 wBulkBusy=false;exitWorkSel();
 if(ok){toast(`${ok} karya dipindah ke ${nextCat}.`);list(true)}
}
async function bulkWorkZone(picked,toAll){
 if(!picked.length||wBulkBusy)return;
 wBulkBusy=true;
 syncWorkBar('Menyimpan urutan…');
 await saving;
 const ids=new Set(picked.map(w=>w.id));
 const order=workItems.map(w=>w.id);
 const all=workItems.filter(w=>ids.has(w.id)?toAll:w.inall!==0).map(w=>w.id);
 const r=await call('/api/admin/works',{method:'PATCH',body:JSON.stringify({order,all})});
 wBulkBusy=false;
 if(r.status===401){logout(why(r));return}
 exitWorkSel();
 if(r.ok){lastWorkSig='';toast(toAll?`${picked.length} karya tampil di "Semua".`:`${picked.length} karya dipindah ke "Hanya di kategori".`);await list(true)}
 else toast((r.data&&r.data.message)||'Gagal memindahkan karya.','err');
}
async function bulkWorkDelete(picked){
 if(!picked.length||wBulkBusy)return;
 if(!await ask(`Hapus ${picked.length} karya terpilih?`,'Semua karya yang dipilih akan hilang dari web dan tidak bisa dikembalikan.','Ya, hapus',true))return;
 wBulkBusy=true;let ok=0;
 for(let i=0;i<picked.length;i++){
  syncWorkBar(`Menghapus ${i+1}/${picked.length}…`);
  const r=await call('/api/admin/works/'+picked[i].id,{method:'DELETE'});
  if(r.status===401){wBulkBusy=false;logout(why(r));return}
  if(r.ok)ok++;else{toast((r.data&&r.data.message)||'Sebagian gagal dihapus.','err');break}
 }
 wBulkBusy=false;exitWorkSel();
 if(ok){toast(`${ok} karya dihapus.`);list(true)}
}

const renderWorkList=()=>{
 const box=$('#wl'),tools=$('#w-tools'),stat=$('#w-stat'),catSelEl=$('#w-cat');
 if(!workItems.length){
  if(tools)tools.hidden=true;
  box.replaceChildren(el('div',{className:'empty'},[el('b',{text:'Belum ada karya'}),el('p',{text:'Foto dan video yang kamu upload muncul di sini.'})]));
  syncWorkHeader();return;
 }
 if(tools)tools.hidden=false;
 const inAllCnt=workItems.filter(w=>w.inall!==0).length;
 const vidCnt=workItems.filter(w=>w.video).length;
 if(stat)stat.textContent=`${workItems.length} karya \u00B7 ${inAllCnt} di Semua`+(vidCnt?` \u00B7 ${vidCnt} video`:'');
 if(catSelEl){
  const counts=new Map();
  workItems.forEach(w=>counts.set(w.category,(counts.get(w.category)||0)+1));
  const usedCats=[...counts.keys()].sort((a,b)=>CATS.indexOf(a)-CATS.indexOf(b)||a.localeCompare(b,'id'));
  if(wCatFilter&&!counts.has(wCatFilter))wCatFilter='';
  catSelEl.replaceChildren(
   el('option',{value:'',text:`Semua kategori (${workItems.length})`}),
   ...usedCats.map(c=>el('option',{value:c,text:`${c} (${counts.get(c)})`}))
  );
  catSelEl.value=wCatFilter;
 }
 const q=wQuery.trim().toLowerCase(),filtering=Boolean(q||wCatFilter);
 const filtered=visibleWorkItems();
 const send=async(id,method,body,ok,srcBtn)=>{if(srcBtn)srcBtn.disabled=true;const x=await call('/api/admin/works/'+id,{method,body:body&&JSON.stringify(body)});if(x.status===401){logout(why(x));return}if(x.ok){toast(ok);list(true)}else{if(srcBtn)srcBtn.disabled=false;toast((x.data&&x.data.message)||'Gagal. Coba lagi.','err')}};
 const zone=(title,hint,rows,isAll)=>{const z=el('div',{className:'zone'},rows);z.dataset.all=isAll?'1':'';return[el('h3',{className:'zh',text:title}),el('p',{className:'zp',text:hint}),z]};
 const row=w=>{const title=nameBox(w.title),cat=catBox(w.category),btn=(text,cls,fn,iconId)=>{const b=el('button',{type:'button',className:cls},[iconId?ic(iconId,'ic-s'):null,el('span',{text})]);b.onclick=()=>fn(b);return b};
  const grip=filtering?null:el('button',{type:'button',className:'grip','aria-label':'Geser '+w.title+' (bisa juga pakai tombol panah)',title:'Geser untuk mengurutkan'});
  const edit=el('div',{className:'wx'},[field('Nama',title),field('Kategori',cat),
   btn('Simpan','b b-pri',b=>{if(!title.value.trim()){markBad(title);toast('Nama karya tidak boleh kosong.','err');return}send(w.id,'PATCH',{title:title.value.trim(),category:cat.value},'Perubahan disimpan.',b)},'ic-check'),
   btn('Hapus dari web','b del',async b=>{if(await ask('Hapus "'+w.title+'"?','Akan hilang dari web dan tidak bisa dikembalikan.','Ya, hapus',true))send(w.id,'DELETE',null,'Sudah dihapus.',b)},'ic-trash')]);edit.hidden=true;
  const ub=el('button',{type:'button',className:'ub',text:'Ubah','aria-expanded':'false'});
  ub.onclick=()=>{edit.hidden=!edit.hidden;ub.textContent=edit.hidden?'Ubah':'Tutup';ub.setAttribute('aria-expanded',String(!edit.hidden))};
  const ck=el('span',{className:'sel-ck','aria-hidden':'true'});
  const r=el('div',{className:'wi'},[el('div',{className:'wt'},[el('img',{src:w.thumb,alt:'',loading:'lazy',draggable:'false'}),el('span',{},[el('b',{text:w.title}),el('small',{text:(w.video?'Video \u00B7 ':'')+w.category+(filtering&&w.inall===0?' \u00B7 Kategori saja':'')})]),ub,grip,ck]),edit]);
  r.dataset.id=w.id;if(grip){grip.onpointerdown=e=>drag(e,r,grip);grip.onkeydown=e=>key(e,r,grip)}
  const toggle=()=>{if(!wSelMode||wBulkBusy)return;if(wSelected.has(w.id))wSelected.delete(w.id);else wSelected.add(w.id);syncWorkHeader();syncWorkRows();syncWorkBar()};
  r.onclick=e=>{if(!wSelMode)return;e.preventDefault();toggle()};
  r.onkeydown=e=>{if(wSelMode&&(e.key===' '||e.key==='Enter')){e.preventDefault();toggle()}};
  return r};
 if(filtering){
  if(!filtered.length){
   const clr=el('button',{type:'button',className:'b b-sec',text:'Tampilkan semua'});
   clr.onclick=()=>{wQuery='';wCatFilter='';if($('#w-q'))$('#w-q').value='';renderWorkList()};
   box.replaceChildren(el('div',{className:'empty'},[el('b',{text:'Tidak ada karya yang cocok'}),el('p',{text:'Coba kata kunci atau kategori lain.'}),clr]));
  }else{
   box.replaceChildren(...zone(`Hasil filter (${filtered.length})`,'Ubah atau pilih karya langsung; hapus filter untuk mengurutkan.',filtered.map(row),true));
  }
 }else{
  box.replaceChildren(...zone('Tampil di "Semua"','Tab pertama galeri. Geser \u2261 untuk urutkan.',workItems.filter(w=>w.inall!==0).map(row),true),...zone('Hanya di kategori','Tampil saat kategorinya dipilih.',workItems.filter(w=>w.inall===0).map(row),false));
 }
 syncWorkHeader();syncWorkRows();if(wSelMode)syncWorkBar();
};
$('#w-q')?.addEventListener('input',e=>{wQuery=e.target.value;renderWorkList()});
$('#w-cat')?.addEventListener('change',e=>{wCatFilter=e.target.value;renderWorkList()});

const list=async(force=false)=>{const box=$('#wl'),seq=++listSeq;
 if(!box.children.length)box.replaceChildren(el('div',{className:'empty'},[el('p',{text:'Memuat karya\u2026'})]));
 const r=await call('/api/admin/works');
 if(seq!==listSeq)return;
 if(r.status===401){logout(why(r));return}
 if(!r.ok){lastWorkSig='';workItems=[];if($('#w-tools'))$('#w-tools').hidden=true;syncWorkHeader();const rt=el('button',{type:'button',className:'b b-sec',text:'Coba lagi'});rt.onclick=()=>list(true);box.replaceChildren(el('div',{className:'empty'},[el('b',{text:'Gagal memuat karya'}),el('p',{text:'Periksa internet kamu lalu coba lagi.'}),rt]));return}
 const items=(r.data&&r.data.items)||[];
 workItems=items;
 const valid=new Set(items.map(w=>w.id));
 [...wSelected].forEach(id=>{if(!valid.has(id))wSelected.delete(id)});
 if(!items.length&&wSelMode)exitWorkSel();
 const sig=JSON.stringify(items.map(w=>[w.id,w.title,w.category,w.video,w.inall]));
 if(!force&&sig===lastWorkSig&&box.querySelector('.zone')){syncWorkHeader();syncWorkRows();if(wSelMode)syncWorkBar();return}
 lastWorkSig=sig;
 renderWorkList()};
let saving=Promise.resolve();
const state=()=>{const rows=[...$('#wl').querySelectorAll('.wi')];return JSON.stringify({order:rows.map(r=>+r.dataset.id),all:rows.filter(r=>r.parentNode.dataset.all).map(r=>+r.dataset.id)})};
const save=()=>{const body=state();saving=saving.then(async()=>{const x=await call('/api/admin/works',{method:'PATCH',body});if(x.status===401){logout(why(x));return}if(x.ok){lastWorkSig='';const p=JSON.parse(body),allSet=new Set(p.all);workItems.forEach(w=>{w.inall=allSet.has(w.id)?1:0});toast('Urutan disimpan.')}else{toast((x.data&&x.data.message)||'Gagal menyimpan urutan.','err');list(true)}})};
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
const showTab=tab=>{
 exitWorkSel();
 dispatchEvent(new CustomEvent('adm:tab',{detail:tab}));
 $('#vr').hidden=tab!=='r';
 $('#vw').hidden=tab!=='w';
 $('#vm').hidden=tab!=='m';
 [['mr','r'],['mw','w'],['mm','m']].forEach(([id,k])=>{
  const b=$('#'+id);if(!b)return;
  b.className='tab'+(tab===k?' on':'');
  b.setAttribute('aria-selected',String(tab===k));
 });
 if(tab==='w')list();
};
$('#mr').onclick=()=>showTab('r');
$('#mw').onclick=()=>showTab('w');
$('#mm').onclick=()=>showTab('m');
addEventListener('adm:logout',()=>{exitWorkSel();lastWorkSig='';workItems=[];wQuery='';wCatFilter='';if($('#w-q'))$('#w-q').value='';if($('#w-tools'))$('#w-tools').hidden=true;syncWorkHeader();queue=[];paint();$('#wl').replaceChildren();const p=$('#vp'),sp=$('#vo span');p.hidden=true;$('#vo').setAttribute('aria-expanded','false');if(sp)sp.textContent='Upload Video';$('#vu').value=$('#vt').value='';$('#vu').classList.remove('bad');$('#vt').classList.remove('bad');showTab('r')});
})();
