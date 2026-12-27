const LETTER_STATUS = {
  new: 'шинэ',
  replied: 'хариулсан',
  published: 'нийтэлсэн',
  withheld: 'нийтлэхгүй'
};

let lettersData = [];

function openLetters() {
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  const btn = document.getElementById('nav-letters');
  if (btn) btn.classList.add('active');
  document.getElementById('pageTitle').textContent = 'Захидал';
  document.getElementById('topbarActions').innerHTML = '';
  document.getElementById('pageContent').innerHTML = '<div class="spinner-wrap"><div class="spinner"></div></div>';
  lettersAdmin();
}

async function lettersAdmin() {
  const snap = await db.collection('letters').orderBy('createdAt', 'desc').get();
  lettersData = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  renderLettersPage();
}

function letterStatusLabel(key) {
  return LETTER_STATUS[key] || key || '—';
}

function letterWarning(item) {
  return !!(item.crisis || letterHasCrisis(item.body) || letterHasCrisis(item.publicBody));
}

function renderLettersPage() {
  const pc = document.getElementById('pageContent');
  pc.innerHTML = '<div class="section-card"><div class="toolbar">'
    + '<input type="text" id="letterSearch" placeholder="Хайх..." oninput="filterLetters()">'
    + '<select id="letterFilter" onchange="filterLetters()">'
    + '<option value="">Бүх захидал</option>'
    + '<option value="new">шинэ</option>'
    + '<option value="replied">хариулсан</option>'
    + '<option value="published">нийтэлсэн</option>'
    + '<option value="withheld">нийтлэхгүй</option>'
    + '</select></div><div class="msg-list" id="letterList">'
    + renderLetterCards(lettersData) + '</div></div>';
}

function renderLetterCards(arr) {
  if (!arr.length) return '<div class="empty-state">Ирсэн захидал алга</div>';
  return arr.map(item => {
    const warn = letterWarning(item)
      ? '<div style="margin-top:6px;color:#7a2e22;font-size:.85rem">Анхаар: хямралын үг байна. Анхны төлөв нь нийтлэхгүй.</div>'
      : '';
    return '<div class="msg-card" onclick="viewLetter(\'' + item.id + '\')"><div class="msg-body"><div class="msg-meta">'
      + '<span class="msg-name">' + esc(item.nickname || 'Нэрээ нууцалсан') + '</span> '
      + '<span class="status-badge">' + esc(letterStatusLabel(item.status)) + '</span> '
      + '<span class="msg-date">' + fmtDate(item.createdAt) + '</span></div>'
      + '<div class="msg-topic">' + esc(item.category || '') + '</div>'
      + '<div class="msg-preview">' + esc(item.body || '') + '</div>' + warn + '</div></div>';
  }).join('');
}

function filterLetters() {
  const q = (document.getElementById('letterSearch')?.value || '').toLowerCase();
  const f = document.getElementById('letterFilter')?.value || '';
  const filtered = lettersData.filter(item => {
    const txt = ((item.nickname || '') + (item.email || '') + (item.body || '') + (item.category || '')).toLowerCase();
    return txt.includes(q) && (!f || item.status === f);
  });
  const list = document.getElementById('letterList');
  if (list) list.innerHTML = renderLetterCards(filtered);
}

