const $=s=>document.querySelector(s);
const el=(t,o={},k=[])=>{const e=document.createElement(t);for(const a in o){if(a==='text')e.textContent=o[a];else if(a==='className')e.className=o[a];else e.setAttribute(a,o[a])}[].concat(k).forEach(c=>c&&e.append(c));return e};
const ic=(id,cls='ic-s')=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('class',cls);s.setAttribute('aria-hidden','true');const u=document.createElementNS('http://www.w3.org/2000/svg','use');u.setAttribute('href','#'+id);s.append(u);return s};
const KEY='adm';let tok='',cur='pending';
const readTok=()=>{try{return localStorage.getItem(KEY)||sessionStorage.getItem(KEY)||''}catch(_){return''}};
const saveTok=(t,keep)=>{try{localStorage.removeItem(KEY);sessionStorage.removeItem(KEY);(keep?localStorage:sessionStorage).setItem(KEY,t)}catch(_){}};
const clearTok=()=>{try{localStorage.removeItem(KEY);sessionStorage.removeItem(KEY)}catch(_){}};
/*API*/
const call=async(p,o={})=>{try{const h={...(o.headers||{}),authorization:'Bearer '+tok};if(o.body&&!h['content-type'])h['content-type']='application/json';const r=await fetch(p,{...o,headers:h});let d=null;try{d=await r.json()}catch(_){}return{ok:r.ok,status:r.status,data:d}}catch(_){return{ok:false,status:0,data:null}}};
/*END API*/
const STAT={
 pending:{lab:'Menunggu',badge:'Menunggu',cls:'wa',hint:'Ulasan baru, belum tampil di web.',empty:['Belum ada ulasan baru','Ulasan dari pengunjung akan muncul di sini.']},
 approved:{lab:'Tampil',badge:'Tampil di web',cls:'ok',hint:'Sedang tampil untuk pengunjung.',empty:['Belum ada ulasan tampil','Ulasan yang kamu setujui akan muncul di sini.']},
 hidden:{lab:'Tersembunyi',badge:'Disembunyikan',cls:'no',hint:'Tersimpan, tidak tampil di web.',empty:['Tidak ada yang disembunyikan','Ulasan yang disembunyikan masuk ke sini.']}};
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
const view=v=>{$('#loading').hidden=v!=='loading';$('#login').hidden=v!=='login';$('#panel').hidden=v!=='panel';$('#out').hidden=v!=='panel'};
const logout=m=>{clearTok();tok='';cur='pending';lastDrawSig='';view('login');setLoginErr(m||'');const tk=$('#tk'),ey=$('#eye');tk.value='';tk.type='password';ey.textContent='Tampilkan';ey.setAttribute('aria-pressed','false');document.title='Deo Visual Dashboard';dispatchEvent(new Event('adm:logout'))};

