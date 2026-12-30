// shows what the admin changed on top of the ready-made project pages
import { API, read, el, photo, blank, showAdmin } from './data.js';
const WORK = [{"id":"dears-life","name":"Dears life","cat":"Brand"},{"id":"southern-highlands-day","name":"Southern Highlands, Day","cat":"Brand"},{"id":"southern-highlands-night","name":"Southern Highlands, Night","cat":"Brand"},{"id":"hongje1968","name":"hongje1968","cat":"Space"},{"id":"goyo","name":"Goyo","cat":"Space"},{"id":"bottles","name":"Bottles","cat":"Space"},{"id":"bronte","name":"Bronte Cafe","cat":"Space"},{"id":"crescendo-seoul","name":"Crescendo Seoul","cat":"Space"},{"id":"novotel-suites","name":"Novotel Suites","cat":"Space"},{"id":"a-day-in-seoul","name":"A Day in Seoul","cat":"Space"},{"id":"sudio","name":"sudio","cat":"Brand"},{"id":"seojin","name":"Seojin","cat":"Portrait"},{"id":"jeongwon","name":"Jeongwon","cat":"Portrait"},{"id":"cheongdo","name":"People of Cheongdo","cat":"Portrait"},{"id":"hyejin","name":"Hyejin","cat":"Portrait"},{"id":"isu","name":"Isu","cat":"Portrait"},{"id":"ultra-max-400","name":"Ultra max 400","cat":"Film"},{"id":"color-plus-200","name":"Color plus 200","cat":"Film"},{"id":"fuji-c200","name":"Fuji C200","cat":"Film"},{"id":"proimage-100","name":"Proimage 100","cat":"Film"},{"id":"sapporo","name":"Sapporo","cat":"Travel"}];
const wall = document.getElementById('wall'), index = document.querySelector('.index'), roll = document.querySelector('.roll');
const root = document.querySelector('.logo a').getAttribute('href').replace('index.html', '');
const here = roll && (roll.dataset.slug || new URLSearchParams(location.search).get('id') || '');
showAdmin();
const low = (s) => s.toLowerCase();
const parts = (s) => { const [key, w, h, on] = s.split(' '); return { key, w: +w, h: +h, on: on > 0, cover: on === '2' }; };
const link = (d) => root + (d.added ? 'project.html?id=' + d.id : `work/${d.id}.html`);
const file = (slug, key) => `${root}photos/${slug}/${key}`;

const soon = new IntersectionObserver((list) => { for (const x of list) if (x.isIntersecting) { soon.unobserve(x.target); x.target.fill(); } }, { rootMargin: '900px' });
function picture(d, x, alt, big) {
  const img = el('img', { width: x.w, height: x.h, alt, decoding: 'async' });
  if (x.key[0] === '@') {
    img.src = blank(x.w, x.h);
    img.fill = () => photo(x.key.slice(1) + (big ? '' : '-s')).then((u) => { img.src = u; }, () => {});
    soon.observe(img);
  } else {
    const b = file(d.id, x.key);
    img.loading = 'lazy';
    img.sizes = big ? '(max-width: 1000px) 92vw, (max-width: 1823px) 68vw, 1240px' : '(max-width: 640px) 92vw, (max-width: 1000px) 46vw, 21vw';
    img.srcset = `${b}-640.webp 640w, ${b}-1000.webp ${Math.min(1000, x.w)}w` + (big ? (x.h > x.w ? `, ${b}-1600.webp 1600w` : `, ${b}.jpg ${x.w}w`) : '');
    img.src = b + '-1000.webp';
  }
  return img;
}

