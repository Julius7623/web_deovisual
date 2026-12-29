// Deo Visual Studio — Workspace Jadwal (Availability) & Harga/Promo (D1)
(()=>{
 let avLoaded=false,prLoaded=false,pkgData=null,pkgSnap='',pkgCustom=false,curCatIdx=0;

 // ---------- Workspace 4: Jadwal Penuh ----------
 const avDate=$('#av-d'),avNote=$('#av-n');
 const t0=new Date();
 if(avDate)avDate.min=`${t0.getFullYear()}-${String(t0.getMonth()+1).padStart(2,'0')}-${String(t0.getDate()).padStart(2,'0')}`;

 const drawAvail=(items,today)=>{
  const box=$('#av-list');if(!box)return;
  if(!items.length){
   box.replaceChildren(el('div',{className:'empty'},[el('b',{text:'Semua tanggal tersedia'}),el('p',{text:'Tanggal yang kamu tandai penuh akan muncul di sini dan langsung sinkron ke form booking.'})]));
   return;
  }
  box.replaceChildren(...items.map(it=>{
   const past=today&&it.day<today;
   const del=el('button',{type:'button',className:'b b-del'},[ic('ic-trash','ic-s'),el('span',{text:'Hapus'})]);
   del.onclick=async()=>{
    del.disabled=true;
    const r=await call('/api/admin/availability/'+encodeURIComponent(it.day),{method:'DELETE'});
    if(r.status===401){logout(why(r));return}
    if(r.ok){toast('Tanggal dibuka kembali.');loadAvail(true)}
    else{del.disabled=false;toast((r.data&&r.data.message)||'Gagal menghapus tanggal.','err')}
   };
   return el('div',{className:'av-item'},[
    el('div',{className:'av-info'},[
     el('b',{},[document.createTextNode(fmtDay(it.day)),past?el('span',{className:'st-pill no',text:'Lewat'}):el('span',{className:'st-pill wa',text:'Penuh'})]),
     it.note?el('small',{text:it.note}):null
    ]),
    del
   ]);
  }));
 };

 const loadAvail=async(force=false)=>{
  if(avLoaded&&!force)return;
  const box=$('#av-list');
  if(box&&!box.children.length)box.replaceChildren(el('div',{className:'empty'},[el('p',{text:'Memuat jadwal\u2026'})]));
  const r=await call('/api/admin/availability');
  if(r.status===401){logout(why(r));return}
  if(!r.ok){
   if(box){
    const rt=el('button',{type:'button',className:'b b-sec',text:'Coba lagi'});rt.onclick=()=>loadAvail(true);
    box.replaceChildren(el('div',{className:'empty'},[el('b',{text:'Gagal memuat jadwal'}),el('p',{text:'Periksa internet kamu lalu coba lagi.'}),rt]));
   }
   return;
  }
  avLoaded=true;
  const items=(r.data&&r.data.items)||[],today=r.data&&r.data.today;
  dash.set('avail',{items,today});
  drawAvail(items,today);
 };

 $('#av-f').onsubmit=async e=>{
  e.preventDefault();
  const day=avDate.value.trim(),note=avNote.value.trim(),btn=$('#av-b');
  if(!day){avDate.classList.add('bad');shakeEl(avDate);avDate.focus();toast('Pilih tanggal dulu.','err');return}
  avDate.classList.remove('bad');
  btn.disabled=true;btn.textContent='Menyimpan\u2026';
  const r=await call('/api/admin/availability',{method:'POST',body:JSON.stringify({day,note})});
  btn.disabled=false;btn.textContent='Simpan tanggal penuh';
  if(r.status===401){logout(why(r));return}
  if(r.ok){avDate.value='';avNote.value='';toast('Tanggal ditandai penuh.');loadAvail(true)}
  else toast((r.data&&r.data.message)||'Gagal menyimpan tanggal.','err');
 };
 avDate?.addEventListener('input',()=>avDate.classList.remove('bad'));

 // ---------- Workspace 5: Harga & Promo (Master-Detail) ----------
 const syncPrDirty=()=>{
  const dirty=Boolean(pkgData&&JSON.stringify(pkgData)!==pkgSnap);
  if($('#pr-dirty'))$('#pr-dirty').hidden=!dirty;
  if($('#pr-dock'))$('#pr-dock').hidden=!dirty||activeTab!=='m';
  if($('#pr-promo-st'))$('#pr-promo-st').hidden=!(pkgData&&(pkgData.note||'').trim());
 };

 const renderCatFields=()=>{
  const box=$('#pr-fields');
  if(!box||!pkgData||!pkgData.items[curCatIdx])return;
  const c=pkgData.items[curCatIdx],vs=c.variants||[],multiVar=vs.length>1;
  const subInp=el('input',{type:'text',maxlength:'120',placeholder:'Keterangan singkat kategori'});
  subInp.value=c.subtitle||'';
  subInp.oninput=()=>{c.subtitle=subInp.value;syncPrDirty()};

  const noteInp=el('input',{type:'text',maxlength:'160',placeholder:'Mis. Minimal 10 orang.'});
  noteInp.value=c.note||'';
  noteInp.oninput=()=>{c.note=noteInp.value;syncPrDirty()};

  const nodes=[
   el('h2',{className:'pr-head-t',text:c.title}),
   c.subtitle?el('p',{className:'pr-head-s',text:c.subtitle}):null
  ].filter(Boolean);

  vs.forEach((v,vi)=>{
   const rowNodes=(v.rows||[]).map(r=>{
    const colInputs=(c.columns||[]).map((colName,ci)=>{
     const inp=el('input',{type:'text',maxlength:'30',placeholder:'500k / 1,2jt'});
     const curVal=typeof r.values[ci]==='string'?r.values[ci]:((r.values[ci]&&r.values[ci].harga)||'');
     inp.value=curVal;
     inp.oninput=()=>{r.values[ci]=inp.value;inp.classList.remove('bad');syncPrDirty()};
     const labTxt=/include/i.test(colName)?'Foto + video':colName;
     return el('label',{text:labTxt},[inp]);
    });
    return el('div',{className:'pr-row'},[
     el('div',{className:'pr-row-lab',text:r.label}),
     el('div',{className:'pr-cols'},colInputs)
    ]);
   });
   if(multiVar&&v.name){
    const det=el('details',{className:'pr-var'},[
     el('summary',{className:'pr-var-sum',text:v.name}),
     el('div',{className:'pr-var-in'},rowNodes)
    ]);
    if(vi===0)det.open=true;
    nodes.push(det);
   }else{
    nodes.push(el('div',{className:'pr-var'},[
     v.name?el('p',{className:'pr-var-h',text:v.name}):null,
     el('div',{className:'pr-var-in'},rowNodes)
    ]));
   }
  });
  nodes.push(el('details',{className:'pr-meta'},[
   el('summary',{text:'Edit keterangan & catatan kategori'}),
   el('div',{className:'pr-meta-in'},[
    el('label',{text:'Keterangan singkat'},[subInp]),
    el('label',{text:'Catatan bawah (opsional)'},[noteInp])
   ])
  ]));
  box.replaceChildren(...nodes);
 };

 const paintPackages=()=>{
  if(!pkgData)return;
  const noteEl=$('#pr-note'),navEl=$('#pr-nav'),rst=$('#pr-reset');
  if(noteEl)noteEl.value=pkgData.note||'';
  if(curCatIdx>=pkgData.items.length)curCatIdx=0;
  if(navEl){
   navEl.replaceChildren(...pkgData.items.map((c,i)=>{
    const b=el('button',{type:'button',className:i===curCatIdx?'on':'',text:c.title});
    b.onclick=()=>{if(i===curCatIdx)return;curCatIdx=i;paintPackages()};
    return b;
   }));
  }
  if(rst)rst.hidden=!pkgCustom;
  syncPrDirty();
  renderCatFields();
 };

 $('#pr-note')?.addEventListener('input',e=>{if(pkgData){pkgData.note=e.target.value;syncPrDirty()}});

 const loadPackages=async(force=false)=>{
  if(prLoaded&&!force)return;
  const box=$('#pr-fields');
  if(box&&!box.children.length)box.replaceChildren(el('p',{className:'mu',text:'Memuat daftar harga\u2026'}));
  const [adm,stat]=await Promise.all([
   call('/api/admin/packages'),
   fetch('/content/packages.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null)
  ]);
  if(adm.status===401){logout(why(adm));return}
  if(!adm.ok&&!stat){toast('Gagal memuat daftar harga.','err');return}
  prLoaded=true;
  if(adm.ok&&adm.data&&adm.data.custom&&adm.data.data){
   pkgCustom=true;pkgData=structuredClone(adm.data.data);
  }else if(stat&&Array.isArray(stat.items)){
   pkgCustom=false;pkgData=structuredClone(stat);
  }
  pkgSnap=pkgData?JSON.stringify(pkgData):'';
  dash.set('pkg',{data:pkgData,custom:pkgCustom});
  paintPackages();
 };

 const savePackages=async()=>{
  if(!pkgData)return;
  for(let ci=0;ci<pkgData.items.length;ci++){
   const c=pkgData.items[ci];
   for(const v of c.variants||[]){
    for(const r of v.rows||[]){
     for(let i=0;i<(r.values||[]).length;i++){
      const s=String(typeof r.values[i]==='string'?r.values[i]:(r.values[i]&&r.values[i].harga)||'').trim();
      if(!s){curCatIdx=ci;paintPackages();toast(`Tarif di "${c.title} · ${r.label}" tidak boleh kosong.`,'err');return}
     }
    }
   }
  }
  const btns=[$('#pr-save'),$('#pr-dock-save')].filter(Boolean);
  btns.forEach(b=>{b.disabled=true;b.textContent='Menyimpan\u2026'});
  const r=await call('/api/admin/packages',{method:'PUT',body:JSON.stringify(pkgData)});
  btns.forEach(b=>{b.disabled=false;b.textContent='Simpan perubahan'});
  if(r.status===401){logout(why(r));return}
  if(r.ok){
   pkgCustom=true;
   if(r.data&&r.data.data)pkgData=structuredClone(r.data.data);
   pkgSnap=JSON.stringify(pkgData);
   dash.set('pkg',{data:pkgData,custom:true});
   paintPackages();
   toast('Harga & promo disimpan ke web.');
  }else toast((r.data&&r.data.message)||'Gagal menyimpan harga.','err');
 };
 $('#pr-save').onclick=savePackages;
 if($('#pr-dock-save'))$('#pr-dock-save').onclick=savePackages;

 $('#pr-reset').onclick=async()=>{
  if(!await ask('Reset harga ke default?','Semua perubahan harga & promo yang disimpan di dashboard akan dikembalikan ke daftar harga bawaan.','Ya, reset',true))return;
  const btn=$('#pr-reset');btn.disabled=true;
  const r=await call('/api/admin/packages',{method:'DELETE'});
  btn.disabled=false;
  if(r.status===401){logout(why(r));return}
  if(r.ok){toast('Harga dikembalikan ke default.');prLoaded=false;loadPackages(true)}
  else toast((r.data&&r.data.message)||'Gagal mereset harga.','err');
 };

 addEventListener('adm:ready',()=>{loadAvail();loadPackages()});
 addEventListener('adm:tab',e=>{if(e.detail==='d')loadAvail();else if(e.detail==='m')loadPackages();syncPrDirty()});
 addEventListener('adm:logout',()=>{avLoaded=false;prLoaded=false;pkgData=null;pkgSnap='';pkgCustom=false;curCatIdx=0;if($('#av-list'))$('#av-list').replaceChildren();if($('#pr-fields'))$('#pr-fields').replaceChildren();if($('#pr-nav'))$('#pr-nav').replaceChildren();if(avDate)avDate.value='';if(avNote)avNote.value='';if($('#pr-dirty'))$('#pr-dirty').hidden=true;if($('#pr-dock'))$('#pr-dock').hidden=true;if($('#pr-promo-st'))$('#pr-promo-st').hidden=true});
})();
