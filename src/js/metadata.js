/* ============ 4b. METADATA (ID3 / FLAC / MP4 tags) ============ */
const latin = b => String.fromCharCode(...b);
const u32 = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const ss = (b, i) => (b[i] << 21) | (b[i + 1] << 14) | (b[i + 2] << 7) | b[i + 3];
const pic = (d, mime) => URL.createObjectURL(new Blob([d.slice()], {type: mime}));
const dec = (d, e) => {
  let enc = e === 3 ? 'utf-8' : e === 0 ? 'latin1' : 'utf-16le';
  if (e === 1 || e === 2){
    if (d[0] === 0xFE && d[1] === 0xFF){enc = 'utf-16be'; d = d.subarray(2)} else if (d[0] === 0xFF && d[1] === 0xFE) d = d.subarray(2); else if (e === 2) enc = 'utf-16be';
  }
  return new TextDecoder(enc).decode(d).replace(/\0[\s\S]*$/, '').trim();
};
const skipT = (d, i, e) => {if (e === 0 || e === 3){while (d[i]) i++; return i + 1} while (d[i] || d[i + 1]) i += 2; return i + 2};
function id3(b, m){
  const v = b[3]; let p = 10; const end = Math.min(b.length, 10 + ss(b, 6));
  if (b[5] & 0x40) p += v === 4 ? ss(b, 10) : 4 + u32(b, 10);
  const T = {TIT2: 'title', TPE1: 'artist', TALB: 'album', TYER: 'year', TDRC: 'year', TCON: 'genre', TRCK: 'track', TPE2: 'albumartist'};
  while (p + 10 < end){
    const id = latin(b.subarray(p, p + 4)); if (!/^[A-Z0-9]{4}$/.test(id)) break;
    const sz = v === 4 ? ss(b, p + 4) : u32(b, p + 4), d = b.subarray(p + 10, p + 10 + sz); p += 10 + sz;
    if (T[id]) m[T[id]] ??= dec(d.subarray(1), d[0]);
    else if (id === 'USLT' && !m.lyrics){const e = d[0]; m.lyrics = dec(d.subarray(skipT(d, 4, e)), e)}
    else if (id === 'SYLT' && !m.synced && d[4] === 2){
      const e = d[0], w = e === 0 || e === 3 ? 1 : 2, out = []; let i = skipT(d, 6, e);
      while (i < d.length - 4){
        let j = i; if (w === 1){while (d[j]) j++} else {while (d[j] || d[j + 1]) j += 2}
        const txt = dec(d.subarray(i, j), e); i = j + w; const tm = u32(d, i); i += 4; out.push({t: tm, s: txt});
      }
      if (out.length) m.synced = out;
    }
    else if (id === 'APIC' && !m.pic){
      const e = d[0]; let i = 1; while (d[i]) i++;
      const mime = latin(d.subarray(1, i)); i += 2;
      if (e === 0 || e === 3){while (d[i]) i++; i++} else {while (d[i] || d[i + 1]) i += 2; i += 2}
      m.pic = pic(d.subarray(i), /png/i.test(mime) ? 'image/png' : 'image/jpeg');
    }
  }
  if (m.year) m.year = m.year.slice(0, 4);
}
function flac(b, m){
  let p = 4, last = false; const K = {TITLE: 'title', ARTIST: 'artist', ALBUM: 'album', DATE: 'year', GENRE: 'genre', TRACKNUMBER: 'track', LYRICS: 'lyrics', UNSYNCEDLYRICS: 'lyrics'};
  while (!last && p + 4 <= b.length){
    last = !!(b[p] & 128); const ty = b[p] & 127, len = (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3];
    const d = b.subarray(p + 4, p + 4 + len); p += 4 + len; const dv = new DataView(d.buffer, d.byteOffset, d.length);
    if (ty === 4){
      let i = 4 + dv.getUint32(0, true), n = dv.getUint32(i, true); i += 4;
      while (n-- > 0 && i + 4 <= d.length){
        const l = dv.getUint32(i, true), s = new TextDecoder().decode(d.subarray(i + 4, i + 4 + l)); i += 4 + l;
        const k = s.indexOf('='), key = k > 0 && K[s.slice(0, k).toUpperCase()]; if (key) m[key] ??= s.slice(k + 1);
      }
    } else if (ty === 6 && !m.pic){
      const ml = dv.getUint32(4), mime = latin(d.subarray(8, 8 + ml)); let i = 8 + ml; i += 4 + dv.getUint32(i); i += 16;
      m.pic = pic(d.subarray(i + 4, i + 4 + dv.getUint32(i)), mime);
    }
  }
  if (m.year) m.year = m.year.slice(0, 4);
}
function ilst(b, s, e, m){
  const K = {'\xa9nam': 'title', '\xa9ART': 'artist', '\xa9alb': 'album', '\xa9day': 'year', '\xa9gen': 'genre', 'aART': 'albumartist', '\xa9lyr': 'lyrics'};
  while (s + 8 <= e){
    const sz = u32(b, s), ty = latin(b.subarray(s + 4, s + 8)); if (sz < 8) break; const end = Math.min(s + sz, e);
    if (ty === 'moov' || ty === 'udta' || ty === 'ilst') ilst(b, s + 8, end, m);
    else if (ty === 'meta') ilst(b, s + 12, end, m);
    else if (K[ty] || ty === 'covr'){
      const d = b.subarray(s + 24, end);
      if (ty === 'covr') m.pic ||= pic(d, b[s + 19] === 14 ? 'image/png' : 'image/jpeg');
      else {m[K[ty]] = new TextDecoder().decode(d); if (ty === '\xa9day') m.year = m.year.slice(0, 4)}
    }
    s = end;
  }
}
async function mp4(rd, size, m){
  let p = 0;
  for (let i = 0; i < 40 && p + 8 <= size; i++){
    const h = await rd(p, p + 16); let sz = u32(h, 0); const ty = latin(h.subarray(4, 8));
    if (sz === 1) sz = Number(new DataView(h.buffer).getBigUint64(8)); if (!sz) sz = size - p; if (sz < 8) break;
    if (ty === 'moov'){const b = await rd(p, p + sz); ilst(b, 8, b.length, m); return}
    p += sz;
  }
}
async function readMeta(t){
  const f = await t.getFile(), m = {ext: t.path.split('.').pop().toUpperCase(), size: f.size};
  const rd = async (a, b) => new Uint8Array(await f.slice(a, b).arrayBuffer());
  try{
    const h = await rd(0, 10);
    if (latin(h.subarray(0, 3)) === 'ID3') id3(await rd(0, 10 + ss(h, 6)), m);
    else if (latin(h.subarray(0, 4)) === 'fLaC') flac(await rd(0, Math.min(f.size, 8 << 20)), m);
    else if (latin(h.subarray(4, 8)) === 'ftyp') await mp4(rd, f.size, m);
  }catch(e){}
  return m;
}
const getMeta = t => t.meta ||= readMeta(t).then(m => (t.info = m));