const cells = wall && [...wall.children].map((node) => ({ node, slug: node.querySelector('.to').getAttribute('href').match(/work\/(.+)\.html/)[1], key: node.querySelector('img').getAttribute('src').match(/([^/]+)-1000\.webp/)[1] }));
function drawWall(docs) {
  const cell = (d, x) => {
    const c = el('div', { className: 'cell' }, el('a', { className: 'to', href: link(d) }, picture(d, x, d.name), el('span', { className: 'name', textContent: d.name })), el('a', { className: 'tag', href: root + 'projects.html#' + low(d.cat), textContent: d.cat }));
    c.dataset.cat = c.lastChild.dataset.cat = low(d.cat); return c;
  };
  const chosen = (d) => { const all = d.photos.map(parts), on = all.filter((x) => x.on); return on.length ? on.sort((a, b) => b.cover - a.cover) : all.slice(0, 1); };
  const out = [];
  for (const d of docs.filter((d) => d.added && !d.hidden)) out.push(...chosen(d).map((x) => cell(d, x)));
  const done = new Set();
  cells.forEach(({ node, slug, key }, n) => {
    const d = docs.find((d) => d.id === slug);
    if (!d) return out.push(node);
    if (d.hidden) return;
    const want = chosen(d), first = !cells.slice(0, n).some((c) => c.slug === slug);
    // the cover takes the first place of its project
    if (first && want[0].cover && want[0].key !== key) { out.push(cell(d, want[0])); done.add(slug + want[0].key); }
    const x = want.find((x) => x.key === key);
    if (x && !done.has(slug + key)) {
      const c = node.cloneNode(true), t = c.querySelector('.tag');
      c.querySelector('.name').textContent = d.name; t.textContent = d.cat; t.href = root + 'projects.html#' + low(d.cat); c.dataset.cat = t.dataset.cat = low(d.cat);
      out.push(c); done.add(slug + key);
    }
    // chosen photos that had no place yet go after the last one of the same project
    if (!cells.slice(n + 1).some((c) => c.slug === slug)) for (const y of want) if (!done.has(slug + y.key)) out.push(cell(d, y));
  });
  for (const d of docs) if (!d.added && !d.hidden && !cells.some((c) => c.slug === d.id)) out.push(...chosen(d).map((x) => cell(d, x)));
  wall.replaceChildren(...out);
  document.dispatchEvent(new Event('annie:wall'));
}

function current(docs) {
  const by = new Map(docs.map((d) => [d.id, d]));
  return [...docs.filter((d) => d.added), ...WORK.map((w) => by.get(w.id) || w)].filter((d) => !d.hidden);
}
function drawIndex(docs) {
  const all = current(docs);
  for (const s of index.querySelectorAll('section')) {
    const cat = s.querySelector('h2').textContent;
    s.querySelector('ul').replaceChildren(...all.filter((d) => d.cat === cat).map((d) => el('li', {}, el('a', { href: link(d), textContent: d.name }))));
  }
}

function drawProject(docs, sure) {
  const d = docs.find((d) => d.id === here), all = current(docs), next = document.querySelector('.turn [rel=next]');
  const order = [...docs.filter((d) => d.added), ...WORK], at = order.findIndex((x) => x.id === here);
  const to = [...order.slice(at + 1), ...order].map((x) => all.find((y) => y.id === x.id)).find((x) => x && x.id !== here);
  if (to) { next.href = link(to); next.setAttribute('aria-label', 'Next, ' + to.name); next.hidden = false; }
  if (!d && roll.dataset.slug) return;
  if (!d || d.hidden) { if (sure) { document.getElementById('name').textContent = 'Projects'; document.getElementById('cat').hidden = true; roll.replaceChildren(el('p', { className: 'none', textContent: 'This project is not available.' })); } return; }
  document.title = d.name + ' | anniefilm';
  document.getElementById('name').textContent = d.name;
  const c = document.getElementById('cat'); c.textContent = d.cat; c.href = root + 'projects.html#' + low(d.cat); c.hidden = false;
  roll.replaceChildren(...d.photos.map(parts).map((x, n) => {
    const a = el('a', { className: 'shot', href: x.key[0] === '@' ? '#' : file(d.id, x.key) + '.jpg' }, picture(d, x, `${d.name}, photo ${n + 1}`, true));
    a.setAttribute('aria-label', 'Enlarge photo ' + (n + 1));
    if (x.key[0] === '@') a.load = () => photo(x.key.slice(1));
    return el('div', { className: 'row' }, a);
  }));
}

let shown = '[]';
const draw = (docs, sure) => {
  const now = JSON.stringify(docs);
  if (now !== shown) { shown = now; if (wall) drawWall(docs); if (index) drawIndex(docs); if (roll) drawProject(docs, sure); }
  else if (sure && roll) { const d = docs.find((d) => d.id === here); if (!roll.dataset.slug && !d || d?.hidden) drawProject(docs, true); }
};
const edit = document.getElementById('edit'); if (edit && roll) edit.href = root + 'edit.html?id=' + here;
const KEY = 'annie-work';
try { draw(JSON.parse(localStorage.getItem(KEY) || '[]'), false); } catch {}
(async () => {
  try {
    const docs = []; let token = '';
    do {
      const r = await fetch(`${API}/projects?pageSize=300${token && '&pageToken=' + token}`, { cache: 'no-store' });
      if (!r.ok) throw r.status;
      const j = await r.json(); docs.push(...(j.documents || []).map(read)); token = j.nextPageToken || '';
    } while (token);
    docs.sort((a, b) => b.created - a.created);
    try { localStorage.setItem(KEY, JSON.stringify(docs)); } catch {}
    draw(docs, true);
  } catch { if (roll && !roll.dataset.slug && shown === '[]') roll.replaceChildren(el('p', { className: 'none', textContent: 'Could not load the project. Please try again.' })); }
})();
