import { login, logout, onUser, isAdmin, allPosts, onePhoto, save, remove } from './firebase.js';
const $ = (id) => document.getElementById(id);
const gate = $('gate'), note = $('note'), desk = $('desk'), form = $('write'), help = $('help'), thumbs = $('thumbs'), mine = $('mine');
const f = form.elements, pad = (n) => String(n).padStart(2, '0'), DRAFT = 'annie-draft';
const flag = (on) => { try { on ? localStorage.setItem('annie-admin', '1') : localStorage.removeItem('annie-admin'); } catch {} };
const draft = (d) => { try { d === undefined ? localStorage.removeItem(DRAFT) : localStorage.setItem(DRAFT, JSON.stringify(d)); } catch {} };
let editing = null, pics = [], posts = [], busy = false;

const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

$('in').onclick = async () => {
  note.textContent = '';
  try { await login(); } catch (e) {
    note.textContent = e.code === 'auth/popup-blocked' ? '로그인 창이 막혔습니다. 팝업을 허용한 뒤 다시 눌러주세요.'
      : /popup-closed|cancelled/.test(e.code) ? '로그인이 취소되었습니다.' : '로그인하지 못했습니다. 잠시 뒤 다시 해주세요.';
  }
};
for (const b of document.querySelectorAll('.out')) b.onclick = () => logout();

onUser(async (user) => {
  desk.hidden = true; gate.hidden = false; $('in').hidden = !!user; $('gate-out').hidden = !user;
  if (!user) { flag(false); return; }
  note.textContent = '확인하고 있습니다.';
  try {
    if (!await isAdmin()) { flag(false); note.textContent = '관리자 계정이 아니라서 글을 쓸 수 없습니다.'; return; }
  } catch { note.textContent = '연결하지 못했습니다. 새로고침해 주세요.'; return; }
  flag(true); note.textContent = ''; gate.hidden = true; desk.hidden = false;
  await refresh();
  const want = posts.find((p) => p.id === new URLSearchParams(location.search).get('id'));
  want ? open(want) : blank();
});

async function refresh() {
  try { posts = await allPosts(); } catch { mine.textContent = '글 목록을 불러오지 못했습니다.'; return; }
  posts.sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
  mine.replaceChildren(...posts.map((p) => {
    const li = document.createElement('li'), t = document.createElement('span'), e = document.createElement('button'), d = document.createElement('button');
    t.textContent = `${p.date.replaceAll('-', '.')}  ${p.title}`;
    e.type = d.type = 'button'; e.textContent = '수정'; d.textContent = '삭제';
    e.setAttribute('aria-label', p.title + ' 수정'); d.setAttribute('aria-label', p.title + ' 삭제');
    e.onclick = () => open(p);
    d.onclick = async () => {
      if (busy || !confirm(`"${p.title}" 글을 삭제할까요? 되돌릴 수 없습니다.`)) return;
      busy = true;
      try {
        await remove('posts', p.id);
        for (const s of p.photos || []) await remove('photos', s.split(' ')[0]);
        if (editing?.id === p.id) blank();
        help.textContent = '삭제했습니다.';
      } catch { help.textContent = '삭제하지 못했습니다. 다시 해주세요.'; }
      busy = false; refresh();
    };
    li.append(t, e, d); return li;
  }));
  $('mine-title').hidden = !posts.length;
}

function blank() {
  editing = null; pics = []; form.reset(); f.date.value = today(); f.photo.value = '';
  try { const d = JSON.parse(localStorage.getItem(DRAFT)); if (d) { f.title.value = d.title; f.body.value = d.body; } } catch {}
  $('send').textContent = '글 올리기'; $('new').hidden = true; show();
}
async function open(p) {
  editing = p; f.title.value = p.title; f.date.value = p.date; f.body.value = p.body; f.photo.value = '';
  pics = (p.photos || []).map((s) => { const [id, w, h] = s.split(' '); return { id, w: +w, h: +h }; });
  $('send').textContent = '수정한 글 저장'; $('new').hidden = false; help.textContent = ''; show(); scrollTo(0, 0);
  await Promise.all(pics.map(async (x) => { try { x.data = await onePhoto(x.id); } catch {} }));
  if (editing === p) show();
}
$('new').onclick = blank;
form.addEventListener('input', () => { if (!editing) draft({ title: f.title.value, body: f.body.value }); });

