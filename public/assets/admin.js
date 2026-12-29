const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const el=(t,o={},k=[])=>{const e=document.createElement(t);for(const a in o){if(a==='text')e.textContent=o[a];else if(a==='className')e.className=o[a];else e.setAttribute(a,o[a])}[].concat(k).forEach(c=>c&&e.append(c));return e};
const ic=(id,cls='ic-s')=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('class',cls);s.setAttribute('aria-hidden','true');const u=document.createElementNS('http://www.w3.org/2000/svg','use');u.setAttribute('href','#'+id);s.append(u);return s};
const KEY='adm';let tok='',cur='pending',firstTabPick=true,activeTab='h';
const readTok=()=>{try{return localStorage.getItem(KEY)||sessionStorage.getItem(KEY)||''}catch(_){return''}};
const saveTok=(t,keep)=>{try{localStorage.removeItem(KEY);sessionStorage.removeItem(KEY);(keep?localStorage:sessionStorage).setItem(KEY,t)}catch(_){}};
const clearTok=()=>{try{localStorage.removeItem(KEY);sessionStorage.removeItem(KEY)}catch(_){}};

/*API*/
const call=async(p,o={})=>{try{const h={...(o.headers||{}),authorization:'Bearer '+tok};if(o.body&&!h['content-type'])h['content-type']='application/json';const r=await fetch(p,{cache:'no-store',...o,headers:h});let d=null;try{d=await r.json()}catch(_){}return{ok:r.ok,status:r.status,data:d}}catch(_){return{ok:false,status:0,data:null}}};
/*END API*/

const STAT={
 pending:{lab:'Menunggu',hint:'Ulasan baru yang menunggu persetujuan.',empty:['Belum ada ulasan baru','Ulasan baru dari pengunjung akan muncul di sini.']},
 approved:{lab:'Tampil',hint:'Ulasan aktif yang sedang tampil di website.',empty:['Belum ada ulasan tampil','Ulasan yang kamu setujui akan muncul di sini.']},
 hidden:{lab:'Tersembunyi',hint:'Tersimpan di arsip, tidak tampil di website.',empty:['Tidak ada yang disembunyikan','Ulasan yang disembunyikan masuk ke sini.']}
};
const HR_ID=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
const BL_ID=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const fmtDay=s=>{const m=String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return s;const d=new Date(+m[1],+m[2]-1,+m[3]);return `${HR_ID[d.getDay()]}, ${+m[3]} ${BL_ID[+m[2]-1]} ${m[1]}`};
const tgl=t=>new Date(t*1000).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'});
const why=r=>r.status===429?'Terlalu banyak percobaan salah. Tunggu 15 menit.':r.status===401?'Kata sandi salah. Periksa lagi huruf besar dan kecilnya.':r.status===503?'Kata sandi admin belum diatur di Cloudflare. Hubungi pemilik web.':r.status===0?'Tidak bisa terhubung. Periksa internet kamu lalu coba lagi.':'Ada masalah di server. Coba lagi sebentar lagi.';

let tt;
const toast=(m,type='ok')=>{
 const t=$('#toast');if(!t)return;
 t.replaceChildren(ic(type==='err'?'ic-alert':'ic-check','ic-s'),el('span',{text:m}));
 t.classList.toggle('is-err',type==='err');
 t.classList.add('show');clearTimeout(tt);
 tt=setTimeout(()=>t.classList.remove('show'),2800);
};
const shakeEl=n=>{if(!n)return;n.classList.remove('shake');void n.offsetWidth;n.classList.add('shake')};
const setLoginErr=m=>{
 const er=$('#le'),pw=$('#pwb');
 if(m){er.replaceChildren(ic('ic-alert','ic-s'),el('span',{text:m}));pw.classList.add('bad');shakeEl(pw)}
 else{er.replaceChildren();pw.classList.remove('bad')}
};
const view=v=>{
 $('#loading').hidden=v!=='loading';
 $('#login').hidden=v!=='login';
 $('#panel').hidden=v!=='panel';
 $('#out').hidden=v!=='panel';
 document.body.classList.toggle('in-app',v==='panel');
};

