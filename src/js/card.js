/* ============ 4d. DETAILS CARD ============ */
const kb = n => n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.round(n / 1e3) + ' KB';
function syncCurrentFavorite(){
  const on = !!cur && favs.has(tkey(cur));
  document.querySelectorAll('[data-current-fav]').forEach(b => {
    b.disabled = !cur; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
    const label = on ? 'Remove from Favorites' : 'Add to Favorites'; b.title = label; b.setAttribute('aria-label', label);
  });
}
function toggleFavorite(t){
  if (!t) return;
  const k = tkey(t); favs.has(k) ? favs.delete(k) : favs.add(k); put('simple.favs', [...favs]);
  syncCurrentFavorite();
  document.querySelectorAll('[data-fav]').forEach(b => {
    const track = shown[+b.dataset.fav], on = !!track && favs.has(tkey(track));
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.title = on ? 'Remove from Favorites' : 'Add to Favorites';
  });
  if (cardOn) renderCard();
}
async function renderCard(){
  const el = $('#info'); if (!cardOn) return;
  if (!cur){el.innerHTML = '<p class="meta">Play a track to see its details.</p>'; return}
  const t = cur, m = await getMeta(t); if (t !== cur) return;
  const br = au.duration > 0 && isFinite(au.duration) ? Math.round(m.size * 8 / au.duration / 1000) + ' kbps' : '';
  const rows = [['Album', m.album || album(t.dir)], ['Album artist', m.albumartist], ['Year', m.year], ['Genre', m.genre], ['Track', m.track], ['Format', m.ext], ['Duration', fmt(au.duration)], ['Bitrate', br], ['Size', kb(m.size)], ['Folder', t.dir.path || lib.name]].filter(r => r[1]);
  el.innerHTML = `<div class="cov cd" id="cCov">${esc((album(t.dir)[0] || '').toUpperCase())}</div><div class="info-title"><h2>${esc(m.title || t.name)}</h2><button class="vb favorite-toggle" data-current-fav title="Add to Favorites" aria-label="Add to Favorites" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/></svg></button></div><p class="meta" style="margin:0">${esc(m.artist || 'Unknown artist')}</p><dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${k === 'Folder' ? `<button class="folder-link" data-go="${esc(t.dir.path)}" title="Open album">${esc(String(v))}</button>` : esc(String(v))}</dd></div>`).join('')}</dl>`;
  syncCurrentFavorite();
  const c = $('#cCov');
  if (m.pic){c.style.backgroundImage = `url("${m.pic}")`; c.textContent = ''}
  else {c.dataset.cov = akey(t.dir); c.dataset.node = t.dir.path; paintCovers()}
}
function applyCard(){$('.app').classList.toggle('card', cardOn); $('#infoBtn').classList.toggle('on', cardOn); renderCard()}
$('#infoBtn').onclick = () => {cardOn = !cardOn; localStorage.setItem('simple.card', cardOn ? '1' : '0'); applyCard()};
au.addEventListener('loadedmetadata', renderCard);
syncCurrentFavorite();
