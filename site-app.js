
const firebaseConfig = {
  apiKey: "AIzaSyDsybsYv4YT-7v1_HVmaeruinjY_dAKQJM",
  authDomain: "burammn-7389c.firebaseapp.com",
  projectId: "burammn-7389c",
  storageBucket: "burammn-7389c.firebasestorage.app",
  messagingSenderId: "803561902606",
  appId: "1:803561902606:web:ec320cc70107cf5488e25f",
  measurementId: "G-9W14FZJ5J6"
};

let auth = null, db = null, currentUser = null;
try {
  if (typeof firebase === 'undefined') throw new Error('Firebase SDK ачаалсангүй');
  firebase.initializeApp(firebaseConfig);
  auth = firebase.auth();
  db = firebase.firestore();
  try { firebase.analytics(); } catch (err) { console.warn(err); }
} catch (err) {
  console.warn(err);
}

function toast(msg, type) {
  const wrap = document.getElementById('toastWrap');
  const el = document.createElement('div');
  el.className = 'toast' + (type ? ' ' + type : '');
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 3600);
}

function openAuthModal() {
  document.getElementById('authModal').style.display = 'flex';
}
function closeAuthModal() {
  const modal = document.getElementById('authModal');
  if (!modal) return;
  modal.style.display = 'none';
  const err = document.getElementById('authErr');
  if (err) err.textContent = '';
}
const authModalEl = document.getElementById('authModal');
if (authModalEl) authModalEl.addEventListener('click', e => {
  if (e.target.id === 'authModal') closeAuthModal();
});

function switchAuthTab(tab) {
  const login = tab === 'login';
  document.getElementById('authLoginForm').classList.toggle('is-hidden', !login);
  document.getElementById('authRegForm').classList.toggle('is-hidden', login);
  document.getElementById('tabLogin').classList.toggle('on', login);
  document.getElementById('tabReg').classList.toggle('on', !login);
}

const authBtnEl = document.getElementById('authBtn');
if (authBtnEl) authBtnEl.addEventListener('click', () => {
  if (!auth) { toast('Нэвтрэх одоогоор боломжгүй. Имэйлээр бичээрэй.', 'error'); return; }
  if (currentUser) {
    if (confirm('Гарах уу?')) auth.signOut().then(() => toast('Гарлаа.'));
  } else {
    openAuthModal();
  }
});

if (auth) {
  auth.onAuthStateChanged(user => {
    currentUser = user;
    const btn = document.getElementById('authBtn');
    if (btn) btn.textContent = user ? (user.displayName || user.email.split('@')[0]) : 'Нэвтрэх';
  });
}

const authMsgs = {
  'auth/user-not-found': 'Хэрэглэгч олдсонгүй.',
  'auth/wrong-password': 'Нууц үг буруу байна.',
  'auth/invalid-credential': 'Имэйл эсвэл нууц үг буруу байна.',
  'auth/invalid-login-credentials': 'Имэйл эсвэл нууц үг буруу байна.',
  'auth/email-already-in-use': 'Энэ имэйл бүртгэлтэй байна.',
  'auth/weak-password': 'Нууц үг хэтэрхий богино. 6-аас дээш тэмдэгт оруулна уу.',
  'auth/invalid-email': 'Имэйл буруу байна.',
  'auth/too-many-requests': 'Хэт олон оролдлого. Түр хүлээнэ үү.'
};