const selBar={
 open(count,actions,label){
  const bar=$('#sel-bar'),cnt=$('#sel-cnt'),box=$('#sel-acts'),menu=$('.menu'),pnl=$('#panel');
  if(menu)menu.hidden=true;
  if(pnl)pnl.classList.add('has-sel');
  bar.hidden=false;
  cnt.textContent=label||(count+' dipilih');
  cnt.classList.toggle('has',count>0||!!label);
  box.replaceChildren(...actions.map(a=>{
   const b=el('button',{type:'button',className:'b '+a.cls},[a.ic?ic(a.ic,'ic-s'):null,el('span',{text:a.label})]);
   b.disabled=!count||!!a.busy;
   b.onclick=a.fn;
   return b;
  }));
 },
 close(){
  const bar=$('#sel-bar'),menu=$('.menu'),pnl=$('#panel');
  if(bar)bar.hidden=true;
  if(menu)menu.hidden=false;
  if(pnl)pnl.classList.remove('has-sel');
 }
};

// Navigasi terpadu (Sidebar Desktop + Tab Bar Mobile)
const nav={
 go(tab){
  if(!['h','w','r','d','m'].includes(tab))return;
  activeTab=tab;
  exitRevSel();
  dispatchEvent(new CustomEvent('adm:tab',{detail:tab}));
  [['vh','h'],['vw','w'],['vr','r'],['vd','d'],['vm','m']].forEach(([id,k])=>{
   const sec=$('#'+id);if(sec)sec.hidden=tab!==k;
  });
  $$('[data-tab]').forEach(b=>{
   const on=b.dataset.tab===tab;
   b.classList.toggle('on',on);
   b.setAttribute('aria-selected',String(on));
  });
  if(tab==='r')load();
  scrollTo({top:0,behavior:'instant'});
 },
 badge(tab,val,tone=''){
  const b=$(`[data-badge="${tab}"]`);
  if(b){
   const show=val!==''&&val!=null&&val!==0&&val!=='0';
   b.hidden=!show;
   b.textContent=show?String(val):'';
   b.className='nb'+(tone?' '+tone:'');
  }
  const d=$(`[data-dot="${tab}"]`);
  if(d)d.hidden=tone!=='warn'||!val;
 }
};
$$('[data-tab]').forEach(b=>{b.onclick=()=>nav.go(b.dataset.tab)});
$$('[data-go]').forEach(b=>{b.onclick=()=>nav.go(b.dataset.go)});

