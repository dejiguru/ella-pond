// Page interactions: nav, mobile menu, reveals, counters, accordion, waitlist.
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- year ---------- */
const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

/* ---------- nav ---------- */
const nav = document.getElementById('nav');
const onScroll = () => nav && nav.classList.toggle('scrolled', window.scrollY > 18);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ---------- mobile menu ---------- */
const menuBtn = document.getElementById('menuBtn');
const menuClose = document.getElementById('menuClose');
const mobileMenu = document.getElementById('mobileMenu');
let menuOpen = false;

function setMenu(open) {
  if (!mobileMenu || !menuBtn) return;
  menuOpen = open;
  document.body.classList.toggle('menu-open', open);
  mobileMenu.setAttribute('aria-hidden', String(!open));
  menuBtn.setAttribute('aria-expanded', String(open));
  if (open) setTimeout(() => menuClose?.focus(), 80);
  else if (document.activeElement === menuClose) menuBtn.focus();
}
menuBtn?.addEventListener('click', () => setMenu(true));
menuClose?.addEventListener('click', () => setMenu(false));
mobileMenu?.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) setMenu(false); });
addEventListener('resize', () => { if (menuOpen && innerWidth > 1140) setMenu(false); });

/* ---------- reveals ---------- */
const revealIO = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (e.isIntersecting) {
      e.target.classList.add('in');
      revealIO.unobserve(e.target);
    }
  }
}, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.reveal, .stagger').forEach((el) => revealIO.observe(el));

/* ---------- counters ---------- */
const countIO = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    const el = e.target;
    countIO.unobserve(el);
    const end = Number(el.dataset.count || 0);
    if (reduced || end === 0) { el.textContent = String(end); continue; }
    const start = performance.now();
    const dur = 900;
    const step = (t) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(end * eased));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}, { threshold: 0.6 });
document.querySelectorAll('[data-count]').forEach((el) => countIO.observe(el));

/* ---------- accordion ---------- */
const items = [...document.querySelectorAll('.acc-item')];
items.forEach((item) => {
  const btn = item.querySelector('.acc-trigger');
  btn?.addEventListener('click', () => {
    const willOpen = !item.classList.contains('open');
    items.forEach((other) => {
      other.classList.remove('open');
      other.querySelector('.acc-trigger')?.setAttribute('aria-expanded', 'false');
    });
    if (willOpen) {
      item.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
    }
  });
});

/* ---------- waitlist ---------- */
const form = document.getElementById('waitForm');
const note = document.getElementById('formNote');
const modelSelect = document.getElementById('wfModel');

document.querySelectorAll('[data-plan]').forEach((a) => {
  a.addEventListener('click', () => {
    if (modelSelect) modelSelect.value = a.dataset.plan;
    if (note) { note.className = 'form-note'; note.textContent = 'Selected: ' + a.dataset.plan; }
  });
});

function setNote(text, kind = '') {
  if (!note) return;
  note.className = 'form-note' + (kind ? ' ' + kind : '');
  note.textContent = text;
}

form?.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const name = form.name.value.trim();
  const phone = form.phone.value.trim();
  const model = form.model.value;
  const digits = phone.replace(/\D/g, '');
  if (name.length < 2) {
    setNote('Please add your name so we know who to call.', 'err');
    form.name.focus();
    return;
  }
  if (digits.length < 7) {
    setNote('Please add a phone or WhatsApp number we can reach.', 'err');
    form.phone.focus();
    return;
  }
  try {
    const saved = JSON.parse(localStorage.getItem('ella-waitlist') || '[]');
    saved.push({ name, phone, model, at: new Date().toISOString() });
    localStorage.setItem('ella-waitlist', JSON.stringify(saved));
  } catch (_) { /* private mode: still show success */ }

  const first = name.split(/\s+/)[0];
  setNote('Thank you, ' + first + '. Opening WhatsApp to confirm…', 'ok');
  const message = encodeURIComponent(
    'Hello ELLA Pond — I just joined the waitlist.\n' +
    'Name: ' + name + '\n' +
    'Phone/WhatsApp: ' + phone + '\n' +
    'Interested in: ' + model
  );
  const whatsapp = 'https://wa.me/2348135960962?text=' + message;
  setTimeout(() => {
    setNote('You are on the list, ' + first + '. We will be in touch about launch pricing.', 'ok');
    window.location.href = whatsapp;
  }, 700);
});

/* ---------- section nav state ---------- */
const navLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
const navTargets = navLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
if (navTargets.length) {
  const navIO = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
    }
  }, { rootMargin: '-40% 0px -52% 0px' });
  navTargets.forEach((el) => navIO.observe(el));
}
