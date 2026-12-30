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
  for (const a of [...links, ...wall.querySelectorAll('.tag')]) a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    try { history.pushState(null, '', a.dataset.cat === 'all' ? location.pathname : '#' + a.dataset.cat); } catch { location.hash = a.dataset.cat; }
    show();
    menu(false);
    scrollTo(0, 0);
  });
  addEventListener('popstate', show);
  addEventListener('hashchange', show);
  show();
}

// project: full-size viewer
const shots = [...document.querySelectorAll('.shot')];
if (shots.length && window.HTMLDialogElement) {
  const box = document.createElement('dialog');
  box.setAttribute('aria-label', 'Photo viewer');
  box.innerHTML = '<img alt=""><div class="ctl"><button type="button">Prev</button><span aria-live="polite"></span><button type="button">Next</button><button type="button">Close</button></div>';
  document.body.append(box);
  const img = box.querySelector('img'), count = box.querySelector('span');
  const [prev, next, close] = box.querySelectorAll('button');
  let at = 0;
  const go = (n) => {
    at = (n + shots.length) % shots.length;
    img.src = shots[at].href;
    img.alt = shots[at].querySelector('img').alt;
    count.textContent = at + 1 + ' / ' + shots.length;
    for (const d of [1, -1]) new Image().src = shots[(at + d + shots.length) % shots.length].href;
  };
  shots.forEach((s, n) => s.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    go(n);
    box.showModal();
    document.documentElement.classList.add('lock');
  }));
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

// signed in as admin on this device: the menu link opens the writing page
try { if (localStorage.getItem('annie-admin')) document.querySelector('.log').textContent = 'Write'; } catch {}
