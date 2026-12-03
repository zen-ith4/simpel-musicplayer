/* ============ 4e. QUEUE, SHUFFLE, REPEAT ============ */
const shuffled = (list, first) => {const a = list.filter(x => x !== first); for (let i = a.length - 1; i > 0; i--){const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]} return first ? [first, ...a] : a};
const setQueue = (list, first) => {base = list; queue = shuf ? shuffled(list, first) : list};
const deep = n => n.tracks.concat(...n.dirs.map(deep));
function syncTg(){
  $('#shuf').classList.toggle('on', shuf); $('#rep').classList.toggle('on', rep > 0); $('#rep').dataset.m = rep;
  $('#shuf').title = shuf ? 'Shuffle: on' : 'Shuffle: off'; $('#rep').title = ['Repeat: off', 'Repeat: all', 'Repeat: one'][rep];
}
$('#shuf').onclick = () => {shuf = !shuf; queue = shuf ? shuffled(base, cur) : base; syncTg()};
$('#rep').onclick = () => {rep = (rep + 1) % 3; syncTg()};
function startShuffle(list){if (!list.length) return; shuf = true; syncTg(); play(list[Math.random() * list.length | 0], list)}
