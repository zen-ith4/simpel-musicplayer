/* ============ 4. PLAYER ============ */
const au = $('#au');
const markPlaying = () => document.querySelectorAll('.row[data-i]').forEach(r => r.classList.toggle('playing', shown[+r.dataset.i] === cur));
async function play(t, list){
  if (list) setQueue(list, t); cur = t; markPlaying(); syncCurrentFavorite();
  if (curUrl) URL.revokeObjectURL(curUrl);
  curUrl = await Host.url(t); au.src = curUrl; au.play();
  $('#pTitle').textContent = t.name; $('#pFolder').textContent = album(t.dir);
  const pc = $('#pCov'); delete pc.dataset.locked; pc.classList.remove('mos'); pc.style.visibility = 'visible'; pc.dataset.cov = akey(t.dir); pc.dataset.node = t.dir.path; pc.style.backgroundImage = ''; pc.textContent = (album(t.dir)[0] || '').toUpperCase(); paintCovers();
  renderCard(); session(t); if (view.kind === 'lyrics' && !q) renderLyrics($('#main')); getMeta(t).then(m => {if (cur === t) session(t, m); if (cur === t && m.pic){pc.style.backgroundImage = `url("${m.pic}")`; pc.textContent = ''; pc.classList.remove('mos'); pc.dataset.locked = '1'}});
  const p = played().filter(x => pk(x) !== t.path);
  p.unshift({path: t.path, at: Date.now()}); localStorage.setItem('sada.played', JSON.stringify(p.slice(0, 60)));
}
const step = d => {if (!cur) return; const i = queue.indexOf(cur) + d; if (queue[i]) play(queue[i]); else if (rep && queue.length) play(queue[d > 0 ? 0 : queue.length - 1])};
$('#play').onclick = () => cur && (au.paused ? au.play() : au.pause());
$('#prev').onclick = () => au.currentTime > 3 ? au.currentTime = 0 : step(-1);
$('#next').onclick = () => step(1);
au.onended = () => rep === 2 ? (au.currentTime = 0, au.play()) : step(1);
au.onplay = au.onpause = () => {$('#playIco').innerHTML = au.paused ? '<path d="M7 4l13 8-13 8z"/>' : '<path d="M8 5v14M16 5v14"/>'; document.body.classList.toggle('paused', au.paused)};
const seek = $('#seek'); let drag = false, lastSec = -1, lastV = -1;
const paintBar = () => {
  if (document.hidden) return;
  const f = au.duration ? au.currentTime / au.duration : 0, v = Math.round(f * 10000);
  if (!drag && v !== lastV){lastV = v; seek.value = v; seek.style.setProperty('--p', f * 100 + '%')}
  syncLyrics();
  const sec = au.currentTime | 0; if (sec !== lastSec){lastSec = sec; $('#t0').textContent = fmt(au.currentTime); $('#t1').textContent = fmt(au.duration)}
};
/* no requestAnimationFrame loop: the audio element fires timeupdate ~4x/sec, which is plenty for a 2px/sec progress bar and keeps the UI idle between ticks */
['timeupdate', 'loadedmetadata', 'seeked'].forEach(ev => au.addEventListener(ev, paintBar));
document.addEventListener('visibilitychange', paintBar);
seek.oninput = e => {const f = e.target.value / 10000; seek.style.setProperty('--p', f * 100 + '%'); if (au.duration) au.currentTime = f * au.duration};
seek.onpointerdown = () => drag = true;
addEventListener('pointerup', () => drag = false);
const WAVES = ['M16 9.5a3.5 3.5 0 010 5', 'M16 9.5a3.5 3.5 0 010 5M18.5 7a7 7 0 010 10', 'M16 9.5a3.5 3.5 0 010 5M18.5 7a7 7 0 010 10M21 4.5a10.5 10.5 0 010 15'];
function syncVol(){const v = au.volume; $('#vw').setAttribute('d', au.muted || v === 0 ? 'M17 9l5 6M22 9l-5 6' : WAVES[v > .7 ? 2 : v > .3 ? 1 : 0])}
$('#vol').oninput = e => {au.volume = e.target.value; if (au.muted && au.volume > 0) au.muted = false; syncVol()};
au.volume = .8; syncVol();
addEventListener('keydown', e => {if (e.code === 'Space' && !/INPUT|TEXTAREA/.test(e.target.tagName)){e.preventDefault(); $('#play').click()}});
