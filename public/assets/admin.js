const $=s=>document.querySelector(s);
const el=(t,o={},k=[])=>{const e=document.createElement(t);for(const a in o){if(a==='text')e.textContent=o[a];else if(a==='className')e.className=o[a];else e.setAttribute(a,o[a])}[].concat(k).forEach(c=>c&&e.append(c));return e};
const LAB={pending:'Menunggu',approved:'Tampil',hidden:'Disembunyikan'};
let tok='',cur='pending';try{tok=sessionStorage.getItem('adm')||''}catch(_){}
const call=async(p,o={})=>{try{const r=await fetch(p,{...o,headers:{...(o.headers||{}),authorization:'Bearer '+tok,'content-type':'application/json'}});let d=null;try{d=await r.json()}catch(_){}return{ok:r.ok,status:r.status,data:d}}catch(_){return{ok:false,status:0,data:null}}};
const tgl=t=>new Date(t*1000).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'});
async function load(){
  const r=await call('/api/admin/reviews?status='+cur);
  if(!r.ok){$('#pn').hidden=true;$('#lg').hidden=false;$('#le').textContent=r.status===401?'Kata sandi salah.':r.status===503?'ADMIN_TOKEN belum diatur di Cloudflare.':'Tidak bisa terhubung ke server.';try{sessionStorage.removeItem('adm')}catch(_){}return}
  $('#lg').hidden=true;$('#pn').hidden=false;
  const c=r.data.counts,tabs=$('#tabs');tabs.replaceChildren();
  for(const k of ['pending','approved','hidden']){const b=el('button',{className:'btn ghost sm',type:'button',text:`${LAB[k]} (${c[k]})`});if(k===cur)b.setAttribute('aria-current','true');b.onclick=()=>{cur=k;load()};tabs.append(b)}
  const ls=$('#ls');ls.replaceChildren();
  if(!r.data.items.length)ls.append(el('p',{className:'ad-meta',text:'Tidak ada ulasan di sini.'}));
  for(const it of r.data.items){
    const bt=el('div',{className:'ad-bt'});
    const act=(label,fn,cls='ghost')=>{const b=el('button',{className:'btn sm '+cls,type:'button',text:label});b.onclick=fn;bt.append(b);return b};
    if(it.status!=='approved')act('Setujui',async()=>{await call('/api/admin/reviews/'+it.id,{method:'PATCH',body:JSON.stringify({status:'approved'})});load()},'');
    if(it.status!=='hidden')act('Sembunyikan',async()=>{await call('/api/admin/reviews/'+it.id,{method:'PATCH',body:JSON.stringify({status:'hidden'})});load()});
    let armed=false;const del=act('Hapus',async()=>{if(!armed){armed=true;del.textContent='Yakin hapus?';return}await call('/api/admin/reviews/'+it.id,{method:'DELETE'});load()});
    ls.append(el('article',{className:'rw-card'},[el('span',{className:'stars',role:'img','aria-label':it.rating+' dari 5'},[document.createTextNode('\u2605'.repeat(it.rating)),el('i',{text:'\u2605'.repeat(5-it.rating)})]),el('p',{text:it.text}),el('small',{},[el('b',{text:it.name}),document.createTextNode(' \u00B7 '+tgl(it.created_at)+' \u00B7 '+LAB[it.status])]),bt]));
  }
}
$('#lg').onsubmit=e=>{e.preventDefault();tok=$('#tk').value.trim();try{sessionStorage.setItem('adm',tok)}catch(_){}$('#le').textContent='';load()};
if(tok)load();
