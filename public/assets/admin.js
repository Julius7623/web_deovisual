const $=s=>document.querySelector(s);
const el=(t,o={},k=[])=>{const e=document.createElement(t);for(const a in o){if(a==='text')e.textContent=o[a];else if(a==='className')e.className=o[a];else e.setAttribute(a,o[a])}[].concat(k).forEach(c=>c&&e.append(c));return e};
const KEY='adm';let tok='',cur='pending';
const readTok=()=>{try{return localStorage.getItem(KEY)||sessionStorage.getItem(KEY)||''}catch(_){return''}};
const saveTok=(t,keep)=>{try{localStorage.removeItem(KEY);sessionStorage.removeItem(KEY);(keep?localStorage:sessionStorage).setItem(KEY,t)}catch(_){}};
const clearTok=()=>{try{localStorage.removeItem(KEY);sessionStorage.removeItem(KEY)}catch(_){}};
/*API*/
const call=async(p,o={})=>{try{const r=await fetch(p,{...o,headers:{...(o.headers||{}),authorization:'Bearer '+tok,'content-type':'application/json'}});let d=null;try{d=await r.json()}catch(_){}return{ok:r.ok,status:r.status,data:d}}catch(_){return{ok:false,status:0,data:null}}};
/*END API*/
const STAT={
 pending:{lab:'Menunggu',badge:'Menunggu persetujuan',cls:'wa',hint:'Ulasan baru. Belum tampil di web.',empty:['Belum ada ulasan baru','Kalau ada pengunjung yang menulis ulasan, muncul di sini.']},
 approved:{lab:'Tampil',badge:'Tampil di web',cls:'ok',hint:'Ulasan ini sedang tampil di web untuk semua pengunjung.',empty:['Belum ada ulasan yang tampil','Ulasan yang kamu tampilkan akan muncul di sini dan di web.']},
 hidden:{lab:'Tersembunyi',badge:'Disembunyikan',cls:'no',hint:'Tidak tampil di web, tapi masih tersimpan. Bisa ditampilkan lagi kapan saja.',empty:['Tidak ada ulasan yang disembunyikan','Ulasan yang kamu sembunyikan akan masuk ke sini.']}};
const tgl=t=>new Date(t*1000).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'});
const why=r=>r.status===429?'Terlalu banyak percobaan salah. Tunggu 15 menit.':r.status===401?'Kata sandi salah. Periksa lagi huruf besar dan kecilnya.':r.status===503?'Kata sandi admin belum diatur di Cloudflare. Hubungi pemilik web.':r.status===0?'Tidak bisa terhubung. Periksa internet kamu lalu coba lagi.':'Ada masalah di server. Coba lagi sebentar lagi.';
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),3200)};
const view=v=>{$('#loading').hidden=v!=='loading';$('#login').hidden=v!=='login';$('#panel').hidden=v!=='panel';$('#out').hidden=v!=='panel'};
const logout=m=>{clearTok();tok='';view('login');$('#le').textContent=m||'';$('#tk').value=''};

function draw(d){
 const c=d.counts,tb=$('#tabs');tb.replaceChildren();
 ['pending','approved','hidden'].forEach(k=>{const b=el('button',{type:'button',role:'tab',className:'tab'+(k===cur?' on':'')+(k==='pending'&&c.pending?' dot':''),'aria-selected':k===cur},[el('span',{className:'tl',text:STAT[k].lab}),el('span',{className:'tn',text:String(c[k])})]);b.onclick=()=>{cur=k;load()};tb.append(b)});
 document.title=(c.pending?'('+c.pending+') ':'')+'Deo Visual Dashboard';
 $('#hint').textContent=STAT[cur].hint;
 const ls=$('#list');ls.replaceChildren();
 if(!d.items.length){const [a,b]=STAT[cur].empty;ls.append(el('div',{className:'empty'},[el('b',{text:a}),el('p',{text:b})]));return}
 d.items.forEach(it=>ls.append(card(it)))}

function card(it){
 const acts=el('div',{className:'acts'});
 const add=(label,cls,fn)=>{const b=el('button',{type:'button',className:'b '+cls,text:label});b.onclick=async()=>{acts.querySelectorAll('button').forEach(x=>x.disabled=true);await fn()};acts.append(b);return b};
 if(it.status==='pending'){add('Tampilkan di web','b-pri',async()=>{if(await ask('Tampilkan di web?','Ulasan ini akan bisa dibaca semua pengunjung.','Ya, tampilkan'))await set(it,'approved','Ulasan dari '+it.name+' sekarang tampil di web.');else load()});add('Jangan tampilkan','b-sec',()=>set(it,'hidden','Ulasan disembunyikan. Tidak akan tampil di web.'))}
 if(it.status==='approved')add('Sembunyikan dari web','b-sec',async()=>{if(await ask('Sembunyikan ulasan?','Ulasan hilang dari web, tapi masih tersimpan.','Ya, sembunyikan'))await set(it,'hidden','Ulasan disembunyikan dari web.');else load()});
 if(it.status==='hidden')add('Tampilkan lagi di web','b-pri',()=>set(it,'approved','Ulasan dari '+it.name+' tampil lagi di web.'));
 const del=add('Hapus','b-del',()=>remove(it));if(acts.children.length===2&&acts.firstChild.classList.contains('b-pri'))del.classList.add('wide');
 return el('article',{className:'rc'},[
  el('div',{className:'rc-h'},[el('span',{className:'stars',role:'img','aria-label':it.rating+' dari 5 bintang'},[document.createTextNode('\u2605'.repeat(it.rating)),el('i',{text:'\u2605'.repeat(5-it.rating)})]),el('span',{className:'rc-d',text:tgl(it.created_at)})]),
  el('p',{className:'rc-t',text:it.text}),
  el('p',{className:'rc-m'},[el('b',{text:it.name})]),acts])}

