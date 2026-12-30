import { API, read, el, photo, blank, posts, showAdmin } from './data.js';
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
      if (p.thumb) a.append(el('img', { src: p.thumb, alt: '' }));
      return el('li', {}, a);
    })));
  } catch { say(list, 'Could not load the posts. Please try again.'); }
})();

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
    const text = el('div', { className: 'text' });
    for (const part of p.body.split(/\n{2,}/)) {
      const para = el('p');
      part.split('\n').forEach((line, i) => {
        if (i) para.append(el('br'));
        for (const bit of line.split(/(https?:\/\/[^\s<>"]+)/)) para.append(/^https?:\/\//.test(bit) ? el('a', { href: bit, textContent: bit }) : bit);
      });
      text.append(para);
    }
    const pics = (p.photos || []).map((s, n) => {
      const [pid, w, h] = s.split(' ');
      const img = el('img', { src: blank(w, h), alt: `${p.title}, photo ${n + 1}`, width: +w, height: +h });
      photo(pid).then((u) => { img.src = u; }, () => img.remove());
      return img;
    });
    post.replaceChildren(day(p.date), ...pics.slice(0, 1), text, ...pics.slice(1));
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