function viewLetter(id) {
  const item = lettersData.find(x => x.id === id);
  if (!item) return;
  const cats = LETTER_CATEGORIES.map(cat => {
    return '<option value="' + esc(cat) + '"' + (item.category === cat ? ' selected' : '') + '>' + esc(cat) + '</option>';
  }).join('');
  const statuses = ['new', 'replied', 'withheld'].map(key => {
    return '<option value="' + key + '"' + (item.status === key ? ' selected' : '') + '>' + letterStatusLabel(key) + '</option>';
  }).join('');
  const warn = letterWarning(item)
    ? '<div style="background:#fde8e4;border:1px solid #e8b4a8;color:#7a2e22;padding:10px 12px;border-radius:6px;margin-bottom:12px">Анхаар: хямралын үг байна. Анхны төлөв нь «нийтлэхгүй».</div>'
    : '';
  const body = warn
    + '<div class="detail-row"><span class="detail-label">Хоч нэр</span><span class="detail-value">' + esc(item.nickname || '—') + '</span></div>'
    + '<div class="detail-row"><span class="detail-label">Имэйл (нийтлэгдэхгүй)</span><span class="detail-value">' + esc(item.email || '—') + '</span></div>'
    + '<div class="detail-row"><span class="detail-label">Огноо</span><span class="detail-value">' + fmtDate(item.createdAt) + '</span></div>'
    + '<div class="form-group"><label>Сэдэв</label><select id="lt-cat">' + cats + '</select></div>'
    + '<div class="form-group"><label>Төлөв</label><select id="lt-status">' + statuses
    + (item.status === 'published' ? '<option value="published" selected>нийтэлсэн</option>' : '')
    + '</select></div>'
    + '<div class="form-group"><label>Ирсэн захидал</label><p style="white-space:pre-wrap">' + esc(item.body || '') + '</p></div>'
    + '<div class="form-group"><label>Нийтлэх эх (нэр, газар, танигдах зүйлийг ав)</label>'
    + '<textarea id="lt-public" style="min-height:160px">' + esc(item.publicBody || item.body || '') + '</textarea></div>'
    + '<div class="form-group"><label>Бурмаагийн хариу</label><textarea id="lt-reply" style="min-height:120px">' + esc(item.reply || '') + '</textarea></div>'
    + '<div class="form-group"><label>Холбоосны нэр (заавал биш)</label><input id="lt-rel-title" value="' + esc(item.relatedTitle || '') + '"></div>'
    + '<div class="form-group"><label>Холбоос (заавал биш)</label><input id="lt-rel-url" value="' + esc(item.relatedUrl || '') + '" placeholder="https://"></div>';
  const footer = '<button class="btn btn-secondary" onclick="saveLetter(\'' + id + '\')">Хадгалах</button>'
    + '<button class="btn btn-primary" onclick="publishLetter(\'' + id + '\')">Нийтлэх</button>'
    + '<button class="btn btn-secondary" onclick="unpublishLetter(\'' + id + '\')">Нийтлэхээ болих</button>'
    + '<button class="btn btn-danger" onclick="deleteLetter(\'' + id + '\')">Устгах</button>';
  openModal('Захидал', body, footer, true);
}

function letterFields() {
  const relatedUrl = document.getElementById('lt-rel-url').value.trim();
  return {
    category: document.getElementById('lt-cat').value,
    status: document.getElementById('lt-status').value,
    publicBody: document.getElementById('lt-public').value.trim(),
    reply: document.getElementById('lt-reply').value.trim(),
    relatedTitle: document.getElementById('lt-rel-title').value.trim(),
    relatedUrl
  };
}

function validLink(url) {
  return !url || /^https?:\/\//i.test(url);
}

async function saveLetter(id) {
  const item = lettersData.find(x => x.id === id);
  const fields = letterFields();
  if (!validLink(fields.relatedUrl)) { toast('Холбоос http эсвэл https байна.', 'error'); return; }
  if (fields.publicBody.length > 3000) { toast('Нийтлэх эх хэт урт байна.', 'error'); return; }
  const status = fields.status === 'published' ? 'published' : fields.status;
  try {
    await db.collection('letters').doc(id).update({
      category: fields.category,
      status,
      publicBody: fields.publicBody,
      reply: fields.reply,
      relatedTitle: fields.relatedUrl ? fields.relatedTitle : '',
      relatedUrl: fields.relatedUrl
    });
    if (status === 'published' && item && item.publishedId) await writePublicLetter(item, fields);
    Object.assign(item, fields, { status });
    toast('Хадгалагдлаа.', 'success');
    closeModal();
    renderLettersPage();
  } catch (e) { toast('Алдаа: ' + e.message, 'error'); }
}