let lastDrawSig='';
function draw(d){
 const c=d.counts,tb=$('#tabs');
 const keys=['pending','approved','hidden'];
 if(tb.children.length!==3){
  tb.replaceChildren(...keys.map(k=>{
   const b=el('button',{type:'button',role:'tab',className:'tab'},[el('span',{className:'tl',text:STAT[k].lab}),el('span',{className:'tn'})]);
   b.dataset.k=k;
   b.onclick=async()=>{if(k===cur)return;const prev=cur;cur=k;const r=await load();if(!r.ok){cur=prev;if(r.status===401)logout(why(r));else toast(why(r),'err')}};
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
 document.title=(c.pending?'('+c.pending+') ':'')+'Deo Visual Dashboard';
 $('#hint').textContent=STAT[cur].hint;
 const sig=cur+'|'+JSON.stringify(d.items.map(i=>[i.id,i.status,i.rating,i.name,i.text]));
 if(sig===lastDrawSig)return;
 lastDrawSig=sig;
 const ls=$('#list');ls.replaceChildren();
 if(!d.items.length){const [a,b]=STAT[cur].empty;ls.append(el('div',{className:'empty'},[el('b',{text:a}),el('p',{text:b})]));return}
 d.items.forEach(it=>ls.append(card(it)))}

function card(it){
 const acts=el('div',{className:'acts'});
 const setDisabled=v=>acts.querySelectorAll('button').forEach(x=>x.disabled=v);
 const add=(label,cls,fn,iconId)=>{const b=el('button',{type:'button',className:'b '+cls},[iconId?ic(iconId,'ic-s'):null,el('span',{text:label})]);b.onclick=async()=>{setDisabled(true);const keep=await fn();if(!keep)setDisabled(false)};acts.append(b);return b};
 if(it.status==='pending'){add('Tampilkan di web','b-pri',async()=>{if(await ask('Tampilkan di web?','Ulasan ini akan bisa dibaca semua pengunjung.','Ya, tampilkan'))return set(it,'approved','Ulasan dari '+it.name+' sekarang tampil di web.');return false},'ic-check');add('Jangan tampilkan','b-sec',()=>set(it,'hidden','Ulasan disembunyikan. Tidak akan tampil di web.'))}
 if(it.status==='approved')add('Sembunyikan dari web','b-sec',async()=>{if(await ask('Sembunyikan ulasan?','Ulasan hilang dari web, tapi masih tersimpan.','Ya, sembunyikan'))return set(it,'hidden','Ulasan disembunyikan dari web.');return false});
 if(it.status==='hidden')add('Tampilkan lagi di web','b-pri',()=>set(it,'approved','Ulasan dari '+it.name+' tampil lagi di web.'),'ic-check');
 const del=add('Hapus','b-del',()=>remove(it),'ic-trash');if(acts.children.length===2&&acts.firstChild.classList.contains('b-pri'))del.classList.add('wide');
 const st=STAT[it.status]||STAT.pending;
 return el('article',{className:'rc'},[
  el('div',{className:'rc-h'},[
   el('div',{className:'rc-hl'},[
    el('span',{className:'stars',role:'img','aria-label':it.rating+' dari 5 bintang'},[document.createTextNode('\u2605'.repeat(it.rating)),el('i',{text:'\u2605'.repeat(5-it.rating)})]),
    el('span',{className:'st-pill '+st.cls,text:st.badge})
   ]),
   el('span',{className:'rc-d',text:tgl(it.created_at)})
  ]),
  el('p',{className:'rc-t',text:it.text}),
  el('p',{className:'rc-m'},[el('b',{text:it.name})]),acts])}

async function set(it,status,msg){const r=await call('/api/admin/reviews/'+it.id,{method:'PATCH',body:JSON.stringify({status})});if(r.ok){toast(msg);const l=await load();return l.ok}if(r.status===401){logout(why(r));return true}toast((r.data&&r.data.message)||'Gagal menyimpan. Coba lagi.','err');return false}
const ask=(head,msg,yes,danger)=>new Promise(res=>{const dlg=$('#dlg');if(!dlg.showModal){res(confirm(head+' '+msg));return}
 if(dlg.open)dlg.close();
 $('#dt').textContent=head;$('#dp').textContent=msg;const y=$('#dy');y.textContent=yes;y.className='b '+(danger?'b-dg':'b-pri');
 let done=false;const fin=v=>{if(done)return;done=true;if(dlg.open)dlg.close();res(v)};
 $('#dn').onclick=()=>fin(false);y.onclick=()=>fin(true);dlg.oncancel=()=>fin(false);dlg.onclick=e=>{if(e.target===dlg)fin(false)};dlg.showModal();$('#dn').focus()});
const confirmDel=it=>ask('Hapus ulasan ini?','Ulasan dari \u201C'+it.name+'\u201D akan dihapus selamanya dan tidak bisa dikembalikan. Kalau cuma tidak ingin ditampilkan, pilih \u201CSembunyikan\u201D saja.','Ya, hapus',true);
async function remove(it){if(!await confirmDel(it))return false;const r=await call('/api/admin/reviews/'+it.id,{method:'DELETE'});if(r.ok){toast('Ulasan dihapus.');const l=await load();return l.ok}if(r.status===401){logout(why(r));return true}toast((r.data&&r.data.message)||'Gagal menghapus. Coba lagi.','err');return false}

let lastLoad=0;
async function load(){const r=await call('/api/admin/reviews?status='+cur);if(r.ok){lastLoad=Date.now();draw(r.data)}return r}

$('#tk').addEventListener('input',()=>{if($('#pwb').classList.contains('bad'))setLoginErr('')});
$('#eye').onclick=()=>{const i=$('#tk'),s=i.type==='password';i.type=s?'text':'password';$('#eye').textContent=s?'Sembunyikan':'Tampilkan';$('#eye').setAttribute('aria-pressed',s)};
$('#lg').onsubmit=async e=>{e.preventDefault();const v=$('#tk').value.trim(),b=$('#lgb');setLoginErr('');
 if(!v){setLoginErr('Isi kata sandi dulu.');$('#tk').focus();return}
 tok=v;b.disabled=true;b.textContent='Memeriksa\u2026';const r=await load();b.disabled=false;b.textContent='Masuk';
 if(r.ok){saveTok(tok,$('#rm').checked);view('panel');toast('Berhasil masuk ke dashboard')}else{tok='';setLoginErr(why(r))}};
$('#out').onclick=async()=>{if(await ask('Keluar dari Dashboard?','Kamu perlu kata sandi untuk masuk lagi.','Ya, keluar')){logout('');toast('Sudah keluar dari dashboard')}};
$('#rf').onclick=async()=>{const b=$('#rf'),sp=b.querySelector('span');b.disabled=true;b.classList.add('spin');if(sp)sp.textContent='Memperbarui\u2026';const r=await load();b.disabled=false;b.classList.remove('spin');if(sp)sp.textContent='Perbarui';if(r.ok)toast('Daftar ulasan diperbarui');else toast(why(r),'err')};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!$('#panel').hidden&&!$('#vr').hidden&&Date.now()-lastLoad>30000)load()});

// tema dengan View Transition circular reveal dari tombol tema (identik 1:1 dengan website utama)
const root=document.documentElement,tbtn=$('#tt'),tmeta=document.querySelector('meta[name=theme-color]');
const syncTheme=()=>{
 const light=root.dataset.theme==='light';
 if(tmeta)tmeta.content=light?'#f8f8f6':'#111110';
 if(tbtn){const lab=light?'Ganti ke mode gelap':'Ganti ke mode terang';tbtn.setAttribute('aria-label',lab);tbtn.title=lab}
};syncTheme();
const setTheme=(t,save)=>{root.dataset.theme=t;if(save){try{localStorage.setItem('theme',t)}catch(_){}}syncTheme()};
let vtSeq=0;
const switchTheme=(t,save,src)=>{
 if(root.dataset.theme===t)return;
 if(!document.startViewTransition||matchMedia('(prefers-reduced-motion:reduce)').matches){
  setTheme(t,save);
  if(src){src.classList.remove('pop');void src.offsetWidth;src.classList.add('pop')}
  return;
 }
 const seq=++vtSeq;
 let x=innerWidth-28,y=28;
 if(src&&src.getBoundingClientRect){const r=src.getBoundingClientRect();x=r.left+r.width/2;y=r.top+r.height/2}
 const endR=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
 root.classList.add('vt-theme');
 const vt=document.startViewTransition(()=>setTheme(t,save));
 vt.ready.then(()=>{
  if(seq!==vtSeq)return;
  try{
   root.animate(
    {clipPath:[`circle(0px at ${x}px ${y}px)`,`circle(${endR}px at ${x}px ${y}px)`]},
    {duration:420,easing:'cubic-bezier(.22,1,.36,1)',pseudoElement:'::view-transition-new(root)'}
   );
  }catch(_){}
 },()=>{});
 const done=()=>{if(seq===vtSeq)root.classList.remove('vt-theme')};
 vt.finished.then(done,done);
};
matchMedia('(prefers-color-scheme:light)').addEventListener('change',e=>{let t=null;try{t=localStorage.getItem('theme')}catch(_){}if(!t)switchTheme(e.matches?'light':'dark',false,tbtn)});
if(tbtn)tbtn.onclick=()=>switchTheme(root.dataset.theme==='light'?'dark':'light',true,tbtn);
addEventListener('storage',e=>{if(e.key==='theme'&&(e.newValue==='light'||e.newValue==='dark')&&root.dataset.theme!==e.newValue)setTheme(e.newValue,false)});

// fade tepi atas header saat halaman di-scroll (selaras dengan website utama)
const topEl=$('.top');let scrTick=0;
const onTopScr=()=>{scrTick=0;if(topEl)topEl.classList.toggle('s',scrollY>8)};
addEventListener('scroll',()=>{if(!scrTick){scrTick=1;requestAnimationFrame(onTopScr)}},{passive:true});onTopScr();

tok=readTok();
if(tok){view('loading');load().then(r=>{if(r.ok)view('panel');else{clearTok();tok='';view('login');setLoginErr(r.status===401?'Silakan masuk lagi.':why(r))}})}else view('login');
