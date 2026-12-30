// post text with simple formatting; everything not listed here is dropped
const SAME = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', S: 's', STRIKE: 's', DEL: 's', P: 'p', BLOCKQUOTE: 'blockquote', UL: 'ul', OL: 'ol', LI: 'li', FONT: 'font', A: 'a' };
const BLOCK = 'p,div,blockquote,ul,ol,li,figure,hr,h1,h2,h3,h4';
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'IFRAME', 'OBJECT', 'SVG', 'MATH', 'BUTTON', 'TITLE']);
export function clean(html, figure) {
  const walk = (from, to) => {
    for (const n of from.childNodes) {
      if (n.nodeType === 3) { to.append(n.data); continue; }
      if (n.nodeType !== 1 || SKIP.has(n.tagName.toUpperCase())) continue;
      const t = n.tagName;
      if (t === 'BR' || t === 'HR') { to.append(document.createElement(t)); continue; }
      if (t === 'FIGURE') { const f = figure(n); if (f) to.append(f); continue; }
      let as = SAME[t];
      if (/^(DIV|H[1-6])$/.test(t) || t === 'P') as = n.querySelector(BLOCK) ? '' : 'p';
      if (t === 'A' && !/^(https?:|mailto:)/i.test(n.getAttribute('href') || '')) as = '';
      if (!as) { walk(n, to); continue; }
      const e = document.createElement(as);
      if (as === 'a') { e.href = n.getAttribute('href'); if (/^http/i.test(e.href)) { e.target = '_blank'; e.rel = 'noopener'; } }
      if (as === 'font') {
        if (/^[2-6]$/.test(n.getAttribute('size') || '')) e.setAttribute('size', n.getAttribute('size'));
        if (/^#[0-9a-f]{6}$/i.test(n.getAttribute('color') || '')) e.setAttribute('color', n.getAttribute('color'));
      }
      const side = n.style.textAlign || n.getAttribute('align');
      if (/^(p|blockquote|li)$/.test(as) && /^(center|right)$/.test(side)) e.style.textAlign = side;
      walk(n, e); to.append(e);
    }
  };
  const out = document.createDocumentFragment();
  walk(new DOMParser().parseFromString(html, 'text/html').body, out);
  return out;
}
const safe = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export const fig = (id, w, h, more = '') => `<figure data-id="${safe(id)}" data-w="${+w}" data-h="${+h}"${more}></figure>`;
// posts from before the editor: plain text, first photo on top and the others below
export const html = (p) => p.html ?? (() => {
  const f = (p.photos || []).map((s) => fig(...s.split(' ')));
  return f.slice(0, 1).join('') + (p.body || '').split(/\n{2,}/).filter(Boolean).map((t) => '<p>' + safe(t).replace(/\n/g, '<br>') + '</p>').join('') + f.slice(1).join('');
})();
