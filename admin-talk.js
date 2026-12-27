let talkBookingsData = [];

function openTalk() {
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  const btn = document.getElementById('nav-talk');
  if (btn) btn.classList.add('active');
  document.getElementById('pageTitle').textContent = 'Ярилцах цаг';
  document.getElementById('topbarActions').innerHTML = '';
  document.getElementById('pageContent').innerHTML = '<div class="spinner-wrap"><div class="spinner"></div></div>';
  talkAdmin();
}

async function talkAdmin() {
  const settings = await db.collection('talkSettings').doc('default').get();
  const data = settings.exists ? settings.data() : {};
  const snap = await db.collection('talkBookings').orderBy('createdAt', 'desc').get();
  talkBookingsData = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  const statuses = [
    ['new', 'шинэ'],
    ['scheduled', 'цаг тохирсон'],
    ['paid', 'төлбөр төлсөн'],
    ['done', 'дууссан'],
    ['cancelled', 'цуцалсан']
  ];
  const rows = talkBookingsData.map(item => {
    return '<div style="border-top:1px solid var(--line);padding:12px 0">'
      + '<strong>' + esc(item.name || '') + '</strong> · ' + fmtDate(item.createdAt)
      + '<div>' + esc(item.format || '') + ' · ' + esc(item.timezone || '') + '</div>'
      + '<div>' + esc(item.preferredTime || '') + '</div>'
      + '<div>' + esc(item.contact || '') + '</div>'
      + '<div>' + esc(item.note || '') + '</div>'
      + '<select onchange="saveTalkStatus(\'' + item.id + '\', this.value)">'
      + statuses.map(pair => '<option value="' + pair[0] + '"' + (item.status === pair[0] ? ' selected' : '') + '>' + pair[1] + '</option>').join('')
      + '</select></div>';
  }).join('') || '<div class="empty-state">Хүсэлт алга</div>';

  document.getElementById('pageContent').innerHTML = '<div class="section-card"><h3>Тохиргоо</h3>'
    + '<div class="form-group"><label>Үнэ, төгрөг (хоосон бол нийтэд үнэ гарахгүй)</label><input id="talk-price" type="number" min="1" value="' + (data.price || '') + '"></div>'
    + '<div class="form-group"><label>Үргэлжлэх хугацаа, минут</label><input id="talk-duration" type="number" min="1" value="' + (data.durationMinutes || '') + '"></div>'
    + '<div class="form-group"><label>7 хоногийн цагийн тэмдэглэл</label><input id="talk-week" value="' + esc(data.weeklyNote || '') + '" placeholder="7 хоногт 3 цаг"></div>'
    + '<div class="form-group"><label>Төлбөрийн заавар</label><textarea id="talk-pay">' + esc(data.paymentNote || '') + '</textarea></div>'
    + '<button class="btn btn-primary" onclick="saveTalkSettings()">Хадгалах</button></div>'
    + '<div class="section-card" style="margin-top:16px"><h3>Ирсэн хүсэлтүүд</h3>' + rows + '</div>';
}

async function saveTalkSettings() {
  const priceRaw = document.getElementById('talk-price').value.trim();
  const durationRaw = document.getElementById('talk-duration').value.trim();
  const price = priceRaw === '' ? null : Number(priceRaw);
  const durationMinutes = durationRaw === '' ? null : Number(durationRaw);
  if (price !== null && (!Number.isInteger(price) || price < 1)) { toast('Үнэ бүхэл төгрөг байна.', 'error'); return; }
  if (durationMinutes !== null && (!Number.isInteger(durationMinutes) || durationMinutes < 1)) { toast('Хугацаа минутаар байна.', 'error'); return; }
  try {
    await db.collection('talkSettings').doc('default').set({
      price,
      durationMinutes,
      weeklyNote: document.getElementById('talk-week').value.trim().slice(0, 200),
      paymentNote: document.getElementById('talk-pay').value.trim().slice(0, 1000)
    }, { merge: true });
    toast('Хадгалагдлаа.', 'success');
  } catch (e) { toast('Алдаа: ' + e.message, 'error'); }
}

async function saveTalkStatus(id, status) {
  try {
    await db.collection('talkBookings').doc(id).update({ status });
    toast('Төлөв хадгалагдлаа.', 'success');
  } catch (e) { toast('Алдаа: ' + e.message, 'error'); }
}