async function doAuth(type) {
  const errEl = document.getElementById('authErr');
  errEl.textContent = '';
  if (!auth || !db) { errEl.textContent = 'Нэвтрэх одоогоор боломжгүй.'; return; }
  try {
    if (type === 'login') {
      const email = document.getElementById('aEmail').value.trim();
      const pwd = document.getElementById('aPwd').value;
      if (!email || !pwd) { errEl.textContent = 'Имэйл, нууц үгээ оруулна уу.'; return; }
      await auth.signInWithEmailAndPassword(email, pwd);
      closeAuthModal();
      toast('Амжилттай нэвтэрлээ.', 'success');
    } else {
      const name = document.getElementById('aName').value.trim();
      const email = document.getElementById('aRegEmail').value.trim();
      const pwd = document.getElementById('aRegPwd').value;
      if (!email || !pwd) { errEl.textContent = 'Имэйл, нууц үгээ оруулна уу.'; return; }
      const cred = await auth.createUserWithEmailAndPassword(email, pwd);
      if (name) await cred.user.updateProfile({ displayName: name });
      await db.collection('users').doc(cred.user.uid).set({
        email, displayName: name || null, role: 'user',
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      closeAuthModal();
      toast('Бүртгэл үүслээ.', 'success');
    }
  } catch (e) {
    errEl.textContent = authMsgs[e.code] || 'Алдаа гарлаа. Дахин оролдоно уу.';
  }
}

const aPwd = document.getElementById('aPwd');
const aRegPwd = document.getElementById('aRegPwd');
if (aPwd) aPwd.addEventListener('keydown', e => { if (e.key === 'Enter') doAuth('login'); });
if (aRegPwd) aRegPwd.addEventListener('keydown', e => { if (e.key === 'Enter') doAuth('register'); });

function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

const subForm = document.getElementById('subForm');
if (subForm) subForm.addEventListener('submit', async () => {
  const input = document.getElementById('subEmail');
  const btn = document.getElementById('subBtn');
  const email = input.value.trim();
  if (!validEmail(email)) { toast('Имэйл хаягаа зөв оруулна уу.'); return; }
  if (!db) { toast('Одоогоор бүртгэж чадсангүй. Имэйлээр бичээрэй.', 'error'); return; }
  btn.disabled = true;
  try {
    await db.collection('subscribers').add({
      email,
      subscribedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    toast('Хүлээн авлаа. Баярлалаа.', 'success');
    input.value = '';
  } catch (e) {
    console.warn(e);
    toast('Бүртгэж чадсангүй. Имэйлээр бичээрэй.', 'error');
  }
  btn.disabled = false;
});

let allArticles = [];
function esc(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function fmtD(ts) {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  if (isNaN(d.getTime())) return '';
  return d.getFullYear() + '.' + String(d.getMonth()+1).padStart(2,'0') + '.' + String(d.getDate()).padStart(2,'0');
}
const ARTICLE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="#b8845a" stroke-width="1.3" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>';

function showArticlesQuiet() {
  document.getElementById('articlesEmpty').classList.remove('is-hidden');
  document.getElementById('cardGrid').classList.add('is-hidden');
  document.getElementById('artListBlock').classList.add('is-hidden');
}

const POST_CATS = ['Амьдралын түүх', 'Өдрийн тэмдэглэл', 'Аяллын тэмдэглэл', 'Бичих тухай', 'Уншигчдын түүх'];
let activeCat = '';
function normCat(c) {
  const t = String(c || '').trim();
  return t === 'Таны түүх' ? 'Уншигчдын түүх' : t;
}
const catFilters = document.getElementById('catFilters');
if (catFilters) catFilters.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  activeCat = btn.dataset.cat || '';
  document.querySelectorAll('#catFilters button').forEach(b => b.classList.toggle('on', b === btn));
  renderArticles(allArticles);
});

function articleCardHtml(a, wide) {
  const paid = !!a.isPaid;
  const badge = paid ? '<span class="card-badge b-paid">Нэвтэрсэн уншигчдад</span>' : '<span class="card-badge b-free">Нээлттэй</span>';
  const thumb = a.imageUrl
    ? `<div class="card-thumb"><img src="${esc(a.imageUrl)}" alt=""></div>`
    : `<div class="card-thumb">${ARTICLE_SVG}</div>`;
  const bits = [fmtD(a.createdAt), a.readTime ? a.readTime + ' мин' : ''].filter(Boolean);
  return `<article class="card${wide ? ' w2' : ''}" onclick="openArticleModal('${esc(a.id)}')">
    ${thumb}
    <div class="card-body">
      ${badge}
      <p class="card-cat">${esc(normCat(a.category))}</p>
      <h3 class="card-title">${esc(a.title || '')}</h3>
      <p class="card-excerpt">${esc(a.excerpt || '')}</p>
      <p class="card-meta">${bits.map(esc).join(' · ')}</p>
    </div>
  </article>`;
}

function renderArticles(list) {
  const pub = list.filter(a => a.published !== false);
  const posts = activeCat ? pub.filter(a => normCat(a.category) === activeCat) : pub;
  const empty = document.getElementById('articlesEmpty');
  if (empty) empty.textContent = activeCat ? 'Энэ ангилалд бичвэр алга.' : 'Шинэ бичвэр энд гарна. Одоогоор нийтлэл алга.';
  if (!posts.length) { showArticlesQuiet(); return; }
  const featured = posts.find(a => a.featured) || null;
  const rest = featured ? posts.filter(a => a.id !== featured.id) : posts.slice();
  const ordered = featured ? [featured, ...rest] : rest;
  const cards = ordered.slice(0, 3);
  const more = ordered.slice(3);
  document.getElementById('articlesEmpty').classList.add('is-hidden');
  const grid = document.getElementById('cardGrid');
  grid.classList.remove('is-hidden');
  grid.innerHTML = cards.map((a, i) => {
    const wide = i === 0 && cards.length !== 2;
    const paid = !!a.isPaid;
    const badge = paid ? '<span class="card-badge b-paid">Нэвтэрсэн уншигчдад</span>' : '<span class="card-badge b-free">Нээлттэй</span>';
    const thumb = a.imageUrl
      ? `<div class="card-thumb"><img src="${esc(a.imageUrl)}" alt=""></div>`
      : `<div class="card-thumb">${ARTICLE_SVG}</div>`;
    const bits = [fmtD(a.createdAt), a.readTime ? a.readTime + ' мин' : ''].filter(Boolean);
    return `<article class="card${wide ? ' w2' : ''}" onclick="openArticleModal('${esc(a.id)}')">
      ${thumb}
      <div class="card-body">
        ${badge}
        <p class="card-cat">${esc(normCat(a.category))}</p>
        <h3 class="card-title">${esc(a.title || '')}</h3>
        <p class="card-excerpt">${esc(a.excerpt || '')}</p>
        <p class="card-meta">${bits.map(esc).join(' · ')}</p>
      </div>
    </article>`;
  }).join('');
  const block = document.getElementById('artListBlock');
  if (!more.length) {
    block.classList.add('is-hidden');
  } else {
    block.classList.remove('is-hidden');
    document.getElementById('artList').innerHTML = more.map(a => {
      const thumb = a.imageUrl
        ? `<div class="art-thumb"><img src="${esc(a.imageUrl)}" alt=""></div>`
        : `<div class="art-thumb">${ARTICLE_SVG}</div>`;
      return `<div class="art-item" onclick="openArticleModal('${esc(a.id)}')">
        ${thumb}
        <div>
          <p class="art-cat">${esc(a.category || '')}</p>
          <p class="art-item-title">${esc(a.title || '')}</p>
          <p class="art-item-meta">${esc(fmtD(a.createdAt))}</p>
        </div>
      </div>`;
    }).join('');
  }
}

function sortByDate(arr) {
  return arr.slice().sort((a, b) => {
    const ta = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0;
    const tb = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0;
    return tb - ta;
  });
}

async function loadArticles() {
  if (!db) { showArticlesQuiet(); return; }
  const withTimeout = (p) => Promise.race([
    p,
    new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000))
  ]);
  try {
    let snap;
    try {
      snap = await withTimeout(db.collection('articles').orderBy('createdAt', 'desc').get());
    } catch (err) {
      console.warn(err);
      snap = await withTimeout(db.collection('articles').get());
    }
    allArticles = sortByDate(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    renderArticles(allArticles);
  } catch (err) {
    console.warn(err);
    showArticlesQuiet();
  }
}

function openArticleModal(id) {
  const a = allArticles.find(x => x.id === id);
  if (!a) return;
  const locked = !!(a.isPaid && !currentUser);
  const paras = String(a.content || '').split('\n').filter(p => p.trim());
  let body;
  if (locked) {
    const preview = paras.slice(0, 2).map(p => `<p>${esc(p)}</p>`).join('');
    body = `${preview || '<p>Энэ бичвэрийн эхлэл энд байна.</p>'}
      <div class="art-paywall">
        <p>Үргэлжлэлийг нь нэвтэрч уншина.</p>
        <button class="art-pw-btn" type="button" onclick="closeArticleModal();openAuthModal()">Нэвтрэх</button>
      </div>`;
  } else {
    body = `<div class="art-body">${paras.length ? paras.map(p => `<p>${esc(p)}</p>`).join('') : '<p>Энэ бичвэрт текст хараахан алга.</p>'}</div>`;
  }
  document.getElementById('artModalContent').innerHTML = `
    <p class="art-modal-cat">${esc(a.category || 'Бичвэр')}</p>
    <h2 class="art-modal-title" id="artModalTitle">${esc(a.title || '')}</h2>
    <div class="art-modal-info">
      <span>Бурмаа Батмөнх</span>
      ${fmtD(a.createdAt) ? '<span>' + esc(fmtD(a.createdAt)) + '</span>' : ''}
    </div>
    ${body}`;
  const modal = document.getElementById('articleModal');
  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';
}
function closeArticleModal() {
  const modal = document.getElementById('articleModal');
  if (!modal || modal.style.display === 'none') return;
  modal.style.display = 'none';
  if (!document.getElementById('mobileNav').classList.contains('open')) document.body.style.overflow = '';
}
const articleModalEl = document.getElementById('articleModal');
if (articleModalEl) articleModalEl.addEventListener('click', function (e) {
  if (e.target === this) closeArticleModal();
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  closeArticleModal();
  closeBook();
  closeAuthModal();
  closeMob();
});

const BOOK_ID = 'hicheehgui';
const BOOK_TITLE = 'Хичээхгүй байх эрх';
let bookChapters = [];
let bookMeta = { description: '', coverUrl: '', mbookUrl: '' };
let bookIndex = 0;

function safeHttpUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    const url = new URL(raw);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch (err) { /* not a url */ }
  return '';
}

function renderBookCover() {
  const cover = document.getElementById('bookCover');
  const coverUrl = safeHttpUrl(bookMeta.coverUrl);
  if (coverUrl) {
    cover.removeAttribute('aria-hidden');
    cover.innerHTML = `<img src="${esc(coverUrl)}" alt="${esc(BOOK_TITLE)}">`;
  }
}

function renderBookMd(src) {
  const inline = (s) => {
    let t = esc(s);
    t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    t = t.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    return t;
  };
  const blocks = String(src || '').replace(/\r\n/g, '\n').trim().split(/\n{2,}/);
  return '<div class="book-md">' + blocks.map(block => {
    const lines = block.split('\n');
    if (lines.every(l => /^\s*>/.test(l))) {
      const inner = lines.map(l => l.replace(/^\s*>\s?/, '')).join(' ');
      return '<blockquote><p>' + inline(inner) + '</p></blockquote>';
    }
    return '<p>' + inline(lines.join(' ')) + '</p>';
  }).join('') + '</div>';
}

function openBook(index) {
  const readable = bookChapters.filter(ch => ch.free !== false && String(ch.content || '').trim() && Number(ch.number) <= 3);
  if (!readable.length) return;
  bookChapters = readable;
  bookIndex = Math.max(0, Math.min(index, bookChapters.length - 1));
  const ch = bookChapters[bookIndex];
  const label = Number(ch.number) === 0 ? 'Оршил' : ('Бүлэг ' + ch.number);
  document.getElementById('bookModalKicker').textContent = BOOK_TITLE + ' · ' + label;
  document.getElementById('bookModalTitle').textContent = ch.title || label;
  document.getElementById('bookModalBody').innerHTML = renderBookMd(ch.content);
  const last = bookIndex === bookChapters.length - 1;
  document.getElementById('bookEnd').classList.toggle('is-hidden', !last);
  const link = document.getElementById('bookMbook');
  const mbook = safeHttpUrl(bookMeta.mbookUrl);
  if (last && mbook) {
    link.href = mbook;
    link.classList.remove('is-hidden');
  } else {
    link.removeAttribute('href');
    link.classList.add('is-hidden');
  }
  document.getElementById('bookPrev').classList.toggle('is-hidden', bookIndex === 0);
  document.getElementById('bookNext').classList.toggle('is-hidden', last);
  document.querySelector('#bookModal .book-turn').classList.toggle('is-hidden', bookIndex === 0 && last);
  const modal = document.getElementById('bookModal');
  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';
  modal.scrollTop = 0;
}

function closeBook() {
  const modal = document.getElementById('bookModal');
  if (!modal || modal.style.display === 'none') return;
  modal.style.display = 'none';
  if (!document.getElementById('mobileNav').classList.contains('open') &&
      (!document.getElementById('articleModal') || document.getElementById('articleModal').style.display !== 'flex')) {
    document.body.style.overflow = '';
  }
}

const bookModalEl = document.getElementById('bookModal');
if (bookModalEl) bookModalEl.addEventListener('click', function (e) {
  if (e.target === this) closeBook();
});
const bookPrev = document.getElementById('bookPrev');
const bookNext = document.getElementById('bookNext');
const bookToc = document.getElementById('bookToc');
if (bookPrev) bookPrev.addEventListener('click', () => openBook(bookIndex - 1));
if (bookNext) bookNext.addEventListener('click', () => openBook(bookIndex + 1));
if (bookToc) bookToc.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-ch]');
  if (!btn) return;
  const n = Number(btn.dataset.ch);
  const idx = bookChapters.findIndex(ch => Number(ch.number) === n);
  if (idx >= 0) openBook(idx);
});

