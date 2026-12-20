const $ = s => document.querySelector(s);
const el = (tag, attrs = {}, children = []) => {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'text') node.textContent = value;
    else if (key === 'className') node.className = value;
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
};
const labels = {pending: 'Menunggu', approved: 'Tampil', hidden: 'Disembunyikan'};
let token = '', current = 'pending', loadId = 0;
try { token = sessionStorage.getItem('adm') || ''; } catch (_) {}
async function call(path, options = {}) {
  try {
    const response = await fetch(path, {
      ...options,
      headers: {...options.headers, authorization: 'Bearer ' + token, 'content-type': 'application/json'}
    });
    let data = null;
    try { data = await response.json(); } catch (_) {}
    return {ok: response.ok, status: response.status, data};
  } catch (_) {
    return {ok: false, status: 0, data: null};
  }
}
const date = timestamp => new Date(timestamp * 1000).toLocaleString('id-ID', {
  dateStyle: 'medium', timeStyle: 'short'
});
function notice(message, error = false) {
  const box = $('#notice');
  box.textContent = message;
  box.classList.toggle('ad-error', error);
}
async function updateReview(id, method, status, buttons) {
  buttons.querySelectorAll('button').forEach(b => b.disabled = true);
  const result = await call('/api/admin/reviews/' + id, {
    method, ...(status ? {body: JSON.stringify({status})} : {})
  });
  if (!result.ok) {
    notice(result.data?.message || 'Tindakan gagal. Coba lagi.', true);
    buttons.querySelectorAll('button').forEach(b => b.disabled = false);
    return;
  }
  const message = method === 'DELETE' ? 'Ulasan berhasil dihapus.' :
    status === 'approved' ? 'Ulasan berhasil ditampilkan di website.' : 'Ulasan berhasil disembunyikan.';
  await load();
  notice(message);
}
function reviewCard(item) {
  const buttons = el('div', {className: 'ad-actions'});
  const addAction = (label, cls, fn) => {
    const button = el('button', {className: 'btn sm ' + cls, type: 'button', text: label});
    button.onclick = fn;
    buttons.append(button);
    return button;
  };
  if (item.status !== 'approved') {
    addAction('Setujui & tampilkan', '', () => updateReview(item.id, 'PATCH', 'approved', buttons));
  }
  if (item.status !== 'hidden') {
    addAction('Sembunyikan', 'ghost', () => updateReview(item.id, 'PATCH', 'hidden', buttons));
  }
  const confirm = el('div', {className: 'ad-confirm', hidden: ''});
  addAction('Hapus', 'danger', () => { confirm.hidden = false; });
  const yes = el('button', {className: 'btn sm danger', type: 'button', text: 'Ya, hapus'});
  const cancel = el('button', {className: 'btn sm ghost', type: 'button', text: 'Batal'});
  yes.onclick = () => updateReview(item.id, 'DELETE', null, buttons);
  cancel.onclick = () => { confirm.hidden = true; };
  confirm.append(el('p', {text: 'Hapus ulasan ini secara permanen?'}), yes, cancel);
  const stars = el('span', {className: 'stars', role: 'img', 'aria-label': item.rating + ' dari 5 bintang'});
  stars.textContent = '★'.repeat(item.rating);
  const meta = el('div', {className: 'ad-card-meta'}, [
    el('strong', {text: item.name}),
    el('span', {text: date(item.created_at)}),
    el('span', {className: 'ad-badge', text: labels[item.status]})
  ]);
  return el('article', {className: 'rw-card ad-card'}, [
    meta, stars, el('p', {text: item.text}), buttons, confirm
  ]);
}
async function load() {
  const id = ++loadId;
  const result = await call('/api/admin/reviews?status=' + current);
  if (id !== loadId) return;
  if (!result.ok) {
    $('#pn').hidden = true;
    $('#lg').hidden = false;
    $('#le').textContent = result.status === 401 ? 'Kata sandi salah.' :
      result.status === 503 ? 'Admin belum dikonfigurasi di Cloudflare.' : 'Tidak bisa terhubung ke server.';
    try { sessionStorage.removeItem('adm'); } catch (_) {}
    return;
  }
  $('#lg').hidden = true;
  $('#pn').hidden = false;
  const tabs = $('#tabs');
  tabs.replaceChildren();
  for (const key of ['pending', 'approved', 'hidden']) {
    const button = el('button', {className: 'btn ghost sm', type: 'button',
      text: labels[key] + ' (' + result.data.counts[key] + ')'});
    button.setAttribute('aria-pressed', String(key === current));
    button.onclick = () => { current = key; notice(''); load(); };
    tabs.append(button);
  }
  const list = $('#ls');
  list.replaceChildren();
  if (!result.data.items.length) {
    const messages = {
      pending: 'Belum ada ulasan yang menunggu persetujuan.',
      approved: 'Belum ada ulasan yang tampil di website.',
      hidden: 'Belum ada ulasan yang disembunyikan.'
    };
    list.append(el('p', {className: 'ad-empty', text: messages[current]}));
  }
  for (const item of result.data.items) list.append(reviewCard(item));
}
$('#lg').onsubmit = event => {
  event.preventDefault();
  token = $('#tk').value.trim();
  try { sessionStorage.setItem('adm', token); } catch (_) {}
  $('#le').textContent = '';
  load();
};
if (token) load();
