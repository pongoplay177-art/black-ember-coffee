/* ============================================================
   BLACK EMBER COFFEE — вся логика (v5 «Cinematic»)
   Новое: hero-exit, параллакс, светлая шапка,
   пресеты конструктора, расширенная выдача подбора.
   ============================================================ */
(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ---------- Loader ---------- */
  const loader = $('#loader');
  window.addEventListener('load', () => {
    setTimeout(() => loader.classList.add('loader--done'), 300);
  });
  // страховка: если load долго не приходит — прячем через 2.5 c
  setTimeout(() => loader.classList.add('loader--done'), 2500);

  /* ---------- Header: тень при скролле ---------- */
  const header = $('#siteHeader');
  const onScrollHeader = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 40);
  };
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  /* ---------- Мобильное меню ---------- */
  const navToggle = $('#navToggle');
  const navbar = $('#primaryNav');
  navToggle.addEventListener('click', () => {
    const open = navbar.classList.toggle('is-open');
    navToggle.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
  });
  navbar.addEventListener('click', (e) => {
    if (e.target.tagName === 'A') {
      navbar.classList.remove('is-open');
      navToggle.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    }
  });

  /* ---------- Фон: летящие угольки (canvas) ---------- */
  const canvas = $('#fx');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  const EMBER_COUNT = 70;
  const embers = [];
  for (let i = 0; i < EMBER_COUNT; i++) {
    embers.push({
      x: Math.random(),
      y: Math.random(),
      r: 0.6 + Math.random() * 1.8,
      speed: 0.12 + Math.random() * 0.35,
      drift: Math.random() * Math.PI * 2,
      driftSpeed: 0.004 + Math.random() * 0.01,
      alpha: 0.15 + Math.random() * 0.55,
      hue: 24 + Math.random() * 16
    });
  }

  // куда смещается «кластер» искр при переходе между сценами
  let fxTarget = { x: 50, y: 52 };
  let fxCurrent = { x: 50, y: 52 };

  let mouseX = 0, mouseY = 0;
  window.addEventListener('pointermove', (e) => {
    mouseX = (e.clientX / W - 0.5) * 30;
    mouseY = (e.clientY / H - 0.5) * 30;
  }, { passive: true });

  function drawEmbers() {
    ctx.clearRect(0, 0, W, H);

    fxCurrent.x += (fxTarget.x - fxCurrent.x) * 0.02;
    fxCurrent.y += (fxTarget.y - fxCurrent.y) * 0.02;
    const cx = (fxCurrent.x / 100) * W + mouseX;
    const cy = (fxCurrent.y / 100) * H + mouseY;

    for (const p of embers) {
      p.y -= p.speed / H * 100;
      p.drift += p.driftSpeed;
      if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }

      const x = p.x * W + Math.sin(p.drift) * 24 + (cx - W / 2) * 0.06;
      const y = p.y * H + (cy - H / 2) * 0.06;

      const flicker = 0.75 + 0.25 * Math.sin(p.drift * 6);
      ctx.beginPath();
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue}, 70%, 60%, ${p.alpha * flicker})`;
      ctx.fill();
    }
    requestAnimationFrame(drawEmbers);
  }
  drawEmbers();

  /* ---------- Сцены: активная сцена, точки, видео ---------- */
  const scenes = $$('.im-scene');
  const dotsWrap = $('#imDots');

  scenes.forEach((scene, i) => {
    const dot = document.createElement('button');
    dot.className = 'im-dot';
    dot.type = 'button';
    dot.setAttribute('aria-label', 'Сцена ' + (i + 1));
    dot.addEventListener('click', () => {
      scene.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    dotsWrap.appendChild(dot);
  });
  const dots = $$('.im-dot', dotsWrap);

  const videos = $$('.im-media');

  function setActiveScene() {
    const mid = window.scrollY + window.innerHeight / 2;
    let active = 0;
    scenes.forEach((scene, i) => {
      const rect = scene.getBoundingClientRect();
      const sceneMid = window.scrollY + rect.top + rect.height / 2;
      if (mid >= sceneMid - rect.height / 2) active = i;
    });

    dots.forEach((d, i) => d.classList.toggle('is-active', i === active));

    const scene = scenes[active];
    if (scene) {
      fxTarget.x = parseFloat(scene.dataset.fx) || 50;
      fxTarget.y = parseFloat(scene.dataset.fy) || 50;
    }

    // видео: играем только в видимой сцене
    videos.forEach((video, i) => {
      if (i !== active) {
        if (!video.paused) video.pause();
        return;
      }
      if (!video.src && video.dataset.src) video.src = video.dataset.src;
      if (video.src && video.paused) {
        video.play().catch(() => {});
      }
    });
  }
  window.addEventListener('scroll', setActiveScene, { passive: true });
  window.addEventListener('resize', setActiveScene);
  setActiveScene();

  $('#scrollCue').addEventListener('click', () => {
    if (scenes[1]) scenes[1].scrollIntoView({ behavior: 'smooth' });
  });

  /* ---------- Reveal-анимации ---------- */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  $$('.reveal').forEach((el) => revealObserver.observe(el));

  /* ---------- Hero exit: сжатие первой сцены ---------- */
  const heroShell = $('.hero-shell');
  const scrollCue = $('#scrollCue');
  const smoothstep = (t) => t * t * (3 - 2 * t);

  function heroExit() {
    if (!heroShell) return;
    const vh = window.innerHeight;
    const p = Math.min(Math.max(window.scrollY / (vh * 0.9), 0), 1);
    const e = smoothstep(p);
    heroShell.style.transform = 'scale(' + (1 - 0.2 * e).toFixed(4) + ')';
    heroShell.style.borderRadius = (36 * e).toFixed(1) + 'px';
    heroShell.style.filter = 'brightness(' + (1 - 0.25 * e).toFixed(3) + ')';
    if (scrollCue) scrollCue.style.opacity = Math.max(0, 1 - p * 1.6).toFixed(2);
  }

  /* ---------- Параллакс кадров сцен ---------- */
  const parallaxMedia = $$('.im-scene:not(.im-scene--hero) .im-media');

  function parallax() {
    if (!parallaxMedia.length) return;
    const vh = window.innerHeight;
    parallaxMedia.forEach((media) => {
      const scene = media.closest('.im-scene');
      const rect = scene.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > vh + 120) return;
      const t = Math.min(Math.max((vh - rect.top) / (vh + rect.height), 0), 1);
      const y = (0.5 - t) * 90;
      media.style.transform = 'translateY(' + y.toFixed(1) + 'px) scale(1.12)';
    });
  }

  /* ---------- Светлая шапка над светлыми главами ---------- */
  const lightSections = $$('.theme-light');

  function headerTheme() {
    if (!lightSections.length) return;
    let light = false;
    for (const s of lightSections) {
      const r = s.getBoundingClientRect();
      if (r.top <= 72 && r.bottom >= 0) { light = true; break; }
    }
    header.classList.toggle('is-light', light);
  }

  let ticking = false;
  function onScrollFrame() {
    ticking = false;
    heroExit();
    parallax();
    headerTheme();
  }
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScrollFrame);
    }
  }, { passive: true });
  onScrollFrame();

  /* ---------- Досье сорта ---------- */
  const panels = $$('.dossier-panel');
  const rsDots = $$('.rs-dot');
  const archIndex = $('#archIndex');
  const archTotal = $('#archTotal');
  const archName  = $('#archName');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  archTotal.textContent = String(panels.length).padStart(2, '0');

  let activePanel = 0;

  function renderDossier(fillBars) {
    panels.forEach((panel, i) => {
      const active = i === activePanel;
      panel.classList.toggle('is-active', active);
      panel.querySelectorAll('.taste-map b').forEach((bar) => {
        bar.style.width = (active && fillBars) ? (bar.dataset.v || 0) + '%' : '0%';
      });
      const photo = panel.querySelector('.dossier-photo');
      if (photo) {
        photo.style.transform = '';
        photo.style.setProperty('--mx', '50%');
        photo.style.setProperty('--my', '50%');
      }
    });
    rsDots.forEach((dot, i) => dot.classList.toggle('is-active', i === activePanel));
    archIndex.textContent = String(activePanel + 1).padStart(2, '0');
    archName.textContent = rsDots[activePanel].dataset.name || '';
  }
  renderDossier(false);

  // шкалы заполняются, когда досье впервые появляется на экране
  let dossierSeen = false;
  const dossierObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && !dossierSeen) {
        dossierSeen = true;
        panels[activePanel].querySelectorAll('.taste-map b').forEach((bar) => {
          bar.style.width = (bar.dataset.v || 0) + '%';
        });
        dossierObserver.disconnect();
      }
    });
  }, { threshold: 0.25 });
  if ($('#dossier')) dossierObserver.observe($('#dossier'));

  rsDots.forEach((dot, i) => {
    dot.addEventListener('click', () => {
      if (i !== activePanel) { activePanel = i; renderDossier(true); }
    });
  });

  // стрелки клавиатуры, пока архив на экране
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea')) return;
    const sec = $('#archive');
    if (!sec) return;
    const r = sec.getBoundingClientRect();
    if (r.top > window.innerHeight * 0.6 || r.bottom < window.innerHeight * 0.4) return;
    if (e.key === 'ArrowRight') { activePanel = (activePanel + 1) % panels.length; renderDossier(true); }
    if (e.key === 'ArrowLeft')  { activePanel = (activePanel - 1 + panels.length) % panels.length; renderDossier(true); }
  });

  /* 3D-наклон фото за курсором + блик */
  const dossierStage = $('#dossier');
  if (dossierStage && !reduceMotion) {
    dossierStage.addEventListener('mousemove', (e) => {
      const photo = panels[activePanel].querySelector('.dossier-photo');
      if (!photo) return;
      const r = photo.getBoundingClientRect();
      const mx = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1);
      const my = Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1);
      photo.style.setProperty('--mx', (mx * 100).toFixed(1) + '%');
      photo.style.setProperty('--my', (my * 100).toFixed(1) + '%');
      photo.style.transform =
        'perspective(900px) rotateY(' + ((0.5 - mx) * 10).toFixed(2) + 'deg)' +
        ' rotateX(' + ((my - 0.5) * 8).toFixed(2) + 'deg) scale(1.02)';
    });
    dossierStage.addEventListener('mouseleave', () => {
      const photo = panels[activePanel].querySelector('.dossier-photo');
      if (!photo) return;
      photo.style.transform = '';
      photo.style.setProperty('--mx', '50%');
      photo.style.setProperty('--my', '50%');
    });
  }

  /* ---------- Корзина ---------- */
  const overlay   = $('#overlay');
  const cartDrawer = $('#cartDrawer');
  const cartBody  = $('#cartBody');
  const cartTotal = $('#cartTotal');
  const cartCount = $('#cartCount');
  let cart = [];

  function openOverlay() {
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add('is-open'));
  }
  function closeOverlay() {
    overlay.classList.remove('is-open');
    setTimeout(() => { overlay.hidden = true; }, 300);
  }

  function renderCart() {
    cartBody.innerHTML = '';
    if (!cart.length) {
      cartBody.innerHTML = '<p class="cart-empty">Пока пусто. Добавьте что-нибудь из меню 🡒</p>';
    }
    cart.forEach((item, i) => {
      const row = document.createElement('div');
      row.className = 'cart-item';
      row.innerHTML =
        '<div class="ci-info"><b></b><span></span></div>' +
        '<div class="ci-qty">' +
          '<button type="button" data-act="dec" aria-label="Меньше">−</button>' +
          '<span></span>' +
          '<button type="button" data-act="inc" aria-label="Больше">+</button>' +
        '</div>';
      row.querySelector('.ci-info b').textContent = item.name;
      row.querySelector('.ci-info span').textContent = (item.price * item.qty).toLocaleString('ru-RU') + ' ₽';
      row.querySelector('.ci-qty span').textContent = item.qty;
      row.querySelector('[data-act="dec"]').addEventListener('click', () => {
        item.qty -= 1;
        if (item.qty <= 0) cart.splice(i, 1);
        renderCart();
      });
      row.querySelector('[data-act="inc"]').addEventListener('click', () => {
        item.qty += 1;
        renderCart();
      });
      cartBody.appendChild(row);
    });
    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    cartTotal.textContent = total.toLocaleString('ru-RU') + ' ₽';
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    cartCount.hidden = count === 0;
    cartCount.textContent = count;
  }

  function addToCart(name, price) {
    const found = cart.find((item) => item.name === name);
    if (found) found.qty += 1;
    else cart.push({ name, price, qty: 1 });
    renderCart();
  }

  $$('.cf-add, .menu-add').forEach((btn) => {
    btn.addEventListener('click', () => {
      addToCart(btn.dataset.name, parseInt(btn.dataset.price, 10));
      btn.classList.add('is-added');
      setTimeout(() => btn.classList.remove('is-added'), 400);
    });
  });

  function openCart() {
    openOverlay();
    cartDrawer.classList.add('is-open');
    cartDrawer.setAttribute('aria-hidden', 'false');
  }
  function closeCart() {
    cartDrawer.classList.remove('is-open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    closeOverlay();
  }

  $('#cartBtn').addEventListener('click', openCart);
  $('#cartClose').addEventListener('click', closeCart);
  renderCart();

  /* ---------- Диалог (заказ / бронь) ---------- */
  const dialog = $('#dialog');
  const dialogForm = $('#dialogForm');
  const dialogMsg = $('#dialogMsg');
  const dialogSub = $('#dialogSub');

  function openDialog(type) {
    const isBooking = type === 'booking';
    dialogSub.textContent = isBooking ? 'Бронирование столика' : 'Оформление заказа на вынос';
    $('#dialogTitle').textContent = isBooking ? 'Бронирование' : 'Оформление заказа';
    $('#dialogSubmit').textContent = isBooking ? 'Забронировать' : 'Подтвердить заказ';
    $('#bookingFields').hidden = !isBooking;
    $('#bookingPeople').hidden = !isBooking;
    dialogMsg.textContent = '';
    if (!isBooking) {
      dialogForm.elements['date'].required = false;
      dialogForm.elements['time'].required = false;
    } else {
      dialogForm.elements['date'].required = true;
      dialogForm.elements['time'].required = true;
    }
    openOverlay();
    dialog.hidden = false;
    setTimeout(() => dialogForm.elements['name'].focus(), 350);
  }
  function closeDialog() {
    dialog.hidden = true;
    closeOverlay();
  }
  function closeAll() {
    closeCart();
    closeDialog();
  }

  $$('[data-book]').forEach((btn) => {
    btn.addEventListener('click', () => openDialog('booking'));
  });
  $('#headerOrder').addEventListener('click', () => {
    if (cart.length) openCart();
    else openDialog('order');
  });
  $('#cartCheckout').addEventListener('click', () => {
    if (!cart.length) {
      cartBody.innerHTML = '<p class="cart-empty">Сначала добавьте что-нибудь из меню 🡒</p>';
      return;
    }
    closeCart();
    openDialog('order');
  });
  $('#dialogClose').addEventListener('click', closeDialog);
  overlay.addEventListener('click', closeAll);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAll();
  });

  /* ---------- Отправка формы заказа/брони ---------- */
  dialogForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = dialogForm.elements;

    const name = f['name'].value.trim();
    const phone = f['phone'].value.trim();
    if (!name || !phone) {
      dialogMsg.textContent = 'Заполните имя и телефон, пожалуйста.';
      dialogMsg.style.color = '#e07a6a';
      return;
    }

    const itemsText = cart.length
      ? cart.map((item) => item.name + ' ×' + item.qty).join(', ')
      : '';

    const payload = {
      type: dialogSub.textContent,
      name: name,
      phone: phone,
      date: f['date'].value || null,
      time: f['time'].value || null,
      people: f['people'] ? f['people'].value : null,
      comment: f['comment'].value.trim(),
      items: itemsText
    };

    // Здесь подключай свою отправку (Telegram-бот, CRM, fetch на сервер и т.д.)
    console.log('Заявка:', payload);
    const LEAD_URL = 'https://pongo122.pythonanywhere.com/api/lead';
    fetch(LEAD_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).catch(function (err) {
      console.log('Ошибка отправки заявки:', err);
    });

    dialogMsg.textContent = 'Спасибо! Заявка принята — мы свяжемся с вами.';
    dialogMsg.style.color = '#7ddb8a';
    cart = [];
    renderCart();
    dialogForm.reset();
    setTimeout(closeAll, 1800);
  });

  /* ---------- Конструктор вкуса: пресеты → выбор → результат ---------- */
  const constructorForm = $('#constructorForm');
  const constructorMsg = $('#constructorMsg');
  const constructorField = $('#constructorField');
  const chips = $$('.chip');

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const isActive = chip.classList.contains('is-active');
      chips.forEach((c) => c.classList.remove('is-active'));
      if (!isActive) {
        chip.classList.add('is-active');
        constructorField.value = chip.dataset.preset || '';
      } else {
        constructorField.value = '';
      }
      constructorField.focus();
    });
  });

  const picks = [
    { test: /(крепк|горьк|шоколад|орех|плотн)/, name: 'Бразилия Серрадо', desc: 'тёмная обжарка, орех и какао — плотный, ровный вкус', price: 750 },
    { test: /(ягод|цветочн|жасмин|цитрус|легк|светл)/, name: 'Эфиопия Иргачефф', desc: 'бергамот, черника, жасмин — цветочная чистота', price: 950 },
    { test: /(спец|пряност|карамел|баланс)/, name: 'Гватемала Антигуа', desc: 'шоколад, апельсин и специи — мягкий баланс', price: 980 }
  ];

  constructorForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = constructorField.value.toLowerCase();

    let pick = picks.find((p) => p.test.test(text));
    if (!pick) pick = { name: 'Колумбия Уила', desc: 'карамель и молочный шоколад — беспроигрышный вариант', price: 890 };

    constructorMsg.innerHTML =
      '<span class="cm-tag">Ваш профиль вкуса</span>' +
      '<b class="cm-name"></b>' +
      '<span class="cm-desc"></span>' +
      '<span class="cm-price"></span>';
    constructorMsg.querySelector('.cm-name').textContent = pick.name;
    constructorMsg.querySelector('.cm-desc').textContent = pick.desc;
    constructorMsg.querySelector('.cm-price').textContent = pick.price.toLocaleString('ru-RU') + ' ₽ · 250 г';
    constructorMsg.classList.add('is-shown');
    constructorForm.reset();
  });
})();
