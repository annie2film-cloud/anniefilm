import { gate, shrink, small, open as bitmap } from './admin.js';
import { all, save, remove, onePhoto } from './firebase.js';
const $ = (id) => document.getElementById(id), form = $('project'), f = form.elements, help = $('help'), grid = $('grid'), note = $('list-note');
let base = [], docs = [], cur = null, pics = [], dirty = false, busy = false;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const parse = (s) => { const [key, w, h, on] = s.split(' '); return { key, w: +w, h: +h, on: on > 0, cover: on === '2' }; };
const line = (x) => `${x.key} ${x.w} ${x.h} ${x.cover ? 2 : x.on ? 1 : 0}`;
const ids = (list) => (list || []).map(parse).filter((x) => x.key[0] === '@').map((x) => x.key.slice(1));
const wipe = async (list) => { for (const id of list) for (const k of [id, id + '-s']) await remove('photos', k).catch(() => {}); };
const fail = (e) => e?.code === 'permission-denied' ? '관리자 계정으로 다시 로그인해 주세요.' : '저장하지 못했습니다. 바꾸신 내용은 그대로 있으니 다시 눌러주세요.';

gate(async () => {
  await refresh();
  const want = everything().find((p) => p.id === new URLSearchParams(location.search).get('id'));
  want ? edit(want) : list();
});
const everything = () => { const by = new Map(docs.map((d) => [d.id, d])); return [...docs.filter((d) => d.added), ...base.map((b) => by.get(b.id) || b)]; };
async function refresh() {
  try {
    if (!base.length) base = await (await fetch('work.json')).json();
    docs = (await all('projects')).sort((a, b) => b.created - a.created);
  } catch { note.textContent = '불러오지 못했습니다. 새로고침해 주세요.'; }
}

function list() {
  form.hidden = true; $('list').hidden = false; cur = null; dirty = false;
  $('projects').replaceChildren(...everything().map((p) => {
    const b = (text, fn) => { const x = el('button', { type: 'button', textContent: text, onclick: fn }); x.setAttribute('aria-label', `${p.name} ${text}`); return x; };
    const li = el('li', {}, el('span', { textContent: `${p.name}  ·  ${p.cat}${p.hidden ? '  (내림)' : ''}` }), b('수정', () => edit(p)),
      b(p.hidden ? '다시 보이기' : '내리기', () => toggle(p)));
    if (p.added) li.append(b('삭제', () => drop(p)));
    if (p.hidden) li.className = 'off';
    return li;
  }));
}
const record = (p, more) => ({ name: p.name, cat: p.cat, photos: p.photos, hidden: p.hidden || 0, added: p.added || 0, created: p.created || Date.now(), ...more });
async function act(work, done) {
  if (busy) return; busy = true; note.textContent = '저장하고 있습니다.';
  try { await work(); note.textContent = done; } catch (e) { note.textContent = fail(e); }
  busy = false; await refresh(); list();
}
const toggle = (p) => act(() => save('projects', p.id, record(p, { hidden: p.hidden ? 0 : 1 })), p.hidden ? '다시 보이게 했습니다.' : '사이트에서 내렸습니다.');
const drop = (p) => confirm(`"${p.name}" 프로젝트와 올린 사진을 삭제할까요? 되돌릴 수 없습니다.`) && act(async () => { await remove('projects', p.id); await wipe(ids(p.photos)); }, '삭제했습니다.');

function edit(p) {
  cur = p; dirty = false; f.name.value = p?.name || ''; f.cat.value = p?.cat || 'Space'; f.photo.value = '';
  pics = (p?.photos || []).map(parse); help.textContent = ''; note.textContent = '';
  $('undo').hidden = !(p && !p.added && docs.some((d) => d.id === p.id));
  $('list').hidden = true; form.hidden = false; show(); scrollTo(0, 0);
}
$('add').onclick = () => edit(null);
$('cancel').onclick = () => { if (!busy && (!dirty || confirm('저장하지 않은 내용이 사라집니다. 나갈까요?'))) list(); };
$('undo').onclick = async () => {
  if (busy || !confirm('이름, 분류, 사진을 처음 상태로 되돌릴까요? 새로 올린 사진은 삭제됩니다.')) return;
  const p = docs.find((d) => d.id === cur.id);
  form.hidden = true; $('list').hidden = false;
  act(async () => { await remove('projects', p.id); await wipe(ids(p.photos)); }, '처음 상태로 되돌렸습니다.');
};
form.addEventListener('input', () => { dirty = true; });
addEventListener('beforeunload', (e) => { if (dirty || busy) e.preventDefault(); });