function show() {
  thumbs.replaceChildren(...pics.map((x, i) => {
    const li = document.createElement('li'), img = document.createElement('img'), b = document.createElement('button');
    if (x.data) img.src = x.data; img.alt = `사진 ${i + 1}`;
    b.type = 'button'; b.textContent = '빼기'; b.setAttribute('aria-label', `사진 ${i + 1} 빼기`);
    b.onclick = () => { if (busy) return; pics.splice(i, 1); show(); };
    li.append(img, b); return li;
  }));
}

// one stored photo may be at most 1 MB
const draw = (b, side, q, crop) => {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  if (crop) { c.width = 336; c.height = 228; const k = Math.max(c.width / b.width, c.height / b.height); g.drawImage(b, (c.width - b.width * k) / 2, (c.height - b.height * k) / 2, b.width * k, b.height * k); }
  else { const k = Math.min(1, side / Math.max(b.width, b.height)); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); g.drawImage(b, 0, 0, c.width, c.height); }
  return { data: c.toDataURL('image/jpeg', q), w: c.width, h: c.height };
};
const shrink = (b) => { for (const [side, q] of [[2000, .86], [2000, .78], [1800, .74], [1600, .7], [1400, .64], [1100, .6]]) { const r = draw(b, side, q); if (r.data.length < 950000) return r; } throw 'big'; };
f.photo.addEventListener('change', async () => {
  const files = [...f.photo.files]; f.photo.value = ''; let bad = 0;
  if (!files.length) return;
  help.textContent = '사진을 준비하고 있습니다.';
  for (const file of files) {
    if (pics.length >= 20) { help.textContent = '사진은 글 하나에 20장까지 넣을 수 있습니다.'; show(); return; }
    try { pics.push(shrink(await createImageBitmap(file, { imageOrientation: 'from-image' }))); } catch { bad++; }
  }
  show(); help.textContent = bad ? `${bad}장은 열 수 없는 형식입니다. JPG나 PNG로 골라주세요.` : '';
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy) return;
  const title = f.title.value.trim(), body = f.body.value.replace(/\r/g, '').trim();
  if (!title || (!body && !pics.length)) { help.textContent = '제목과 내용(또는 사진)을 넣어주세요.'; return; }
  busy = true; $('send').disabled = true;
  const old = editing, id = old?.id || `${f.date.value.replaceAll('-', '')}-${Date.now().toString(36)}`, date = f.date.value;
  const use = pics.slice(), added = [];
  try {
    for (const [i, x] of use.entries()) if (!x.id) {
      help.textContent = `사진을 올리고 있습니다. ${i + 1} / ${use.length}`;
      const pid = `${id}-${Date.now().toString(36)}${i}`;
      await save('photos', pid, { data: x.data }); added.push(pid); x.id = pid;
    }
    let thumb = '';
    if (use[0]) thumb = use[0].data ? draw(await createImageBitmap(await (await fetch(use[0].data)).blob()), 0, .72, true).data : old?.thumb || '';
    await save('posts', id, { title, date, body, photos: use.map((x) => `${x.id} ${x.w} ${x.h}`), thumb, created: old?.created || Date.now() });
    for (const s of old?.photos || []) { const pid = s.split(' ')[0]; if (!use.some((x) => x.id === pid)) await remove('photos', pid).catch(() => {}); }
    if (!old) draft();
    blank();
    const a = document.createElement('a'); a.href = 'post.html?id=' + id; a.textContent = '글 보기';
    help.replaceChildren(old ? '저장했습니다. ' : '올렸습니다. ', a);
    refresh();
  } catch (err) {
    for (const pid of added) { remove('photos', pid).catch(() => {}); for (const x of use) if (x.id === pid) delete x.id; }
    help.textContent = err?.code === 'permission-denied' ? '관리자 계정으로 다시 로그인해 주세요.' : '올리지 못했습니다. 쓰신 내용은 그대로 있으니 다시 눌러주세요.';
  }
  busy = false; $('send').disabled = false;
});
