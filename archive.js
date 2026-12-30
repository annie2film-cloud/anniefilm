import { API, read, el, photo, blank, posts, showAdmin } from './data.js';
import { clean, html } from './rich.js';
const day = (d) => el('time', { dateTime: d, textContent: d.replaceAll('-', '.') });
const say = (where, text) => where.replaceChildren(el('p', { className: 'none', textContent: text }));
showAdmin();
const list = document.getElementById('posts'), post = document.getElementById('post');

if (list) (async () => {
  try {
    const all = await posts();
    if (!all.length) return say(list, 'No posts yet.');
    list.replaceChildren(el('ul', {}, ...all.map((p) => {
      const a = el('a', { href: 'post.html?id=' + encodeURIComponent(p.id) }, day(p.date), el('span', { textContent: p.title }));
      if (p.thumb) { const img = el('img', { alt: '' }); img.onload = () => whole(p.id, img); img.src = p.thumb; a.append(img); }
      return el('li', {}, a);
    })));
  } catch { say(list, 'Could not load the posts. Please try again.'); }
})();

// list photos saved before were cut to 672 x 456: show the uncut photo of the post instead
async function whole(id, img) {
  img.onload = null;
  if (img.naturalWidth !== 672 || img.naturalHeight !== 456) return;
  try {
    const p = read(await (await fetch(`${API}/posts/${id}`)).json());
    const pid = /data-id="([\w-]+)"[^>]*data-cover/.exec(p.html || '')?.[1] || p.photos?.[0]?.split(' ')[0];
    if (pid) img.src = await photo(pid);
  } catch {}
}

if (post) (async () => {
  const id = new URLSearchParams(location.search).get('id') || '';
  more(id);
  try {
    if (!/^[\w-]+$/.test(id)) throw 404;
    const r = await fetch(`${API}/posts/${id}`);
    if (!r.ok) throw r.status;
    const p = read(await r.json());
    document.title = p.title + ' | anniefilm';
    document.getElementById('title').textContent = p.title;
    document.getElementById('edit').href = 'write.html?id=' + id;
    let n = 0;
    const text = el('div', { className: 'text' }, clean(html(p), (g) => {
      const { id: pid, w, h, small } = g.dataset; if (!/^[\w-]+$/.test(pid || '')) return null;
      const img = el('img', { src: blank(+w, +h), alt: `${p.title}, photo ${++n}`, width: +w, height: +h }), f = el('figure', { className: small ? 'small' : '' }, img);
      photo(pid).then((u) => { img.src = u; }, () => f.remove());
      return f;
    }));
    // plain addresses become links
    const all = document.createTreeWalker(text, 4), nodes = []; while (all.nextNode()) if (!all.currentNode.parentElement.closest('a')) nodes.push(all.currentNode);
    for (const t of nodes) if (/https?:\/\//.test(t.data)) t.replaceWith(...t.data.split(/(https?:\/\/[^\s<>"]+)/).map((bit) => /^https?:\/\//.test(bit) ? el('a', { href: bit, textContent: bit }) : bit));
    post.replaceChildren(day(p.date), text);
  } catch (e) { document.getElementById('title').textContent = 'Archive'; document.getElementById('edit').remove(); say(post, e === 404 ? 'This post does not exist.' : 'Could not load the post. Please try again.'); }
})();

// three other recent posts under the one being read
async function more(id) {
  try {
    const others = (await posts(4)).filter((p) => p.id !== id).slice(0, 3);
    if (!others.length) return;
    const box = document.getElementById('more');
    box.append(el('h2', { textContent: 'More posts' }), el('ul', {}, ...others.map((p) => el('li', {}, el('a', { href: 'post.html?id=' + encodeURIComponent(p.id) },
      p.thumb ? el('img', { src: p.thumb, alt: '' }) : el('span', { className: 'nopic' }), el('span', { className: 'name', textContent: p.title }), day(p.date))))));
    box.hidden = false;
  } catch {}
}
