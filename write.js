import { gate, draw, shrink, open as bitmap } from './admin.js';
import { allPosts, onePhoto, save, remove } from './firebase.js';
import { clean, fig, html } from './rich.js';
const $ = (id) => document.getElementById(id);
const form = $('write'), help = $('help'), mine = $('mine'), pad = $('pad'), bar = $('tools'), pick = $('pick'), f = form.elements;
const two = (n) => String(n).padStart(2, '0'), DRAFT = 'annie-draft';
const draft = (d) => { try { d === undefined ? localStorage.removeItem(DRAFT) : localStorage.setItem(DRAFT, JSON.stringify(d)); } catch {} };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
let editing = null, posts = [], busy = false, dirty = false, pics = new Map(), count = 0, spot = null;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };

gate(async () => {
  await refresh();
  const want = posts.find((p) => p.id === new URLSearchParams(location.search).get('id'));
  want ? open(want) : blank();
});

async function refresh() {
  try { posts = await allPosts(); } catch { mine.textContent = '글 목록을 불러오지 못했습니다.'; return; }
  posts.sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
  mine.replaceChildren(...posts.map((p) => {
    const b = (text, onclick) => { const x = el('button', { type: 'button', textContent: text, onclick }); x.setAttribute('aria-label', `${p.title} ${text}`); return x; };
    return el('li', {}, el('span', { textContent: `${p.date.replaceAll('-', '.')}  ${p.title}` }),
      b('수정', () => { if (!busy && leave()) open(p); }),
      b('삭제', async () => {
        if (busy || !confirm(`"${p.title}" 글을 삭제할까요? 되돌릴 수 없습니다.`)) return;
        busy = true;
        try {
          await remove('posts', p.id);
          for (const s of p.photos || []) await remove('photos', s.split(' ')[0]);
          if (editing?.id === p.id) blank();
          help.textContent = '삭제했습니다.';
        } catch { help.textContent = '삭제하지 못했습니다. 다시 해주세요.'; }
        busy = false; refresh();
      }));
  }));
  $('mine-title').hidden = !posts.length;
}
const leave = () => !dirty || confirm('저장하지 않은 내용이 사라집니다. 계속할까요?');
addEventListener('beforeunload', (e) => { if (busy || (dirty && (editing || pad.querySelector('figure')))) e.preventDefault(); });

// ---- the page being written
function fill(source) {
  pics = new Map();
  pad.replaceChildren(clean(source, (n) => n.dataset.id ? frame({ id: n.dataset.id, w: +n.dataset.w, h: +n.dataset.h }, n.dataset.small, n.dataset.cover) : null));
  tidy();
}
function blank() {
  editing = null; form.reset(); f.date.value = today(); let old = null;
  try { old = JSON.parse(localStorage.getItem(DRAFT)); } catch {}
  f.title.value = old?.title || ''; fill(old?.html || '');
  $('send').textContent = '글 올리기'; $('new').hidden = true; dirty = false;
}
function open(p) {
  editing = p; f.title.value = p.title; f.date.value = p.date; fill(html(p));
  $('send').textContent = '수정한 글 저장'; $('new').hidden = false; help.textContent = ''; dirty = false; scrollTo(0, 0);
}
$('new').onclick = () => { if (!busy && leave()) blank(); };
const changed = () => { dirty = true; if (!editing) draft({ title: f.title.value, html: text(() => null) }); };
form.addEventListener('input', changed);
const text = (figure) => { const d = document.createElement('div'); d.append(clean(pad.innerHTML, figure)); return d.innerHTML; };

// always a line to type in, also below the last photo
function tidy() {
  for (const n of [...pad.childNodes]) if (n.nodeType === 3 && n.data.trim()) { const p = el('p'); n.replaceWith(p); p.append(n); }
  if (!pad.lastElementChild || /^(FIGURE|HR)$/.test(pad.lastElementChild.tagName)) pad.append(el('p', {}, el('br')));
  pad.classList.toggle('empty', !pad.textContent.trim() && !pad.querySelector('figure,hr,li,blockquote'));
}
pad.addEventListener('input', tidy);