// Studio Overview (Beranda) — 100% real-time dari data D1
const dashState={works:null,reviews:null,avail:null,pkg:null};
const renderOverview=()=>{
 const hr=new Date().getHours();
 const greet=hr<11?'Selamat pagi':hr<15?'Selamat siang':hr<18?'Selamat sore':'Selamat malam';
 if($('#h-greet'))$('#h-greet').textContent=greet;

 // 1. KPI Karya
 if(dashState.works){
  const ws=dashState.works,inAll=ws.filter(w=>w.inall!==0).length,vids=ws.filter(w=>w.video).length;
  if($('#k-w'))$('#k-w').textContent=String(ws.length);
  if($('#k-ws'))$('#k-ws').textContent=`${inAll} di Semua`+(vids?` \u00B7 ${vids} video`:'');
  nav.badge('w',ws.length||'');
 }
 // 2. KPI Ulasan
 if(dashState.reviews){
  const {counts,items}=dashState.reviews;
  if($('#k-r'))$('#k-r').textContent=String(counts.approved);
  const krs=$('#k-rs');
  if(krs){
   if(counts.pending>0){krs.textContent=`${counts.pending} menunggu persetujuan`;krs.className='is-wa'}
   else{krs.textContent='Semua ulasan terkelola';krs.className='is-ok'}
  }
  nav.badge('r',counts.pending>0?counts.pending:(counts.approved||''),counts.pending>0?'warn':'');
 }
 // 3. KPI Jadwal
 if(dashState.avail){
  const {items,today}=dashState.avail;
  const up=items.filter(it=>!today||it.day>=today);
  if($('#k-d'))$('#k-d').textContent=String(up.length);
  if($('#k-ds'))$('#k-ds').textContent=up.length?fmtDay(up[0].day):'Semua tanggal tersedia';
  nav.badge('d',up.length||'');
 }
 // 4. KPI Harga & Promo
 if(dashState.pkg){
  const {data,custom}=dashState.pkg;
  const promo=(data&&data.note||'').trim(),cats=(data&&data.items&&data.items.length)||6;
  if($('#k-m'))$('#k-m').textContent=promo?'Promo':`${cats} paket`;
  const kms=$('#k-ms');
  if(kms){
   if(promo){kms.textContent=promo;kms.className='is-ok'}
   else{kms.textContent=custom?'Tarif kustom aktif':'Tarif bawaan aktif';kms.className=''}
  }
  nav.badge('m',promo?'Promo':'',promo?'ok':'');
 }

 // Feed Status & Jadwal Terdekat
 const feed=$('#ov-feed');if(!feed)return;
 const nodes=[];
 if(dashState.reviews){
  const {counts,items}=dashState.reviews;
  if(counts.pending>0){
   const goBtn=el('button',{type:'button',className:'b b-pri',text:'Tinjau sekarang'});
   goBtn.onclick=()=>{cur='pending';firstTabPick=false;nav.go('r')};
   nodes.push(el('div',{className:'ov-alert'},[
    el('div',{},[el('b',{text:`${counts.pending} ulasan baru menunggu`}),el('small',{text:'Setujui agar tampil di halaman utama.'})]),
    goBtn
   ]));
  }else{
   nodes.push(el('div',{className:'ov-ok'},[ic('ic-check','ic-s'),el('span',{text:'Tidak ada ulasan yang menunggu moderasi.'})]));
  }
  const sample=items&&items[0];
  if(sample&&counts.pending===0){
   nodes.push(el('p',{className:'ov-sec-h',text:'Ulasan terbaru'}));
   nodes.push(el('div',{className:'ov-quote'},[
    el('p',{text:'\u201C'+sample.text+'\u201D'}),
    el('small',{text:`\u2605 ${sample.rating} \u00B7 ${sample.name}`})
   ]));
  }
 }
 if(dashState.avail){
  const {items,today}=dashState.avail;
  const up=items.filter(it=>!today||it.day>=today).slice(0,3);
  nodes.push(el('p',{className:'ov-sec-h',text:'Jadwal penuh terdekat'}));
  if(up.length){
   nodes.push(el('div',{className:'ov-list'},up.map(it=>el('div',{className:'ov-row'},[el('b',{text:fmtDay(it.day)}),el('small',{text:it.note||'Penuh'})]))));
  }else{
   nodes.push(el('div',{className:'ov-list'},[el('div',{className:'ov-row'},[el('span',{className:'mu',text:'Belum ada tanggal penuh — semua jadwal terbuka.'})])]));
  }
 }
 if(nodes.length)feed.replaceChildren(...nodes);
};
const dash={set(k,v){dashState[k]=v;renderOverview()}};

const copyReviewLink=async(btn,defTxt)=>{
 const link=location.origin+'/#ulasan';
 const msg=`Halo! Terima kasih sudah mempercayakan dokumentasi ke Deo Visual. Kalau berkenan, boleh bantu tulis ulasan singkat di sini ya:\n${link}`;
 try{
  await navigator.clipboard.writeText(msg);
  if(btn&&defTxt){
   btn.replaceChildren(ic('ic-check','ic-s'),el('span',{text:'Disalin'}));
   setTimeout(()=>btn.replaceChildren(ic('ic-copy','ic-s'),el('span',{text:defTxt})),1800);
  }
  toast('Pesan & link minta ulasan disalin');
 }catch(_){toast('Gagal menyalin link.','err')}
};

$('#r-copy').onclick=()=>copyReviewLink($('#r-copy'),'Salin Link');
$('#qa-copy').onclick=()=>copyReviewLink();
const triggerPhotoUpload=()=>{nav.go('w');$('#wf')?.click()};
$('#qa-up').onclick=triggerPhotoUpload;
$('#qa-photo').onclick=triggerPhotoUpload;

