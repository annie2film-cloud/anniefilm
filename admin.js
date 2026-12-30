// shared by the two admin pages: sign-in gate and photo resizing
import { login, logout, onUser, isAdmin } from './firebase.js';
const $ = (id) => document.getElementById(id);
const flag = (on) => { try { on ? localStorage.setItem('annie-admin', '1') : localStorage.removeItem('annie-admin'); } catch {} };
export function gate(ready) {
  const box = $('gate'), note = $('note'), desk = $('desk');
  $('in').onclick = async () => {
    note.textContent = '';
    try { await login(); } catch (e) {
      note.textContent = e.code === 'auth/popup-blocked' ? '로그인 창이 막혔습니다. 팝업을 허용한 뒤 다시 눌러주세요.'
        : /popup-closed|cancelled/.test(e.code) ? '로그인이 취소되었습니다.' : '로그인하지 못했습니다. 잠시 뒤 다시 해주세요.';
    }
  };
  for (const b of document.querySelectorAll('.out')) b.onclick = () => logout();
  onUser(async (user) => {
    desk.hidden = true; box.hidden = false; $('in').hidden = !!user; $('gate-out').hidden = !user; note.textContent = '';
    if (!user) return flag(false);
    note.textContent = '확인하고 있습니다.';
    try {
      if (!await isAdmin()) { flag(false); note.textContent = `${user.email || '이 계정'}은 관리자 계정이 아닙니다. 로그아웃한 뒤 관리자 계정으로 다시 로그인해 주세요.`; return; }
    } catch { note.textContent = '연결하지 못했습니다. 새로고침해 주세요.'; return; }
    flag(true); note.textContent = ''; box.hidden = true; desk.hidden = false;
    ready();
  });
}
// one stored photo may be at most 1 MB
export const draw = (b, side, q, crop) => {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  if (crop) { c.width = 672; c.height = 456; const k = Math.max(c.width / b.width, c.height / b.height); g.drawImage(b, (c.width - b.width * k) / 2, (c.height - b.height * k) / 2, b.width * k, b.height * k); }
  else { const k = Math.min(1, side / Math.max(b.width, b.height)); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); g.drawImage(b, 0, 0, c.width, c.height); }
  return { data: c.toDataURL('image/jpeg', q), w: c.width, h: c.height };
};
const fit = (b, steps, max) => { for (const [side, q] of steps) { const r = draw(b, side, q); if (r.data.length < max) return r; } throw 'big'; };
export const shrink = (b) => fit(b, [[2000, .88], [2000, .8], [1800, .76], [1600, .7], [1400, .64], [1100, .6]], 950000);
export const small = (b) => fit(b, [[900, .8], [900, .68], [700, .6]], 260000);
export const open = (file) => createImageBitmap(file, { imageOrientation: 'from-image' });
