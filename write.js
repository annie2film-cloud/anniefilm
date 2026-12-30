// Writes nothing by itself: opens GitHub with the post filled in, where only the owner can save it.
const REPO = 'https://github.com/annie2film-cloud/anniefilm';
const form = document.getElementById('write'), help = document.getElementById('help');
const f = form.elements, KEY = 'annie-draft';
const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
f.date.value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) { f.title.value = d.title; f.body.value = d.body; } } catch {}
form.addEventListener('input', () => { try { localStorage.setItem(KEY, JSON.stringify({ title: f.title.value, body: f.body.value })); } catch {} });

// photo: shrink to web size, the owner saves it and drops it on GitHub
let photo = '';
f.photo.addEventListener('change', async () => {
  const step = document.getElementById('photostep');
  photo = ''; step.hidden = true;
  const file = f.photo.files[0];
  if (!file) return;
  try {
    const b = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, 2000 / Math.max(b.width, b.height)), c = document.createElement('canvas');
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88));
    const t = new Date(), name = `${t.getFullYear()}${pad(t.getMonth() + 1)}${pad(t.getDate())}-${pad(t.getHours())}${pad(t.getMinutes())}${pad(t.getSeconds())}.jpg`;
    const save = document.getElementById('save');
    save.href = URL.createObjectURL(blob); save.download = name;
    document.getElementById('up').href = REPO + '/upload/main/archive/photos';
    photo = 'archive/photos/' + name; step.hidden = false;
  } catch { help.textContent = '이 사진 형식은 열 수 없습니다. JPG나 PNG로 골라주세요.'; f.photo.value = ''; }
});

const safe = (s) => s.replace(/&(?=#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/\{(?=[{%])/g, '&#123;');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const t = new Date();
  const name = `_posts/${f.date.value}-${pad(t.getHours())}${pad(t.getMinutes())}${pad(t.getSeconds())}.md`;
  const text = `---\ntitle: ${JSON.stringify(f.title.value.trim())}\n${photo ? `photo: ${photo}\n` : ''}---\n\n${safe(f.body.value.trim())}\n`;
  const base = `${REPO}/new/main?filename=${encodeURIComponent(name)}`;
  let url = `${base}&value=${encodeURIComponent(text)}`;
  // long posts do not fit in an address: put the text on the clipboard instead
  if (url.length > 7000) {
    url = base;
    try {
      await navigator.clipboard.writeText(text);
      help.textContent = '글이 길어서 복사해 두었습니다. GitHub의 빈 칸에 붙여넣기(Ctrl+V)한 뒤 Commit changes를 눌러주세요.';
    } catch {
      help.textContent = '글이 길어서 자동으로 옮기지 못했습니다. 아래 글을 모두 복사해 GitHub의 빈 칸에 붙여넣어 주세요.';
      const o = document.createElement('textarea'); o.readOnly = true; o.rows = 8; o.value = text; help.after(o); o.select();
    }
  }
  const w = open(url, '_blank');
  if (!w) location.href = url;
});