function show() {
  if (pics.length && !pics.some((x) => x.cover)) (pics.find((x) => x.on) || pics[0]).cover = true;
  $('count').textContent = pics.length ? `사진 ${pics.length}장. 프로젝트 페이지에는 이 순서대로 보이고, 대표 썸네일은 Projects 목록에 보입니다.` : '';
  grid.replaceChildren(...pics.map((x, i) => {
    const img = el('img', { alt: `사진 ${i + 1}`, loading: 'lazy' });
    if (x.thumb) img.src = x.thumb;
    else if (x.key[0] === '@') onePhoto(x.key.slice(1) + '-s').then((d) => { x.thumb = img.src = d; }, () => {});
    else img.src = `photos/${cur.id}/${x.key}-640.webp`;
    const b = (text, label, off, fn) => { const e = el('button', { type: 'button', textContent: text, disabled: off, onclick: () => { if (busy) return; fn(); dirty = true; show(); grid.children[Math.min(i, pics.length - 1)]?.querySelector('button')?.focus({ preventScroll: true }); } }); e.setAttribute('aria-label', `사진 ${i + 1} ${label}`); return e; };
    const move = (to) => pics.splice(to, 0, pics.splice(i, 1)[0]);
    const box = el('input', { type: 'checkbox', checked: x.on || x.cover, disabled: x.cover, onchange: () => { x.on = box.checked; } });
    const star = el('input', { type: 'radio', name: 'cover', checked: x.cover, onchange: () => { for (const y of pics) { if (y.cover) y.on = true; y.cover = y === x; } show(); grid.children[i].querySelector('input').focus({ preventScroll: true }); } });
    return el('li', { className: x.cover ? 'cover' : '' }, img, el('label', { className: 'pick' }, star, '대표 썸네일'), el('label', { className: 'pick' }, box, '목록에도 보이기'), el('div', {}, b('처음', '맨 처음으로', !i, () => move(0)), b('←', '앞으로', !i, () => move(i - 1)), b('→', '뒤로', i === pics.length - 1, () => move(i + 1)), b('빼기', '빼기', false, () => pics.splice(i, 1))));
  }));
}

f.photo.addEventListener('change', async () => {
  const files = [...f.photo.files]; f.photo.value = ''; let bad = 0;
  if (!files.length || busy) return;
  busy = true;
  for (const [n, file] of files.entries()) {
    if (pics.length >= 80) { help.textContent = '사진은 프로젝트 하나에 80장까지 넣을 수 있습니다.'; break; }
    help.textContent = `사진을 준비하고 있습니다. ${n + 1} / ${files.length}`;
    try { const b = await bitmap(file), big = shrink(b), s = small(b); b.close(); pics.push({ key: '', w: big.w, h: big.h, data: big.data, thumb: s.data, on: !pics.length, cover: false }); dirty = true; } catch { bad++; }
  }
  busy = false; show();
  if (pics.length < 80) help.textContent = bad ? `${bad}장은 열 수 없는 형식입니다. JPG나 PNG로 골라주세요.` : '아래에서 순서를 정한 뒤 저장을 눌러주세요.';
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy) return;
  const name = f.name.value.trim();
  if (!name || !pics.length) { help.textContent = '이름과 사진을 한 장 이상 넣어주세요.'; return; }
  busy = true; $('save').disabled = true;
  const id = cur?.id || 'p' + Date.now().toString(36), before = ids(cur?.photos), added = [];
  try {
    const fresh = pics.filter((x) => !x.key);
    for (const [n, x] of fresh.entries()) {
      help.textContent = `사진을 올리고 있습니다. ${n + 1} / ${fresh.length}`;
      const pid = `${id}-${Date.now().toString(36)}${n}`; added.push(pid);
      await save('photos', pid, { data: x.data }); await save('photos', pid + '-s', { data: x.thumb });
      x.fresh = '@' + pid;
    }
    const photos = pics.map((x) => line({ ...x, key: x.key || x.fresh }));
    await save('projects', id, record({ ...(cur || { added: 1 }), name, cat: f.cat.value, photos }));
    for (const x of fresh) { x.key = x.fresh; delete x.data; }
    dirty = false;
    await wipe(before.filter((x) => !ids(photos).includes(x)));
    const isNew = !cur || cur.added;
    await refresh(); list();
    note.replaceChildren('저장했습니다. ', el('a', { href: isNew ? 'project.html?id=' + id : `work/${id}.html`, textContent: '프로젝트 보기' }));
    scrollTo(0, 0);
  } catch (err) { await wipe(added); help.textContent = fail(err); }
  busy = false; $('save').disabled = false;
});
