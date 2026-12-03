/* ============ 1. HOST ADAPTER ============
   Everything that touches the file system lives here.
   For Electron: replace pick() with dialog.showOpenDialog via IPC, walk with fs.readdir,
   and let track.url() return `file://${path}`. The UI below never changes. */
const AUDIO = /\.(mp3|flac|wav|ogg|oga|m4a|aac|opus|weba)$/i;
const collator = new Intl.Collator(undefined, {numeric: true, sensitivity: 'base'});

function newLib(name){const root={name,path:'',dirs:[],tracks:[],count:0};return {name,root,nodes:{'':root},all:[]}}
function nodeFor(lib, dirs){
  let n = lib.root;
  for (let i = 0; i < dirs.length; i++){
    const p = dirs.slice(0, i + 1).join('/');
    let c = lib.nodes[p];
    if (!c){c = {name: dirs[i], path: p, dirs: [], tracks: [], count: 0}; n.dirs.push(c); lib.nodes[p] = c}
    n = c;
  }
  return n;
}
const COVER = /^(cover|folder|front|album|art)\.(jpe?g|png|webp)$/i;
function addLrc(lib, parts, getText){
  const n = nodeFor(lib, parts.slice(0, -1)); (n.lrc ||= {})[parts.at(-1).replace(/\.lrc$/i, '').toLowerCase()] = getText;
  (lib.lrcs ||= []).push(parts.join('/').toLowerCase());
}
function addCover(lib, parts, getFile){nodeFor(lib, parts.slice(0, -1)).coverFile = getFile}
function addTrack(lib, parts, getFile){
  const n = nodeFor(lib, parts.slice(0, -1));
  const t = {path: parts.join('/'), name: parts.at(-1).replace(/\.[^.]+$/, ''), dir: n, getFile, dur: null};
  n.tracks.push(t); lib.all.push(t);
}
function finish(n){
  n.dirs.sort((a, b) => collator.compare(a.name, b.name));
  n.tracks.sort((a, b) => collator.compare(a.name, b.name));
  n.count = n.tracks.length + n.dirs.reduce((s, d) => s + finish(d), 0);
  n.dirs = n.dirs.filter(d => d.count);
  return n.count;
}
async function walk(lib, dir, parts){
  for await (const [name, h] of dir.entries()){
    if (name.startsWith('.')) continue;
    if (h.kind === 'directory') await walk(lib, h, [...parts, name]);
    else if (/\.lrc$/i.test(name)) addLrc(lib, [...parts, name], async () => (await h.getFile()).text());
    else if (COVER.test(name)) addCover(lib, [...parts, name], () => h.getFile());
    else if (AUDIO.test(name)) addTrack(lib, [...parts, name], () => h.getFile());
  }
}
async function fromHandle(h){const lib = newLib(h.name); lib.handle = h; await walk(lib, h, []); finish(lib.root); return lib}
function fromFiles(files){
  const audio = files.filter(f => AUDIO.test(f.name));
  if (!audio.length) return null;
  const lib = newLib(audio[0].webkitRelativePath.split('/')[0]);
  audio.forEach(f => addTrack(lib, f.webkitRelativePath.split('/').slice(1), async () => f));
  files.filter(f => /\.lrc$/i.test(f.name)).forEach(f => addLrc(lib, f.webkitRelativePath.split('/').slice(1), () => f.text()));
  files.filter(f => COVER.test(f.name)).forEach(f => addCover(lib, f.webkitRelativePath.split('/').slice(1), async () => f));
  finish(lib.root); return lib;
}
const Host = {
  persist: !!window.showDirectoryPicker,
  async pick(){
    if (window.showDirectoryPicker){
      try{return await fromHandle(await showDirectoryPicker({mode: 'read'}))}catch(e){return null}
    }
    return new Promise(res => {const i = $('#fallback'); i.value = ''; i.onchange = () => res(fromFiles([...i.files])); i.click()});
  },
  async url(t){return URL.createObjectURL(await t.getFile())},
  // recent folders: only possible when the browser gives us persistent handles
  idb(){return new Promise((res, rej) => {const r = indexedDB.open('sada', 2); r.onupgradeneeded = () => {const d = r.result; if (!d.objectStoreNames.contains('folders')) d.createObjectStore('folders', {keyPath: 'name'}); if (!d.objectStoreNames.contains('covers')) d.createObjectStore('covers')}; r.onsuccess = () => res(r.result); r.onerror = rej})},
  // custom album covers are stored on the user's machine (IndexedDB now; in Electron write to app.getPath('userData'))
  async saveCover(key, blob){const db = await this.idb(); db.transaction('covers', 'readwrite').objectStore('covers').put(blob, key)},
  async allCovers(){
    const db = await this.idb(), out = {};
    return new Promise(res => {const r = db.transaction('covers').objectStore('covers').openCursor(); r.onsuccess = () => {const c = r.result; if (c){out[c.key] = URL.createObjectURL(c.value); c.continue()} else res(out)}; r.onerror = () => res(out)});
  },
  async saveRecent(lib){
    if (!lib.handle) return;
    const db = await this.idb(); db.transaction('folders', 'readwrite').objectStore('folders').put({name: lib.name, handle: lib.handle, at: Date.now()});
  },
  async recents(){
    if (!window.showDirectoryPicker) return [];
    const db = await this.idb();
    return new Promise(res => {const r = db.transaction('folders').objectStore('folders').getAll(); r.onsuccess = () => res(r.result.sort((a, b) => b.at - a.at).slice(0, 8)); r.onerror = () => res([])});
  },
  async openRecent(rec){
    if ((await rec.handle.requestPermission({mode: 'read'})) !== 'granted') return null;
    return fromHandle(rec.handle);
  }
};