// ---------- Ulasan (Moderasi & Multi-Select) ----------
let revSelMode=false,revBusy=false,revItems=[];
const revSelected=new Set();
const syncRevHeader=()=>{
 const vr=$('#vr'),btn=$('#r-sel'),all=$('#r-all'),has=revItems.length>0;
 vr.classList.toggle('sel-mode',revSelMode);
 btn.hidden=!has&&!revSelMode;
 btn.textContent=revSelMode?'Selesai':'Pilih';
 btn.classList.toggle('is-done',revSelMode);
 all.hidden=!revSelMode||!has;
 const allPicked=has&&revItems.every(it=>revSelected.has(it.id));
 all.textContent=allPicked?'Batal pilih':'Pilih semua';
};
const syncRevCards=()=>{
 [...$('#list').children].forEach(n=>{
  const id=+n.dataset.id;if(!id)return;
  const on=revSelMode&&revSelected.has(id);
  n.classList.toggle('is-sel',on);
  if(revSelMode){n.setAttribute('role','checkbox');n.setAttribute('aria-checked',String(on));n.tabIndex=0}
  else{n.removeAttribute('role');n.removeAttribute('aria-checked');n.removeAttribute('tabindex')}
 });
};
const syncRevBar=(progLabel)=>{
 if(!revSelMode)return;
 const ids=[...revSelected];
 const acts=[];
 if(cur!=='approved')acts.push({label:'Tampilkan',cls:'b-pri',ic:'ic-check',busy:revBusy,fn:()=>bulkRevStatus(ids,'approved')});
 if(cur!=='hidden')acts.push({label:'Sembunyikan',cls:'b-sec',ic:'ic-eye-off',busy:revBusy,fn:()=>bulkRevStatus(ids,'hidden')});
 acts.push({label:'Hapus',cls:'b-del',ic:'ic-trash',busy:revBusy,fn:()=>bulkRevDelete(ids)});
 selBar.open(ids.length,acts,progLabel);
};
const exitRevSel=()=>{
 if(!revSelMode&&!revSelected.size)return;
 revSelMode=false;revSelected.clear();
 syncRevHeader();syncRevCards();selBar.close();
};
const enterRevSel=()=>{
 if(!revItems.length||revBusy)return;
 revSelMode=true;revSelected.clear();
 syncRevHeader();syncRevCards();syncRevBar();
};
$('#r-sel').onclick=()=>{if(revBusy)return;if(revSelMode)exitRevSel();else enterRevSel()};
$('#r-all').onclick=()=>{
 if(revBusy||!revSelMode)return;
 const allPicked=revItems.length&&revItems.every(it=>revSelected.has(it.id));
 revSelected.clear();
 if(!allPicked)revItems.forEach(it=>revSelected.add(it.id));
 syncRevHeader();syncRevCards();syncRevBar();
};
addEventListener('keydown',e=>{if(e.key==='Escape'&&revSelMode&&!revBusy&&!$('#dlg').open&&!$('#cat-dlg').open)exitRevSel()});

async function bulkRevStatus(ids,status){
 if(!ids.length||revBusy)return;
 const verb=status==='approved'?'Menampilkan':'Menyembunyikan';
 const label=status==='approved'?'tampil di web':'disembunyikan';
 revBusy=true;let ok=0;
 for(let i=0;i<ids.length;i++){
  syncRevBar(`${verb} ${i+1}/${ids.length}…`);
  const r=await call('/api/admin/reviews/'+ids[i],{method:'PATCH',body:JSON.stringify({status})});
  if(r.status===401){revBusy=false;logout(why(r));return}
  if(r.ok)ok++;else{toast((r.data&&r.data.message)||'Sebagian gagal disimpan.','err');break}
 }
 revBusy=false;exitRevSel();
 if(ok){toast(`${ok} ulasan ${label}.`);lastDrawSig='';await load()}
}
async function bulkRevDelete(ids){
 if(!ids.length||revBusy)return;
 if(!await ask(`Hapus ${ids.length} ulasan terpilih?`,'Semua ulasan yang dipilih akan dihapus selamanya dan tidak bisa dikembalikan.','Ya, hapus',true))return;
 revBusy=true;let ok=0;
 for(let i=0;i<ids.length;i++){
  syncRevBar(`Menghapus ${i+1}/${ids.length}…`);
  const r=await call('/api/admin/reviews/'+ids[i],{method:'DELETE'});
  if(r.status===401){revBusy=false;logout(why(r));return}
  if(r.ok)ok++;else{toast((r.data&&r.data.message)||'Sebagian gagal dihapus.','err');break}
 }
 revBusy=false;exitRevSel();
 if(ok){toast(`${ok} ulasan dihapus.`);lastDrawSig='';await load()}
}