async function writePublicLetter(item, fields) {
  const payload = {
    nickname: (item.nickname || '').trim() || 'Нэрээ нууцалсан',
    category: fields.category,
    body: fields.publicBody,
    reply: fields.reply,
    relatedTitle: fields.relatedUrl ? fields.relatedTitle : '',
    relatedUrl: fields.relatedUrl || '',
    letterId: item.id
  };
  let pubId = item.publishedId || '';
  if (pubId) {
    const existing = await db.collection('publishedLetters').doc(pubId).get();
    if (existing.exists) {
      payload.hearts = Number(existing.data().hearts || 0);
      payload.publishedAt = existing.data().publishedAt || firebase.firestore.FieldValue.serverTimestamp();
      await db.collection('publishedLetters').doc(pubId).set(payload);
      return pubId;
    }
  }
  payload.hearts = 0;
  payload.publishedAt = firebase.firestore.FieldValue.serverTimestamp();
  const ref = await db.collection('publishedLetters').add(payload);
  return ref.id;
}

async function publishLetter(id) {
  const item = lettersData.find(x => x.id === id);
  const fields = letterFields();
  if (fields.publicBody.length < 10 || fields.publicBody.length > 3000) {
    toast('Нийтлэх эхээ жаахан дэлгэрэнгүй, 3000 тэмдэгтээс богино байлгаарай.', 'error');
    return;
  }
  if (!validLink(fields.relatedUrl)) { toast('Холбоос http эсвэл https байна.', 'error'); return; }
  if (letterWarning(item) || letterHasCrisis(fields.publicBody)) {
    if (!confirm('Энэ захидалд хямралын үг байна. Нийтлэх үү?')) return;
  }
  try {
    const pubId = await writePublicLetter(item, fields);
    await db.collection('letters').doc(id).update({
      category: fields.category,
      publicBody: fields.publicBody,
      reply: fields.reply,
      relatedTitle: fields.relatedUrl ? fields.relatedTitle : '',
      relatedUrl: fields.relatedUrl || '',
      status: 'published',
      publishedId: pubId
    });
    Object.assign(item, fields, { status: 'published', publishedId: pubId });
    toast('Нийтэллээ.', 'success');
    closeModal();
    renderLettersPage();
  } catch (e) { toast('Алдаа: ' + e.message, 'error'); }
}

async function unpublishLetter(id) {
  const item = lettersData.find(x => x.id === id);
  try {
    if (item.publishedId) await db.collection('publishedLetters').doc(item.publishedId).delete();
    await db.collection('letters').doc(id).update({ status: 'withheld', publishedId: '' });
    item.status = 'withheld';
    item.publishedId = '';
    toast('Нийтлэлтээ болилоо.', 'success');
    closeModal();
    renderLettersPage();
  } catch (e) { toast('Алдаа: ' + e.message, 'error'); }
}

function deleteLetter(id) {
  openModal('Устгах', '<p>Энэ захидлыг устгах уу? Нийтэлсэн хувь нь ч арилна.</p>',
    '<button class="btn btn-secondary" onclick="viewLetter(\'' + id + '\')">Болих</button>'
    + '<button class="btn btn-danger" onclick="confirmDeleteLetter(\'' + id + '\')">Устгах</button>');
}

async function confirmDeleteLetter(id) {
  const item = lettersData.find(x => x.id === id);
  try {
    if (item && item.publishedId) await db.collection('publishedLetters').doc(item.publishedId).delete();
    await db.collection('letters').doc(id).delete();
    lettersData = lettersData.filter(x => x.id !== id);
    toast('Устгалаа.', 'success');
    closeModal();
    renderLettersPage();
  } catch (e) { toast('Алдаа: ' + e.message, 'error'); }
}
