let shopItemsData = [];
let shopOrdersData = [];

function openShop() {
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  const btn = document.getElementById('nav-shop');
  if (btn) btn.classList.add('active');
  document.getElementById('pageTitle').textContent = 'Шоп';
  document.getElementById('topbarActions').innerHTML = '<button class="btn btn-primary" onclick="editShopItem()">Нэмэх</button>';
  document.getElementById('pageContent').innerHTML = '<div class="spinner-wrap"><div class="spinner"></div></div>';
  shopAdmin();
}

async function shopAdmin() {
  const items = await db.collection('shopItems').get();
  shopItemsData = items.docs.map(d => ({ id: d.id, ...d.data() }));
  shopItemsData.sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
  const orders = await db.collection('shopOrders').orderBy('createdAt', 'desc').get();
  shopOrdersData = orders.docs.map(d => ({ id: d.id, ...d.data() }));
  renderShopAdmin();
}

function shopModeLabel(mode) {
  return mode === 'external' ? 'Өөр дэлгүүрийн холбоос' : 'Өөрийн бүтээгдэхүүн';
}

function renderShopAdmin() {
  const items = shopItemsData.map(item => {
    return '<div style="border-top:1px solid var(--line);padding:12px 0">'
      + '<strong>' + esc(item.title || '') + '</strong> '
      + '<span class="status-badge">' + (item.active ? 'идэвхтэй' : 'идэвхгүй') + '</span> '
      + '<span>' + esc(shopModeLabel(item.mode)) + '</span>'
      + (item.price ? ' · ' + esc(String(item.price)) + ' ₮' : '')
      + '<div style="margin-top:8px"><button class="btn btn-secondary btn-sm" onclick="editShopItem(\'' + item.id + '\')">Засах</button> '
      + '<button class="btn btn-danger btn-sm" onclick="deleteShopItem(\'' + item.id + '\')">Устгах</button></div></div>';
  }).join('') || '<div class="empty-state">Бараа алга</div>';

  const orders = shopOrdersData.map(order => {
    return '<div style="border-top:1px solid var(--line);padding:12px 0">'
      + '<strong>' + esc(order.name || '') + '</strong> · ' + esc(order.itemTitle || '')
      + '<div>' + esc(order.contact || '') + '</div>'
      + '<div>' + esc(order.address || '') + '</div>'
      + '<div>' + esc(order.message || '') + '</div>'
      + '<select id="shop-order-' + order.id + '" onchange="saveShopOrder(\'' + order.id + '\')">'
      + ['new', 'contacted', 'done'].map(key => '<option value="' + key + '"' + (order.status === key ? ' selected' : '') + '>' + ({ new: 'шинэ', contacted: 'холбогдсон', done: 'дууссан' }[key]) + '</option>').join('')
      + '</select></div>';
  }).join('') || '<div class="empty-state">Захиалга алга</div>';

  document.getElementById('pageContent').innerHTML = '<div class="section-card"><h3>Бараа</h3>' + items + '</div>'
    + '<div class="section-card" style="margin-top:16px"><h3>Ирсэн захиалга</h3>' + orders + '</div>';
}

function editShopItem(id) {
  const item = shopItemsData.find(x => x.id === id) || { mode: 'direct', active: false };
  const body = '<div class="form-group"><label>Нэр</label><input id="shop-title" value="' + esc(item.title || '') + '"></div>'
    + '<div class="form-group"><label>Тайлбар</label><textarea id="shop-desc">' + esc(item.description || '') + '</textarea></div>'
    + '<div class="form-group"><label>Үнэ, төгрөг (заавал биш)</label><input id="shop-price" type="number" min="1" value="' + (item.price || '') + '"></div>'
    + '<div class="form-group"><label>Зургийн холбоос (заавал биш)</label><input id="shop-image" value="' + esc(item.imageUrl || '') + '"></div>'
    + '<div class="form-group"><label>Ангилал (заавал биш)</label><input id="shop-cat" value="' + esc(item.category || '') + '"></div>'
    + '<div class="form-group"><label>Эрэмбэ</label><input id="shop-sort" type="number" value="' + (item.sortOrder || 0) + '"></div>'
    + '<div class="form-group"><label>Төрөл</label><select id="shop-mode">'
    + '<option value="direct"' + (item.mode !== 'external' ? ' selected' : '') + '>Өөрийн бүтээгдэхүүн</option>'
    + '<option value="external"' + (item.mode === 'external' ? ' selected' : '') + '>Өөр дэлгүүрийн холбоос</option>'
    + '</select></div>'
    + '<div class="form-group"><label>Дэлгүүрийн холбоос</label><input id="shop-url" value="' + esc(item.externalUrl || '') + '" placeholder="https://"></div>'
    + '<label><input id="shop-active" type="checkbox"' + (item.active ? ' checked' : '') + '> Идэвхтэй</label>';
  openModal(id ? 'Бараа засах' : 'Бараа нэмэх', body,
    '<button class="btn btn-primary" onclick="saveShopItem(\'' + (id || '') + '\')">Хадгалах</button>'
    + '<button class="btn btn-secondary" onclick="closeModal()">Хаах</button>', true);
}

async function saveShopItem(id) {
  const title = document.getElementById('shop-title').value.trim();
  const mode = document.getElementById('shop-mode').value;
  const externalUrl = document.getElementById('shop-url').value.trim();
  const priceRaw = document.getElementById('shop-price').value.trim();
  const price = priceRaw === '' ? null : Number(priceRaw);
  if (!title) { toast('Нэрээ бичнэ үү.', 'error'); return; }
  if (price !== null && (!Number.isInteger(price) || price < 1)) { toast('Үнэ бүхэл төгрөг байна.', 'error'); return; }
  if (mode === 'external' && !/^https?:\/\//i.test(externalUrl)) { toast('Дэлгүүрийн холбоос http эсвэл https байна.', 'error'); return; }
  const payload = {
    title: title.slice(0, 120),
    description: document.getElementById('shop-desc').value.trim().slice(0, 500),
    price,
    imageUrl: document.getElementById('shop-image').value.trim().slice(0, 500),
    category: document.getElementById('shop-cat').value.trim().slice(0, 60),
    sortOrder: Number(document.getElementById('shop-sort').value) || 0,
    mode,
    externalUrl: mode === 'external' ? externalUrl : '',
    active: document.getElementById('shop-active').checked
  };
  try {
    if (id) await db.collection('shopItems').doc(id).set(payload, { merge: true });
    else {
      payload.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      await db.collection('shopItems').add(payload);
    }
    toast('Хадгалагдлаа.', 'success');
    closeModal();
    shopAdmin();
  } catch (e) { toast('Алдаа: ' + e.message, 'error'); }
}

function deleteShopItem(id) {
  openModal('Устгах', '<p>Энэ барааг устгах уу?</p>',
    '<button class="btn btn-secondary" onclick="closeModal()">Болих</button>'
    + '<button class="btn btn-danger" onclick="confirmDeleteShopItem(\'' + id + '\')">Устгах</button>');
}

async function confirmDeleteShopItem(id) {
  try {
    await db.collection('shopItems').doc(id).delete();
    toast('Устгалаа.', 'success');
    closeModal();
    shopAdmin();
  } catch (e) { toast('Алдаа: ' + e.message, 'error'); }
}

async function saveShopOrder(id) {
  const status = document.getElementById('shop-order-' + id).value;
  try {
    await db.collection('shopOrders').doc(id).update({ status });
    toast('Төлөв хадгалагдлаа.', 'success');
  } catch (e) { toast('Алдаа: ' + e.message, 'error'); }
}