const logout=m=>{
 exitRevSel();selBar.close();clearTok();tok='';cur='pending';firstTabPick=true;lastDrawSig='';revItems=[];
 dashState.works=dashState.reviews=dashState.avail=dashState.pkg=null;
 ['w','r','d','m'].forEach(k=>nav.badge(k,''));
 syncRevHeader();view('login');setLoginErr(m||'');
 const tk=$('#tk'),ey=$('#eye');tk.value='';tk.type='password';ey.textContent='Tampilkan';ey.setAttribute('aria-pressed','false');
 document.title='Deo Visual Studio';
 dispatchEvent(new Event('adm:logout'));
 nav.go('h');
};

let lastDrawSig='';
function draw(d){
 const c=d.counts,tb=$('#tabs');
 const keys=['pending','approved','hidden'];
 if(tb.children.length!==3){
  tb.replaceChildren(...keys.map(k=>{
   const b=el('button',{type:'button',role:'tab',className:'tab'},[el('span',{className:'tl',text:STAT[k].lab}),el('span',{className:'tn'})]);
   b.dataset.k=k;
   b.onclick=async()=>{if(k===cur||revBusy)return;exitRevSel();const prev=cur;cur=k;const r=await load();if(!r.ok){cur=prev;if(r.status===401)logout(why(r));else toast(why(r),'err')}};
   return b;
  }));
 }
 [...tb.children].forEach((b,i)=>{
  const k=keys[i],on=k===cur;
  b.classList.toggle('on',on);
  b.classList.toggle('dot',k==='pending'&&!!c.pending);
  b.setAttribute('aria-selected',String(on));
  b.lastChild.textContent=String(c[k]);
 });
 document.title=(c.pending?'('+c.pending+') ':'')+'Deo Visual Studio';
 $('#hint').textContent=STAT[cur].hint;
 revItems=d.items||[];
 dash.set('reviews',{counts:c,items:revItems});
 const validIds=new Set(revItems.map(i=>i.id));
 [...revSelected].forEach(id=>{if(!validIds.has(id))revSelected.delete(id)});
 if(!revItems.length&&revSelMode)exitRevSel();
 const sig=cur+'|'+JSON.stringify(revItems.map(i=>[i.id,i.status,i.rating,i.name,i.text]));
 if(sig===lastDrawSig){syncRevHeader();syncRevCards();if(revSelMode)syncRevBar();return}
 lastDrawSig=sig;
 const ls=$('#list');ls.replaceChildren();
 if(!revItems.length){const [a,b]=STAT[cur].empty;ls.append(el('div',{className:'empty'},[el('b',{text:a}),el('p',{text:b})]));syncRevHeader();return}
 revItems.forEach(it=>ls.append(card(it)));
 syncRevHeader();syncRevCards();if(revSelMode)syncRevBar();
}

function card(it){
 const acts=el('div',{className:'acts'});
 const setDisabled=v=>acts.querySelectorAll('button').forEach(x=>x.disabled=v);
 const add=(label,cls,fn,iconId)=>{const b=el('button',{type:'button',className:'b '+cls},[iconId?ic(iconId,'ic-s'):null,el('span',{text:label})]);b.onclick=async()=>{setDisabled(true);const keep=await fn();if(!keep)setDisabled(false)};acts.append(b);return b};
 if(it.status==='pending'){add('Tampilkan','b-pri',async()=>{if(await ask('Tampilkan di web?','Ulasan ini akan bisa dibaca semua pengunjung.','Ya, tampilkan'))return set(it,'approved','Ulasan dari '+it.name+' sekarang tampil di web.');return false},'ic-check');add('Sembunyikan','b-sec',()=>set(it,'hidden','Ulasan disembunyikan. Tidak akan tampil di web.'))}
 if(it.status==='approved')add('Sembunyikan','b-sec',async()=>{if(await ask('Sembunyikan ulasan?','Ulasan hilang dari web, tapi masih tersimpan.','Ya, sembunyikan'))return set(it,'hidden','Ulasan disembunyikan dari web.');return false});
 if(it.status==='hidden')add('Tampilkan lagi','b-pri',()=>set(it,'approved','Ulasan dari '+it.name+' tampil lagi di web.'),'ic-check');
 const del=add('Hapus','b-del',()=>remove(it),'ic-trash');if(acts.children.length===2&&acts.firstChild.classList.contains('b-pri'))del.classList.add('wide');
 const art=el('article',{className:'rc'},[
  el('div',{className:'rc-h'},[
   el('div',{className:'rc-hl'},[
    el('span',{className:'stars',role:'img','aria-label':it.rating+' dari 5 bintang'},[document.createTextNode('\u2605'.repeat(it.rating)),el('i',{text:'\u2605'.repeat(5-it.rating)})])
   ]),
   el('div',{className:'rc-hr'},[
    el('span',{className:'rc-d',text:tgl(it.created_at)}),
    el('span',{className:'sel-ck','aria-hidden':'true'})
   ])
  ]),
  el('p',{className:'rc-t',text:it.text}),
  el('p',{className:'rc-m'},[el('b',{text:it.name})]),acts]);
 art.dataset.id=String(it.id);
 const toggle=()=>{if(!revSelMode||revBusy)return;if(revSelected.has(it.id))revSelected.delete(it.id);else revSelected.add(it.id);syncRevHeader();syncRevCards();syncRevBar()};
 art.onclick=e=>{if(!revSelMode)return;e.preventDefault();toggle()};
 art.onkeydown=e=>{if(revSelMode&&(e.key===' '||e.key==='Enter')){e.preventDefault();toggle()}};
 return art;
}