function frame(x, small, cover) {
  const key = String(++count); pics.set(key, x);
  const img = el('img', { alt: '글 사진', width: x.w, height: x.h, draggable: false });
  if (x.data) img.src = x.data; else onePhoto(x.id).then((d) => { x.data = img.src = d; }, () => {});
  const fg = el('figure', { contentEditable: 'false' }, img); fg.dataset.key = key;
  if (small) fg.dataset.small = 1; if (cover) fg.dataset.cover = 1;
  const b = (label, fn, on) => { const e = el('button', { type: 'button', textContent: label, onclick: () => { if (busy) return; fn(e); tidy(); changed(); } }); if (on !== undefined) e.setAttribute('aria-pressed', on); return e; };
  fg.prepend(el('div', { className: 'on' },
    b('위로', () => { fg.previousElementSibling?.before(fg); fg.scrollIntoView({ block: 'nearest' }); }), b('아래로', () => { fg.nextElementSibling?.after(fg); fg.scrollIntoView({ block: 'nearest' }); }),
    b('작게', (e) => { const on = !fg.dataset.small; on ? fg.dataset.small = 1 : delete fg.dataset.small; e.setAttribute('aria-pressed', on); }, !!small),
    b('대표', (e) => { const on = !fg.dataset.cover; for (const o of pad.querySelectorAll('figure')) { delete o.dataset.cover; o.querySelector('.cov').setAttribute('aria-pressed', false); } if (on) fg.dataset.cover = 1; e.setAttribute('aria-pressed', on); }, !!cover),
    b('빼기', () => fg.remove())));
  fg.querySelectorAll('.on button')[3].className = 'cov';
  return fg;
}

// ---- toolbar
document.execCommand('defaultParagraphSeparator', false, 'p'); document.execCommand('styleWithCSS', false, false);
const inside = () => { const s = getSelection(); return s.rangeCount && pad.contains(s.anchorNode) ? s.getRangeAt(0) : null; };
document.addEventListener('selectionchange', () => {
  const r = inside(); if (!r) return;
  spot = r.cloneRange();
  for (const b of bar.querySelectorAll('[data-state]')) { let on = false; try { on = document.queryCommandState(b.dataset.do); } catch {} b.setAttribute('aria-pressed', on); }
  const size = document.queryCommandValue('fontSize') || '3';
  for (const b of bar.querySelectorAll('[data-do=fontSize]')) b.setAttribute('aria-pressed', b.dataset.val === size);
  $('quote').setAttribute('aria-pressed', !!at(r)?.closest('blockquote'));
});
const at = (r) => { const n = r.startContainer; return n.nodeType === 1 ? n : n.parentElement; };
const back = () => { if (document.activeElement === pad && inside()) return; pad.focus({ preventScroll: true }); if (spot && pad.contains(spot.startContainer)) { const s = getSelection(); s.removeAllRanges(); s.addRange(spot); } else { const r = document.createRange(); r.selectNodeContents(pad.lastElementChild); r.collapse(false); getSelection().removeAllRanges(); getSelection().addRange(r); } };
bar.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
bar.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || busy) return;
  if (b.id === 'photo') return pick.click();
  back();
  const now = getSelection().getRangeAt(0);
  if (b.id === 'link') {
    const old = at(now)?.closest('a');
    if (old) { const r = document.createRange(); r.selectNodeContents(old); getSelection().removeAllRanges(); getSelection().addRange(r); document.execCommand('unlink'); }
    else {
      let u = prompt('연결할 주소를 넣어주세요.', 'https://'); if (!u || u === 'https://') return;
      if (!/^(https?:|mailto:)/i.test(u)) u = 'https://' + u;
      back();
      if (getSelection().isCollapsed) { const a = el('a', { href: u, textContent: u }); document.execCommand('insertHTML', false, a.outerHTML); } else document.execCommand('createLink', false, u);
    }
  } else if (b.id === 'quote') document.execCommand('formatBlock', false, at(now)?.closest('blockquote') ? 'p' : 'blockquote');
  else if (b.id === 'line') { place(el('hr')); }
  else document.execCommand(b.dataset.do, false, b.dataset.val || null);
  tidy(); changed(); document.dispatchEvent(new Event('selectionchange'));
});