async function set(it,status,msg){const r=await call('/api/admin/reviews/'+it.id,{method:'PATCH',body:JSON.stringify({status})});if(r.ok)toast(msg);else if(r.status===401){logout(why(r));return}else toast('Gagal menyimpan. Coba lagi.');load()}
const ask=(head,msg,yes,danger)=>new Promise(res=>{const dlg=$('#dlg');if(!dlg.showModal){res(confirm(head+' '+msg));return}
 $('#dt').textContent=head;$('#dp').textContent=msg;const y=$('#dy');y.textContent=yes;y.className='b '+(danger?'b-dg':'b-pri');
 let done=false;const fin=v=>{if(done)return;done=true;if(dlg.open)dlg.close();res(v)};
 $('#dn').onclick=()=>fin(false);y.onclick=()=>fin(true);dlg.oncancel=()=>fin(false);dlg.onclick=e=>{if(e.target===dlg)fin(false)};dlg.showModal();$('#dn').focus()});
const confirmDel=it=>ask('Hapus ulasan ini?','Ulasan dari \u201C'+it.name+'\u201D akan dihapus selamanya dan tidak bisa dikembalikan. Kalau cuma tidak ingin ditampilkan, pilih \u201CSembunyikan\u201D saja.','Ya, hapus',true);
async function remove(it){if(!await confirmDel(it)){load();return}const r=await call('/api/admin/reviews/'+it.id,{method:'DELETE'});if(r.ok)toast('Ulasan dihapus.');else if(r.status===401){logout(why(r));return}else toast('Gagal menghapus. Coba lagi.');load()}

async function load(){const r=await call('/api/admin/reviews?status='+cur);if(r.ok)draw(r.data);return r}

$('#eye').onclick=()=>{const i=$('#tk'),s=i.type==='password';i.type=s?'text':'password';$('#eye').textContent=s?'Sembunyikan':'Tampilkan';$('#eye').setAttribute('aria-pressed',s)};
$('#lg').onsubmit=async e=>{e.preventDefault();const v=$('#tk').value.trim(),b=$('#lgb'),er=$('#le');er.textContent='';
 if(!v){er.textContent='Isi kata sandi dulu.';const p=$('#tk').closest('.pw');p.classList.remove('shake');void p.offsetWidth;p.classList.add('shake');$('#tk').focus();return}
 tok=v;b.disabled=true;b.textContent='Memeriksa\u2026';const r=await load();b.disabled=false;b.textContent='Masuk';
 if(r.ok){saveTok(tok,$('#rm').checked);view('panel')}else{tok='';er.textContent=why(r);const p=$('#tk').closest('.pw');p.classList.remove('shake');void p.offsetWidth;p.classList.add('shake')}};
$('#out').onclick=async()=>{if(await ask('Keluar dari Dashboard?','Kamu perlu kata sandi untuk masuk lagi.','Ya, keluar'))logout('')};
$('#rf').onclick=async()=>{const b=$('#rf');b.disabled=true;b.textContent='Memperbarui\u2026';const r=await load();b.disabled=false;b.textContent='Perbarui';if(!r.ok)toast(why(r))};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!$('#panel').hidden)load()});

// sinkronisasi tema terang/gelap dengan halaman utama
const root=document.documentElement,tc=$('#tc');
const syncTheme=()=>{if(tc)tc.content=root.dataset.theme==='light'?'#fafaf8':'#0e0e0e'};syncTheme();
const setTheme=(t,save)=>{root.dataset.theme=t;if(save){try{localStorage.setItem('theme',t)}catch(_){}}syncTheme()};
const tbtn=$('#tt');if(tbtn)tbtn.onclick=()=>setTheme(root.dataset.theme==='light'?'dark':'light',true);
addEventListener('storage',e=>{if(e.key==='theme'&&(e.newValue==='light'||e.newValue==='dark')&&root.dataset.theme!==e.newValue)setTheme(e.newValue,false)});

tok=readTok();
if(tok){view('loading');load().then(r=>{if(r.ok)view('panel');else{clearTok();tok='';view('login');$('#le').textContent=r.status===401?'Silakan masuk lagi.':why(r)}})}else view('login');
