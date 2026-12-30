// public pages: read posts straight from the database, nothing else to download
const API = 'https://firestore.googleapis.com/v1/projects/anniefilm-cloud/databases/(default)/documents';
const val = (v) => v === undefined ? undefined : 'stringValue' in v ? v.stringValue : 'integerValue' in v ? +v.integerValue : 'arrayValue' in v ? (v.arrayValue.values || []).map(val) : undefined;
const read = (d) => Object.fromEntries([['id', d.name.split('/').pop()], ...Object.entries(d.fields || {}).map(([k, v]) => [k, val(v)])]);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const day = (d) => el('time', { dateTime: d, textContent: d.replaceAll('-', '.') });
try { if (localStorage.getItem('annie-admin')) for (const a of document.querySelectorAll('.admin')) a.hidden = false; } catch {}

const list = document.getElementById('posts'), post = document.getElementById('post');
const say = (where, text) => where.replaceChildren(el('p', { className: 'none', textContent: text }));

if (list) (async () => {
  try {
    const r = await fetch(API + ':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: {
      select: { fields: ['title', 'date', 'thumb', 'created'].map((f) => ({ fieldPath: f })) },
      from: [{ collectionId: 'posts' }], orderBy: [{ field: { fieldPath: 'date' }, direction: 'DESCENDING' }] } }) });
    if (!r.ok) throw r.status;
    const posts = (await r.json()).filter((x) => x.document).map((x) => read(x.document));
    posts.sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
    if (!posts.length) return say(list, 'No posts yet.');
    list.replaceChildren(el('ul', {}, ...posts.map((p) => {
      const a = el('a', { href: 'post.html?id=' + encodeURIComponent(p.id) }, day(p.date), el('span', { textContent: p.title }));
      if (p.thumb) a.append(el('img', { src: p.thumb, alt: '' }));
      return el('li', {}, a);
    })));
  } catch { say(list, 'Could not load the posts. Please try again.'); }
})();

if (post) (async () => {
  const id = new URLSearchParams(location.search).get('id') || '';
  try {
    if (!/^[\w-]+$/.test(id)) throw 404;
    const r = await fetch(`${API}/posts/${id}`);
    if (!r.ok) throw r.status;
    const p = read(await r.json());
    document.title = p.title + ' | anniefilm';
    document.getElementById('title').textContent = p.title;
    const edit = document.getElementById('edit'); edit.href = 'write.html?id=' + id;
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
      const img = el('img', { alt: `${p.title}, photo ${n + 1}`, width: +w, height: +h });
      fetch(`${API}/photos/${pid}`).then((x) => x.json()).then((d) => { img.src = val(d.fields.data); }).catch(() => img.remove());
      return img;
    });
    post.replaceChildren(day(p.date), ...pics.slice(0, 1), text, ...pics.slice(1));
  } catch (e) { document.getElementById('title').textContent = 'Archive'; say(post, e === 404 ? 'This post does not exist.' : 'Could not load the post. Please try again.'); }
})();