async function set(it,status,msg){const r=await call('/api/admin/reviews/'+it.id,{method:'PATCH',body:JSON.stringify({status})});if(r.ok){toast(msg);const l=await load();return l.ok}if(r.status===401){logout(why(r));return true}toast((r.data&&r.data.message)||'Gagal menyimpan. Coba lagi.','err');return false}
const ask=(head,msg,yes,danger)=>new Promise(res=>{const dlg=$('#dlg');if(!dlg.showModal){res(confirm(head+' '+msg));return}
 const prevFocus=document.activeElement;
 if(dlg.open)dlg.close();
 $('#dt').textContent=head;$('#dp').textContent=msg;const y=$('#dy');y.textContent=yes;y.className='b '+(danger?'b-dg':'b-pri');
 let done=false;const fin=v=>{if(done)return;done=true;if(dlg.open)dlg.close();if(prevFocus&&prevFocus.isConnected&&typeof prevFocus.focus==='function')prevFocus.focus({preventScroll:true});res(v)};
 $('#dn').onclick=()=>fin(false);y.onclick=()=>fin(true);dlg.oncancel=()=>fin(false);dlg.onclick=e=>{if(e.target===dlg)fin(false)};dlg.showModal();$('#dn').focus()});
const confirmDel=it=>ask('Hapus ulasan ini?','Ulasan dari \u201C'+it.name+'\u201D akan dihapus selamanya dan tidak bisa dikembalikan. Kalau cuma tidak ingin ditampilkan, pilih \u201CSembunyikan\u201D saja.','Ya, hapus',true);
async function remove(it){if(!await confirmDel(it))return false;const r=await call('/api/admin/reviews/'+it.id,{method:'DELETE'});if(r.ok){toast('Ulasan dihapus.');const l=await load();return l.ok}if(r.status===401){logout(why(r));return true}toast((r.data&&r.data.message)||'Gagal menghapus. Coba lagi.','err');return false}

let lastLoad=0;
async function load(){
 const r=await call('/api/admin/reviews?status='+cur);
 if(r.ok){
  if(firstTabPick&&cur==='pending'&&r.data&&r.data.counts&&!r.data.counts.pending&&r.data.counts.approved>0){
   firstTabPick=false;cur='approved';return load();
  }
  firstTabPick=false;lastLoad=Date.now();draw(r.data);
 }
 return r;
}

const enterWorkspace=()=>{view('panel');renderOverview();dispatchEvent(new Event('adm:ready'))};

$('#tk').addEventListener('input',()=>{if($('#pwb').classList.contains('bad'))setLoginErr('')});
$('#eye').onclick=()=>{const i=$('#tk'),s=i.type==='password';i.type=s?'text':'password';$('#eye').textContent=s?'Sembunyikan':'Tampilkan';$('#eye').setAttribute('aria-pressed',s)};
$('#lg').onsubmit=async e=>{e.preventDefault();const v=$('#tk').value.trim(),b=$('#lgb');setLoginErr('');
 if(!v){setLoginErr('Isi kata sandi dulu.');$('#tk').focus();return}
 tok=v;b.disabled=true;b.textContent='Memeriksa\u2026';const r=await load();b.disabled=false;b.textContent='Masuk';
 if(r.ok){saveTok(tok,$('#rm').checked);const tk=$('#tk'),ey=$('#eye');tk.value='';tk.type='password';ey.textContent='Tampilkan';ey.setAttribute('aria-pressed','false');enterWorkspace();toast('Selamat datang di Deo Visual Studio')}else{tok='';setLoginErr(why(r))}};