async function loadBook() {
  try {
      const res = await fetch('/data/book-free.json');
    if (res.ok) {
      const data = await res.json();
      bookChapters = (data.chapters || [])
        .filter(ch => Number(ch.number) <= 3 && String(ch.content || '').trim())
        .sort((a, b) => Number(a.number) - Number(b.number));
    }
  } catch (err) {
    console.warn(err);
  }
  if (!db) return;
  try {
    const bookSnap = await db.collection('books').doc(BOOK_ID).get();
    if (bookSnap.exists) {
      const data = bookSnap.data() || {};
      if (data.coverUrl) bookMeta.coverUrl = data.coverUrl;
      if (data.mbookUrl) bookMeta.mbookUrl = data.mbookUrl;
      renderBookCover();
    }
  } catch (err) { console.warn(err); }
  try {
    const chapSnap = await db.collection('chapters').where('published', '==', true).get();
    chapSnap.docs.forEach(d => {
      const data = d.data() || {};
      const n = Number(data.number);
      if (!(n >= 0 && n <= 3)) return;
      if (!String(data.content || '').trim()) return;
      const ch = bookChapters.find(c => Number(c.number) === n);
      if (ch) {
        ch.content = data.content;
        if (data.title) ch.title = data.title;
      }
    });
  } catch (err) { console.warn(err); }
}