// put a photo or a line below the line with the cursor
function place(node) {
  let n = spot && pad.contains(spot.startContainer) ? spot.startContainer : null;
  while (n && n.parentNode !== pad) n = n === pad ? null : n.parentNode;
  n = n || pad.lastElementChild;
  if (n) n.after(node); else pad.append(node);
  if (n && n.tagName === 'P' && !n.textContent.trim() && !n.querySelector('figure')) n.remove();
  let next = node.nextElementSibling;
  if (!next || /^(FIGURE|HR)$/.test(next.tagName)) { next = el('p', {}, el('br')); node.after(next); }
  const r = document.createRange(); r.setStart(next, 0); r.collapse(true); spot = r;
  getSelection().removeAllRanges(); getSelection().addRange(r);
}
async function photos(files) {
  files = [...files].filter((x) => x.type.startsWith('image/') || /\.(heic|heif)$/i.test(x.name)); if (!files.length || busy) return;
  busy = true; let bad = 0, full = false;
  for (const [i, file] of files.entries()) {
    if (pad.querySelectorAll('figure').length >= 30) { full = true; break; }
    help.textContent = `사진을 준비하고 있습니다. ${i + 1} / ${files.length}`;
    try { const b = await bitmap(file), r = shrink(b); b.close(); place(frame(r)); } catch { bad++; }
  }
  busy = false; tidy(); changed();
  help.textContent = full ? '사진은 글 하나에 30장까지 넣을 수 있습니다.' : bad ? `${bad}장은 열 수 없는 형식입니다. JPG나 PNG로 골라주세요.` : '';
}
pick.addEventListener('change', () => { const list = [...pick.files]; pick.value = ''; photos(list); });
pad.addEventListener('paste', (e) => {
  e.preventDefault();
  if (e.clipboardData.files.length) return photos(e.clipboardData.files);
  const lines = e.clipboardData.getData('text/plain').replace(/\r/g, '').split(/\n+/);
  lines.forEach((t, i) => { if (i) document.execCommand('insertParagraph'); if (t) document.execCommand('insertText', false, t); });
});
pad.addEventListener('dragover', (e) => e.preventDefault());
pad.addEventListener('drop', (e) => {
  e.preventDefault();
  const r = document.caretRangeFromPoint?.(e.clientX, e.clientY); if (r && pad.contains(r.startContainer)) spot = r;
  photos(e.dataTransfer.files);
});
const head = document.querySelector('.top'), stick = () => bar.style.setProperty('--top', head.offsetHeight + 'px');
new ResizeObserver(() => { if (!head.classList.contains('open')) stick(); }).observe(head);

// ---- save
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy) return;
  const title = f.title.value.trim(), date = f.date.value, figs = [...pad.querySelectorAll('figure')];
  if (!title || (!pad.textContent.trim() && !figs.length)) { help.textContent = '제목과 내용(또는 사진)을 넣어주세요.'; return; }
  busy = true; $('send').disabled = true; pad.contentEditable = 'false';
  const old = editing, id = old?.id || `${date.replaceAll('-', '')}-${Date.now().toString(36)}`, added = [];
  try {
    const use = figs.map((g) => pics.get(g.dataset.key)), fresh = use.filter((x) => !x.id);
    for (const [i, x] of fresh.entries()) {
      help.textContent = `사진을 올리고 있습니다. ${i + 1} / ${fresh.length}`;
      const pid = `${id}-${Date.now().toString(36)}${i}`; added.push(pid);
      await save('photos', pid, { data: x.data }); x.id = pid;
    }
    help.textContent = '저장하고 있습니다.';
    const lead = pics.get((figs.find((g) => g.dataset.cover) || figs[0])?.dataset.key);
    let thumb = '';
    if (lead) { lead.data ||= await onePhoto(lead.id); thumb = draw(await createImageBitmap(await (await fetch(lead.data)).blob()), 0, .74, true).data; }
    const page = text((g) => {
      const x = pics.get(g.dataset.key); if (!x) return null;
      const t = document.createElement('template'); t.innerHTML = fig(x.id, x.w, x.h, (g.dataset.small ? ' data-small="1"' : '') + (g.dataset.cover ? ' data-cover="1"' : '')); return t.content;
    }).replace(/(<p[^>]*><br><\/p>)+$/, '');
    const photos = use.map((x) => `${x.id} ${x.w} ${x.h}`);
    await save('posts', id, { title, date, html: page, photos, thumb, created: old?.created || Date.now() });
    dirty = false;
    for (const s of old?.photos || []) { const pid = s.split(' ')[0]; if (!use.some((x) => x.id === pid)) await remove('photos', pid).catch(() => {}); }
    if (!old) draft();
    blank();
    help.replaceChildren(old ? '저장했습니다. ' : '올렸습니다. ', el('a', { href: 'post.html?id=' + id, textContent: '글 보기' }));
    refresh();
  } catch (err) {
    for (const pid of added) { remove('photos', pid).catch(() => {}); for (const x of pics.values()) if (x.id === pid) delete x.id; }
    help.textContent = err?.code === 'permission-denied' ? '관리자 계정으로 다시 로그인해 주세요.' : '올리지 못했습니다. 쓰신 내용은 그대로 있으니 다시 눌러주세요.';
  }
  busy = false; $('send').disabled = false; pad.contentEditable = 'true';
});