const doLogout=async()=>{if(await ask('Keluar dari Studio?','Kamu perlu kata sandi untuk masuk lagi.','Ya, keluar')){logout('');toast('Sudah keluar dari dashboard')}};
$('#out').onclick=doLogout;
$('#out2').onclick=doLogout;
$('#rf').onclick=async()=>{const b=$('#rf'),sp=b.querySelector('span');b.disabled=true;b.classList.add('spin');if(sp)sp.textContent='Memperbarui\u2026';const r=await load();b.disabled=false;b.classList.remove('spin');if(sp)sp.textContent='Perbarui';if(r.ok)toast('Daftar ulasan diperbarui');else if(r.status===401)logout(why(r));else toast(why(r),'err')};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!$('#panel').hidden&&Date.now()-lastLoad>30000)load().then(r=>{if(r&&r.status===401)logout(why(r))})});

// Tema sinkron 1-frame (identik 1:1 dengan website utama, bebas desync Safari status/URL bar)
const root=document.documentElement,tbtn=$('#tt'),tbtn2=$('#tt2');
const syncTheme=()=>{
 const light=root.dataset.theme==='light';
 const lab=light?'Ganti ke mode gelap':'Ganti ke mode terang';
 if(tbtn){tbtn.setAttribute('aria-label',lab);tbtn.title=lab}
 if(tbtn2){tbtn2.setAttribute('aria-label',lab);tbtn2.title=lab}
 if($('#tt2-lab'))$('#tt2-lab').textContent=light?'Mode gelap':'Mode terang';
};syncTheme();
let txRaf=0,txRaf2=0;
const setTheme=(t,save,pop)=>{
 if(root.dataset.theme===t)return;
 cancelAnimationFrame(txRaf);cancelAnimationFrame(txRaf2);
 root.classList.add('no-tx');
 root.dataset.theme=t;
 if(save){try{localStorage.setItem('theme',t)}catch(_){}}
 syncTheme();
 void root.offsetWidth;
 if(pop&&tbtn){tbtn.classList.remove('pop');void tbtn.offsetWidth;tbtn.classList.add('pop')}
 txRaf=requestAnimationFrame(()=>{txRaf2=requestAnimationFrame(()=>{txRaf=txRaf2=0;root.classList.remove('no-tx')})});
};
matchMedia('(prefers-color-scheme:light)').addEventListener('change',e=>{let t=null;try{t=localStorage.getItem('theme')}catch(_){}if(!t)setTheme(e.matches?'light':'dark',false,false)});
const toggleTheme=()=>setTheme(root.dataset.theme==='light'?'dark':'light',true,true);
if(tbtn)tbtn.onclick=toggleTheme;
if(tbtn2)tbtn2.onclick=toggleTheme;
addEventListener('storage',e=>{if(e.key==='theme'&&(e.newValue==='light'||e.newValue==='dark')&&root.dataset.theme!==e.newValue)setTheme(e.newValue,false,false)});

// Fade tepi atas header mobile saat scroll
const topEl=$('#top');let scrTick=0;
const onTopScr=()=>{scrTick=0;if(topEl)topEl.classList.toggle('s',scrollY>8)};
addEventListener('scroll',()=>{if(!scrTick){scrTick=1;requestAnimationFrame(onTopScr)}},{passive:true});onTopScr();

// Status offline ramah + registrasi SW (API admin tetap network-only)
if('serviceWorker' in navigator){
 addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(()=>{})});
}
const netBar=$('#net-bar');
const syncNet=notify=>{
 const off=!navigator.onLine;
 if(netBar)netBar.hidden=!off;
 if(notify&&!off)toast('Kembali online');
};
syncNet(false);
addEventListener('online',()=>syncNet(true));
addEventListener('offline',()=>syncNet(false));

tok=readTok();
if(tok){view('loading');load().then(r=>{if(r.ok)enterWorkspace();else{clearTok();tok='';view('login');setLoginErr(r.status===401?'Silakan masuk lagi.':why(r))}})}else view('login');