const waitForm = document.getElementById('waitForm');
if (waitForm) waitForm.addEventListener('submit', async () => {
  const email = document.getElementById('waitEmail').value.trim();
  const course = document.getElementById('waitCourse').value;
  const honeypot = document.getElementById('waitCompany').value.trim();
  const note = document.getElementById('waitNote');
  note.textContent = '';
  if (honeypot) { note.textContent = 'Хүлээн авлаа. Баярлалаа.'; return; }
  if (!validEmail(email)) { note.textContent = 'Имэйл хаягаа зөв оруулна уу.'; return; }
  if (!db) { note.textContent = 'Одоогоор хадгалж чадсангүй. Дараа дахин илгээнэ үү.'; return; }
  const btn = document.querySelector('#waitForm button');
  btn.disabled = true;
  try {
    await db.collection('waitlist').add({
      email,
      course,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    note.textContent = 'Хүлээн авлаа. Баярлалаа.';
    document.getElementById('waitEmail').value = '';
  } catch (e) {
    console.warn(e);
    note.textContent = 'Одоогоор хадгалж чадсангүй. Дараа дахин илгээнэ үү.';
  }
  btn.disabled = false;
});

async function loadExtras() {
  let instagram = '';
  let affiliates = [];
  try {
    const res = await fetch('/data/contact.json');
    if (res.ok) instagram = (await res.json()).instagram || '';
  } catch (e) { console.warn(e); }
  try {
    const res = await fetch('/data/affiliates.json');
    if (res.ok) affiliates = await res.json();
  } catch (e) { console.warn(e); }
  if (db) {
    try {
      const snap = await db.collection('site').doc('contact').get();
      if (snap.exists && snap.data().instagram) instagram = snap.data().instagram;
    } catch (e) { console.warn(e); }
    try {
      const snap = await db.collection('affiliates').get();
      if (!snap.empty) {
        const remote = {};
        snap.docs.forEach(d => { remote[d.id] = d.data(); });
        affiliates = affiliates.map(item => Object.assign({}, item, remote[item.id] || {}));
      }
    } catch (e) { console.warn(e); }
  }
  const ig = safeHttpUrl(instagram);
  document.querySelectorAll('[data-instagram]').forEach(a => {
    if (!ig) return;
    a.href = ig;
    a.classList.remove('is-hidden');
  });
  const visible = (affiliates || []).filter(item => safeHttpUrl(item.url));
  const block = document.getElementById('affiliateBlock');
  if (!visible.length || !block) return;
  document.getElementById('affiliateList').innerHTML = visible.map(item => {
    const url = safeHttpUrl(item.url);
    const desc = String(item.description || '').trim();
    return `<article class="aff-card"><h3>${esc(item.title || '')}</h3>${desc ? `<p>${esc(desc)}</p>` : ''}<p><a class="place-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a></p></article>`;
  }).join('');
  block.classList.remove('is-hidden');
}

if (document.getElementById('cardGrid')) loadArticles();
if (document.getElementById('bookToc')) loadBook();
loadExtras();
const articleId = location.pathname.split('/').filter(Boolean);
if (articleId[0] === 'bichver' && articleId[1]) {
  const want = decodeURIComponent(articleId[1]);
  const timer = setInterval(() => {
    if (allArticles.some(a => a.id === want)) { clearInterval(timer); openArticleModal(want); }
  }, 200);
  setTimeout(() => clearInterval(timer), 9000);
}
