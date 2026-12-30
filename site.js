// menu button
document.documentElement.classList.add('js');
const plus = document.querySelector('.plus'), top_ = document.querySelector('.top');
const menu = (open) => { top_.classList.toggle('open', open); plus.setAttribute('aria-expanded', open); document.documentElement.classList.toggle('lock', open); };
plus.addEventListener('click', () => menu(!top_.classList.contains('open')));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && top_.classList.contains('open')) { menu(false); plus.focus(); } });

// projects: filter by category, kept in the address so it can be linked
const wall = document.getElementById('wall');
if (wall) {
  const links = [...document.querySelectorAll('.cats a')];
  const show = () => {
    const want = location.hash.slice(1);
    const cat = links.some((a) => a.dataset.cat === want) ? want : 'all';
    for (const a of links) a.dataset.cat === cat ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
    for (const c of wall.querySelectorAll('.cell')) c.hidden = cat !== 'all' && c.dataset.cat !== cat;
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('.cats a, .tag');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    try { history.pushState(null, '', a.dataset.cat === 'all' ? location.pathname : '#' + a.dataset.cat); } catch { location.hash = a.dataset.cat; }
    show();
    menu(false);
    scrollTo(0, 0);
  });
  addEventListener('popstate', show);
  addEventListener('hashchange', show);
  document.addEventListener('annie:wall', show);
  show();
}

// project: full-size viewer
let shots = [];
const roll = document.querySelector('.roll');
if (roll && window.HTMLDialogElement) {
  const box = document.createElement('dialog');
  box.setAttribute('aria-label', 'Photo viewer');
  box.innerHTML = '<img alt=""><div class="ctl"><button type="button">Prev</button><span aria-live="polite"></span><button type="button">Next</button><button type="button">Close</button></div>';
  document.body.append(box);
  const img = box.querySelector('img'), count = box.querySelector('span');
  const [prev, next, close] = box.querySelectorAll('button');
  let at = 0;
  const go = (n) => {
    at = (n + shots.length) % shots.length;
    const s = shots[at];
    img.removeAttribute('src');
    if (s.load) s.load().then((u) => { if (shots[at] === s) img.src = u; }, () => {}); else img.src = s.href;
    img.alt = shots[at].querySelector('img').alt;
    count.textContent = at + 1 + ' / ' + shots.length;
    for (const d of [1, -1]) { const n = shots[(at + d + shots.length) % shots.length]; n.load ? n.load().catch(() => {}) : new Image().src = n.href; }
  };
  roll.addEventListener('click', (e) => {
    const s = e.target.closest('.shot');
    if (!s || ((e.metaKey || e.ctrlKey || e.shiftKey) && !s.load)) return;
    e.preventDefault();
    shots = [...roll.querySelectorAll('.shot')];
    go(shots.indexOf(s));
    box.showModal();
    document.documentElement.classList.add('lock');
  });
  prev.onclick = () => go(at - 1);
  next.onclick = () => go(at + 1);
  close.onclick = () => box.close();
  box.addEventListener('close', () => {
    document.documentElement.classList.remove('lock');
    img.removeAttribute('src');
    shots[at].focus({ preventScroll: true });
    shots[at].scrollIntoView({ block: 'nearest' });
  });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') go(at - 1);
    if (e.key === 'ArrowRight') go(at + 1);
  });
  let x0 = null;
  img.addEventListener('touchstart', (e) => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  img.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const d = e.changedTouches[0].clientX - x0;
    if (Math.abs(d) > 50) go(at + (d < 0 ? 1 : -1));
    x0 = null;
  });
}

// signed in as admin on this device: the menu ends with the two admin pages
try {
  if (localStorage.getItem('annie-admin')) {
    const log = document.querySelector('.log'), edit = log.cloneNode();
    log.textContent = 'Write'; edit.textContent = 'Edit projects'; edit.href = log.getAttribute('href').replace('write', 'edit');
    log.after(edit);
  }
} catch {}
