(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = (tag, props, parent = document.body) => parent.appendChild(Object.assign(document.createElement(tag), props));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Audio: recorded ambient loop (ambient.mp3) + soft interface sounds ----
let ctx, sfx, music, tag, waveEnd = 0, loading = false;
const SRC = 'ambient.mp3';
let on = sessionStorage.getItem('sound') !== 'off';
let level = +(sessionStorage.getItem('volume') ?? .1);
const dock = el('div', {className:'dock'});
const toggle = el('button', {id:'sound', type:'button'}, dock);
const slider = el('input', {type:'range', min:0, max:40, value:level*100, id:'volume', ariaLabel:'Music volume'}, dock);
const label = () => { toggle.innerHTML = '<i></i><i></i><i></i> Music ' + (on ? 'ON' : 'OFF');
  toggle.classList.toggle('on', on); toggle.setAttribute('aria-pressed', on); };
async function start() {
  if (!ctx) { ctx = new AudioContext(); sfx = ctx.createGain(); sfx.connect(ctx.destination); }
  ctx.resume();
  if (loading) return fade();
  loading = true;
  try {
    const data = SRC.startsWith('data:') ? Uint8Array.from(atob(SRC.split(',')[1]), c => c.charCodeAt(0)).buffer
      : await (await fetch(SRC)).arrayBuffer();
    const buffer = await ctx.decodeAudioData(data), loop = ctx.createBufferSource();
    music = ctx.createGain(); music.gain.value = 0;
    Object.assign(loop, {buffer, loop:true, loopStart:1, loopEnd:97});
    loop.connect(music).connect(ctx.destination); loop.start(0, 1);
  } catch {   // opened straight from disk: browsers block fetch, so use an audio element
    tag = new Audio(SRC); tag.loop = true; tag.volume = 0; tag.play().catch(() => loading = false);
  }
  fade();
}
let timer;
function fade() {
  const target = on ? level : 0;
  if (music) { music.gain.cancelScheduledValues(ctx.currentTime); music.gain.setTargetAtTime(target, ctx.currentTime, .7); }
  if (tag) { clearInterval(timer); if (on) tag.play().catch(() => {});
    timer = setInterval(() => { const d = target - tag.volume;
      if (Math.abs(d) < .006) { tag.volume = target; clearInterval(timer); if (!on) tag.pause(); }
      else tag.volume += Math.sign(d) * .005; }, 60); }
}
function tone(freq, at, peak, len) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = freq; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at+.05);
  g.gain.exponentialRampToValueAtTime(.001, at+len); o.connect(g).connect(sfx); o.start(at); o.stop(at+len);
}
function wave() {
  if (!on || !ctx || ctx.currentTime < waveEnd) return;   
  const len = 1.1, t = ctx.currentTime, buf = ctx.createBuffer(1, ctx.sampleRate*len, ctx.sampleRate);
  buf.getChannelData(0).forEach((_, i, d) => d[i] = Math.random()*2 - 1);
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = buf; f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(1100, t+.4);
  f.frequency.linearRampToValueAtTime(250, t+len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t+.35); g.gain.linearRampToValueAtTime(0, t+len);
  src.connect(f).connect(g).connect(sfx); src.start(); waveEnd = t + len;
}
function chime() {
  if (!on || !ctx || ctx.currentTime < waveEnd) return;
  tone(880, ctx.currentTime, .025, 1); tone(1318.5, ctx.currentTime+.12, .02, 1); waveEnd = ctx.currentTime + .9;
}
const gesture = e => { if (on && !e.target.closest?.('#sound')) { start(); } };
addEventListener('pointerdown', gesture); addEventListener('keydown', gesture);
toggle.onclick = () => { on = !on; sessionStorage.setItem('sound', on ? 'on' : 'off'); if (on) start(); else fade(); label(); };
document.addEventListener('click', e => { if (e.target.closest('nav a,.logo')) chime();
  else if (e.target.closest('button,.btn') && !e.target.closest('#sound')) wave(); });
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); if (tag) document.hidden ? tag.pause() : on && tag.play(); });
slider.oninput = () => { level = slider.value/100; sessionStorage.setItem('volume', level); fade(); };
label();

// ---- Atmosphere, light sweep, cursor stardust ----
$('.bars-box').after(Object.assign(document.createElement('div'), {className:'nebula'}));
const sweep = el('div', {className:'sweep'});
$$('header nav a').forEach(a => a.addEventListener('click', () => { sweep.classList.remove('go'); void sweep.offsetWidth; sweep.classList.add('go'); }));
let last = 0;
if (!calm && matchMedia('(pointer: fine)').matches) addEventListener('pointermove', e => {
  if (e.timeStamp - last < 60) return; last = e.timeStamp;
  const d = el('b', {className:'dust'}); d.style.left = e.clientX+'px'; d.style.top = e.clientY+'px';
  setTimeout(() => d.remove(), 900);
});

// ---- Certificates: filters and full-screen preview ----
$$('.chip').forEach(c => c.onclick = () => {
  $$('.chip').forEach(x => { x.classList.toggle('on', x === c); x.setAttribute('aria-pressed', x === c); });
  $$('.cert').forEach(card => card.hidden = c.dataset.f !== 'All' && card.dataset.cat !== c.dataset.f);
});
// centre an unfinished last row, for any filter and screen width
const gallery = $('.gallery');
function balance() {
  const cards = $$('.cert'), shown = cards.filter(c => !c.hidden);
  cards.forEach(c => c.style.gridColumnStart = '');
  const cols = getComputedStyle(gallery).gridTemplateColumns.split(' ').length / 2, rest = shown.length % cols;
  if (rest) shown[shown.length - rest].style.gridColumnStart = cols - rest + 1;
}
new ResizeObserver(balance).observe(gallery);
$$('.chip').forEach(c => c.addEventListener('click', balance));
const box = el('dialog', {id:'viewer', innerHTML:'<div class="bar-v"><button data-z="-1" aria-label="Zoom out">−</button><button data-z="1" aria-label="Zoom in">+</button><span></span><button data-close>Close ✕</button></div><div class="stage"><img alt=""></div>'});
const pic = $('img', box), extra = $('span', box); let zoom = 1;
const setZoom = z => { zoom = Math.min(3, Math.max(1, z)); pic.style.width = zoom*100 + '%'; };
const open = (img, link) => { pic.src = img.src; pic.alt = img.alt; extra.innerHTML = '';
  if (link) extra.append(link.cloneNode(true)); setZoom(1); box.classList.remove('out'); box.showModal(); };
const close = () => { box.classList.add('out'); setTimeout(() => box.close(), calm ? 0 : 250); };
box.addEventListener('click', e => {
  if (e.target.dataset.z) setZoom(zoom + .5*e.target.dataset.z);
  else if (e.target === pic) setZoom(zoom > 1 ? 1 : 2);
  else if (e.target === box || 'close' in e.target.dataset) close();
});
box.addEventListener('cancel', e => { e.preventDefault(); close(); });
$$('.cert .shot').forEach(b => b.onclick = () => open($('img', b), $('a', b.parentElement)));
$$('.portfolio-carousel .img-item img').forEach(img => {
  img.tabIndex = 0; img.onclick = () => open(img);
  img.onkeydown = e => { if (e.key === 'Enter') open(img); };
});
})();
