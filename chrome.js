(function () {
  const path = (location.pathname.replace(/\/$/, '') || '/');
  const readPaths = ['/bichver', '/video', '/surgalt'];
  const onRead = readPaths.some(p => path === p || path.startsWith(p + '/'));

  function on(href) {
    if (href === '/') return path === '/' ? ' on' : '';
    return path === href || path.startsWith(href + '/') ? ' on' : '';
  }

  const social = `
    <a class="tb-soc" href="https://www.facebook.com/burmaa.batmunkh.2025/" target="_blank" rel="noopener noreferrer me" aria-label="Facebook"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 12.07C22 6.48 17.52 2 12 2S2 6.48 2 12.07C2 17.1 5.66 21.24 10.44 22v-7.03H7.9v-2.91h2.54V9.84c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.44 2.91h-2.34V22C18.34 21.24 22 17.1 22 12.07z"/></svg></a>
    <a class="tb-soc" href="https://www.youtube.com/@buram_mn" target="_blank" rel="noopener noreferrer me" aria-label="YouTube"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.8zM9.8 15.5v-7l6.2 3.5-6.2 3.5z"/></svg></a>
    <a class="tb-soc" href="https://www.instagram.com/batmunkhburmaa/" target="_blank" rel="noopener noreferrer me" aria-label="Instagram"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm10 2H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm-5 3.2A3.8 3.8 0 1 1 8.2 12 3.8 3.8 0 0 1 12 8.2zm0 1.6A2.2 2.2 0 1 0 14.2 12 2.2 2.2 0 0 0 12 9.8zM17.4 6.6a1 1 0 1 1-1 1 1 1 0 0 1 1-1z"/></svg></a>`;

  const top = `
<div class="mobile-nav" id="mobileNav">
  <button class="mob-close" type="button" onclick="closeMob()" aria-label="Цэс хаах">✕</button>
  <a class="nl${on('/')}" href="/">Нүүр</a>
  <a class="nl${on('/about')}" href="/about">Миний тухай</a>
  <a class="nl${on('/nom')}" href="/nom">Ном</a>
  <p class="mob-group">Унших &amp; Үзэх</p>
  <a class="nl${on('/bichver')}" href="/bichver">Бичвэрүүд</a>
  <a class="nl${on('/video')}" href="/video">Подкаст &amp; Видео</a>
  <a class="nl${on('/surgalt')}" href="/surgalt">Сургалт</a>
  <a class="nl${on('/zahidal')}" href="/zahidal">Захидал</a>
  <a class="nl${on('/yariltsah')}" href="/yariltsah">Надтай ярилцах</a>
  <a class="nl${on('/shop')}" href="/shop">Шоп</a>
</div>
<div class="topbar">
  <div class="tb-left">
    <span>Бурмаа Батмөнх</span>
    <a class="tb-mail" href="mailto:buramhan9910@gmail.com">buramhan9910@gmail.com</a>
  </div>
  <div class="tb-socials">${social}</div>
</div>
<nav class="nav" id="mainNav" aria-label="Гол цэс">
  <div class="nav-wrap">
    <a class="nav-brand" href="/">Buram.mn</a>
    <div class="nav-links">
      <a class="nl${on('/')}" href="/">Нүүр</a>
      <a class="nl${on('/about')}" href="/about">Миний тухай</a>
      <a class="nl${on('/nom')}" href="/nom">Ном</a>
      <div class="nav-drop" id="readDrop">
        <button type="button" class="${onRead ? 'on' : ''}" aria-expanded="false" aria-haspopup="true" id="readBtn">Унших &amp; Үзэх</button>
        <div class="nav-menu" role="menu">
          <a role="menuitem" class="${on('/bichver')}" href="/bichver">Бичвэрүүд</a>
          <a role="menuitem" class="${on('/video')}" href="/video">Подкаст &amp; Видео</a>
          <a role="menuitem" class="${on('/surgalt')}" href="/surgalt">Сургалт</a>
        </div>
      </div>
      <a class="nl${on('/zahidal')}" href="/zahidal">Захидал</a>
      <a class="nl${on('/yariltsah')}" href="/yariltsah">Надтай ярилцах</a>
      <a class="nl${on('/shop')}" href="/shop">Шоп</a>
    </div>
    <button id="authBtn" type="button">Нэвтрэх</button>
    <button class="ham-btn" id="hamBtn" type="button" aria-label="Цэс" aria-expanded="false" onclick="toggleMob()">
      <span></span><span></span><span></span>
    </button>
  </div>
</nav>`;

  const foot = `
<footer class="footer">
  <div class="footer-grid">
    <div>
      <div class="f-logo">Buram.mn</div>
      <p class="f-tag">Дотно. Бурмаа Батмөнхийн хуудас.</p>
    </div>
    <div>
      <p class="f-col-title">Хуудас</p>
      <div class="f-links">
        <a class="f-link" href="/about">Миний тухай</a>
        <a class="f-link" href="/nom">Ном</a>
        <a class="f-link" href="/bichver">Бичвэрүүд</a>
        <a class="f-link" href="/video">Подкаст &amp; Видео</a>
        <a class="f-link" href="/surgalt">Сургалт</a>
        <a class="f-link" href="/zahidal">Захидал</a>
        <a class="f-link" href="/yariltsah">Надтай ярилцах</a>
        <a class="f-link" href="/shop">Шоп</a>
      </div>
    </div>
    <div>
      <p class="f-col-title">Холбоо барих</p>
      <div class="f-links">
        <a class="f-link" href="mailto:buramhan9910@gmail.com">buramhan9910@gmail.com</a>
        <a class="f-link" href="https://www.buram.mn">buram.mn</a>
        <a class="f-link" href="https://www.facebook.com/burmaa.batmunkh.2025/" target="_blank" rel="noopener noreferrer me">Facebook</a>
        <a class="f-link" href="https://www.youtube.com/@buram_mn" target="_blank" rel="noopener noreferrer me">YouTube</a>
        <a class="f-link" href="https://www.instagram.com/batmunkhburmaa/" target="_blank" rel="noopener noreferrer me">Instagram</a>
      </div>
    </div>
  </div>
  <div class="footer-copy">
    <span>© 2026 Бурмаа Батмөнх · Buram.mn</span>
    <a href="/admin">Админ</a>
  </div>
</footer>`;

  const masthead = document.querySelector('.masthead');
  if (masthead) {
    const wrap = document.createElement('div');
    wrap.innerHTML = top;
    const nav = wrap.querySelector('#mainNav');
    const mobile = wrap.querySelector('#mobileNav');
    const topbar = wrap.querySelector('.topbar');
    document.body.insertBefore(mobile, document.body.firstChild);
    document.body.insertBefore(topbar, masthead);
    masthead.insertAdjacentElement('afterend', nav);
  } else {
    document.body.insertAdjacentHTML('afterbegin', top);
  }
  document.body.insertAdjacentHTML('beforeend', `
<div class="modal-bg" id="authModal">
  <div class="modal-card" role="dialog" aria-modal="true" aria-label="Нэвтрэх">
    <div class="auth-tabs">
      <button type="button" id="tabLogin" class="on" onclick="switchAuthTab('login')">Нэвтрэх</button>
      <button type="button" id="tabReg" onclick="switchAuthTab('register')">Бүртгүүлэх</button>
    </div>
    <div class="modal-pad">
      <div id="authLoginForm">
        <div class="field"><label for="aEmail">Имэйл</label><input id="aEmail" type="email" autocomplete="username" placeholder="Имэйл хаяг"></div>
        <div class="field"><label for="aPwd">Нууц үг</label><input id="aPwd" type="password" autocomplete="current-password" placeholder="Нууц үг"></div>
        <button class="primary-btn" type="button" onclick="doAuth('login')">Нэвтрэх</button>
      </div>
      <div id="authRegForm" class="is-hidden">
        <div class="field"><label for="aName">Нэр</label><input id="aName" type="text" autocomplete="name" placeholder="Таны нэр"></div>
        <div class="field"><label for="aRegEmail">Имэйл</label><input id="aRegEmail" type="email" autocomplete="email" placeholder="Имэйл хаяг"></div>
        <div class="field"><label for="aRegPwd">Нууц үг</label><input id="aRegPwd" type="password" autocomplete="new-password" placeholder="6-аас дээш тэмдэгт"></div>
        <button class="primary-btn" type="button" onclick="doAuth('register')">Бүртгүүлэх</button>
      </div>
      <p class="auth-err" id="authErr" role="status"></p>
      <button class="ghost-btn" type="button" onclick="closeAuthModal()">Хаах</button>
    </div>
  </div>
</div>
<div id="toastWrap" aria-live="polite"></div>`);
  document.body.insertAdjacentHTML('beforeend', foot);

  window.toggleMob = function () {
    const open = document.getElementById('mobileNav').classList.toggle('open');
    const ham = document.getElementById('hamBtn');
    ham.classList.toggle('open', open);
    ham.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  window.closeMob = function () {
    document.getElementById('mobileNav').classList.remove('open');
    const ham = document.getElementById('hamBtn');
    ham.classList.remove('open');
    ham.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  };

  const drop = document.getElementById('readDrop');
  const btn = document.getElementById('readBtn');
  function setOpen(open) {
    drop.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(!drop.classList.contains('open'));
  });
  drop.addEventListener('mouseenter', () => setOpen(true));
  drop.addEventListener('mouseleave', () => setOpen(false));
  document.addEventListener('click', (e) => {
    if (!drop.contains(e.target)) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { setOpen(false); closeMob(); }
  });
  window.addEventListener('scroll', () => {
    document.getElementById('mainNav').classList.toggle('scrolled', scrollY > 40);
  }, { passive: true });
})();
