// public reading: posts, projects and photos straight from the database
export const API = 'https://firestore.googleapis.com/v1/projects/anniefilm-cloud/databases/(default)/documents';
export const val = (v) => v === undefined ? undefined : 'stringValue' in v ? v.stringValue : 'integerValue' in v ? +v.integerValue : 'arrayValue' in v ? (v.arrayValue.values || []).map(val) : undefined;
export const read = (d) => Object.fromEntries([['id', d.name.split('/').pop()], ...Object.entries(d.fields || {}).map(([k, v]) => [k, val(v)])]);
export const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const kept = new Map();
export const photo = (id) => {
  if (!kept.has(id)) kept.set(id, (async () => {
    const r = await fetch(`${API}/photos/${id}`);
    if (!r.ok) throw r.status;
    return URL.createObjectURL(await (await fetch(val((await r.json()).fields.data))).blob());
  })().catch((e) => { kept.delete(id); throw e; }));
  return kept.get(id);
};
export const blank = (w, h) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"/>`);
export const posts = async (limit) => {
  const r = await fetch(API + ':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: {
    select: { fields: ['title', 'date', 'thumb', 'created'].map((f) => ({ fieldPath: f })) },
    from: [{ collectionId: 'posts' }], orderBy: [{ field: { fieldPath: 'date' }, direction: 'DESCENDING' }], ...(limit ? { limit } : {}) } }) });
  if (!r.ok) throw r.status;
  return (await r.json()).filter((x) => x.document).map((x) => read(x.document)).sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
};
export const adminHere = () => { try { return !!localStorage.getItem('annie-admin'); } catch { return false; } };
export const showAdmin = () => { if (adminHere()) for (const a of document.querySelectorAll('.admin')) a.hidden = false; };
