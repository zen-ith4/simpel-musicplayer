/* ============ 4c. LYRICS ============ */
/* ---- lyrics ---- */
function lrc(txt){
  const out = [], off = +((txt.match(/\[offset:\s*([+-]?\d+)\]/i) || [])[1] || 0);
  for (const ln of txt.split(/\r?\n/)){
    const ts = [...ln.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)], s = ln.replace(/\[[^\]]*\]/g, '').trim();
    ts.forEach(x => out.push({t: Math.max(0, Math.round((+x[1] * 60 + +x[2]) * 1000) - off), s}));
  }
  return out.sort((a, b) => a.t - b.t);
}
async function getLyrics(t){
  const m = await getMeta(t);
  if (m.synced) return {sync: true, lines: m.synced};
  const g = t.dir.lrc && t.dir.lrc[t.name.toLowerCase()];
  const pick = txt => {const l = lrc(txt); return l.length > 1 ? {sync: true, lines: l} : txt.trim() ? {sync: false, lines: txt.split(/\r?\n/).map(s => ({s}))} : null};
  if (g){try{const r = pick((await g()).replace(/^\uFEFF/, '')); if (r) return r}catch(e){}}
  return m.lyrics ? pick(m.lyrics) : null;
}
let lyr = null, lyrI = -1;
async function renderLyrics(m){
  lyr = null; lyrI = -1; m.scrollTop = 0;
  if (!cur){m.innerHTML = '<div class="inner"><h1>Lyrics</h1><p class="meta">Play a track to see its lyrics.</p></div>'; return}
  const t = cur; m.innerHTML = `<div class="inner"><h1>${esc(t.name)}</h1><p class="meta">Loading lyrics…</p></div>`;
  const [mt, L] = await Promise.all([getMeta(t), getLyrics(t)]);
  if (t !== cur || view.kind !== 'lyrics') return;
  lyr = L;
  m.innerHTML = `<div class="inner"><div class="crumbs">Lyrics</div><h1>${esc(mt.title || t.name)}</h1><p class="meta">${esc(mt.artist || '')}${L && L.sync ? ' · Synced' : ''}</p>` +
    (L ? `<div class="lyr ${L.sync ? 'sync' : ''}">${L.lines.map((l, i) => `<p dir="auto" data-i="${i}">${esc(l.s) || '&nbsp;'}</p>`).join('')}</div>` : '<p class="meta">No lyrics found in the file’s tags or in a .lrc file with the same name.</p>') + '</div>';
  syncLyrics();
}
function syncLyrics(){
  if (!lyr || !lyr.sync || view.kind !== 'lyrics' || q) return;
  const ms = au.currentTime * 1000, L = lyr.lines; let i = lyrI;
  while (i + 1 < L.length && L[i + 1].t <= ms) i++;
  while (i >= 0 && L[i].t > ms) i--;
  if (i === lyrI) return; lyrI = i;
  const ps = document.querySelectorAll('.lyr p');
  ps.forEach((p, k) => {p.classList.toggle('on', k === i); p.classList.toggle('past', k < i)});
  if (ps[i]) ps[i].scrollIntoView({block: 'center', behavior: 'smooth'});
}
