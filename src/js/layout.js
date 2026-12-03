const app = $('.app'); let cw = +localStorage.getItem('simple.cardw') || 320; app.style.setProperty('--cardw', cw + 'px');
$('#grip').onpointerdown = e => {
  e.preventDefault(); const g = e.currentTarget; g.setPointerCapture(e.pointerId); g.classList.add('on');
  g.onpointermove = ev => {cw = Math.max(240, Math.min(560, innerWidth - ev.clientX)); app.style.setProperty('--cardw', cw + 'px')};
  g.onpointerup = () => {g.classList.remove('on'); g.onpointermove = g.onpointerup = null; localStorage.setItem('simple.cardw', cw)};
};
$('#grip').ondblclick = () => {cw = 320; app.style.setProperty('--cardw', '320px'); localStorage.removeItem('simple.cardw')};
let sw = +localStorage.getItem('simple.sidew') || 260;
const setSide = w => {sw = w; app.style.setProperty('--sidew', w + 'px'); app.classList.toggle('mini', w <= 90)};
setSide(sw);
$('#gripL').onpointerdown = e => {
  e.preventDefault(); const g = e.currentTarget; g.setPointerCapture(e.pointerId); g.classList.add('on');
  g.onpointermove = ev => {const w = Math.max(72, Math.min(420, ev.clientX - app.getBoundingClientRect().left)); setSide(w < 150 ? 72 : w)};
  g.onpointerup = () => {g.classList.remove('on'); g.onpointermove = g.onpointerup = null; localStorage.setItem('simple.sidew', sw)};
};
$('#gripL').ondblclick = () => {setSide(sw <= 90 ? 260 : 72); localStorage.setItem('simple.sidew', sw)};
document.querySelectorAll('main,aside,.info').forEach(el => {let t; el.addEventListener('scroll', () => {el.classList.add('scrolling'); clearTimeout(t); t = setTimeout(() => el.classList.remove('scrolling'), 900)}, {passive: true})});
