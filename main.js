(() => {
'use strict';
const CFG = window.CFG;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, reduce ? ms * 0.3 : ms));
const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0];
const TAU = Math.PI * 2;
const COLORS = ['#f5c542', '#ffe39a', '#b07cff', '#4cc3ff', '#ff6fb1', '#ffffff'];
Music.config(CFG.music);
const G = window.gsap || null;
const pop = el => { if (G && !reduce && el) G.fromTo(el, { scale: .9, opacity: .3 }, { scale: 1, opacity: 1, duration: .6, ease: 'back.out(2)', clearProps: 'transform,opacity' }); };
function gsapReveal() { if (G && !reduce) G.fromTo('#reveal h2,#reveal h1', { y: 40, scale: .9 }, { y: 0, scale: 1, duration: 1.6, stagger: .25, ease: 'power3.out' }); }
function gsapEnter() {
  if (!G || reduce) return;
  G.from('.nav a', { y: -30, opacity: 0, stagger: .06, duration: .6, delay: .6 });
  G.to('.pframe', { y: -8, duration: 3, yoyo: true, repeat: -1, ease: 'sine.inOut' });
}

/* ---------------- canvases: background dust + fireworks/confetti ---------------- */
const bgc = $('#bg'), bg = bgc.getContext('2d'), fxc = $('#fx'), fx = fxc.getContext('2d'), stc = $('#stars'), st = stc.getContext('2d');
let W = innerWidth, H = innerHeight;
function resize() {
  const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  [[bgc, bg], [fxc, fx], [stc, st]].forEach(([c, x]) => { c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); });
}
addEventListener('resize', resize); resize();

const dust = Array.from({ length: 70 }, () => ({ x: rand(0, W), y: rand(0, H), r: rand(.6, 2.2), s: rand(.1, .5), p: rand(0, TAU) }));
const stars = Array.from({ length: 140 }, () => ({ x: rand(0, 1), y: rand(0, 1), r: rand(.4, 1.6), p: rand(0, TAU) }));
let introOn = true, P = [];

function burst(x, y, n, colors, speed = 6) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), s = rand(.8, speed);
    P.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: .05, drag: .985, life: rand(55, 100), max: 100, c: pick(colors), r: rand(1.2, 2.6), shape: 'dot' });
  }
}
function fireworks(x = rand(W * .15, W * .85), y = rand(H * .12, H * .5)) {
  const c = [pick(COLORS), pick(COLORS)]; burst(x, y, 90, c, 7); burst(x, y, 30, ['#ffffff'], 3); Music.sfx('firework');
}
function confetti(n = 150) {
  for (let i = 0; i < n; i++) P.push({ x: rand(0, W), y: rand(-60, -5), vx: rand(-1.5, 1.5), vy: rand(1.5, 4.5), g: .02, drag: .995, life: rand(160, 280), max: 120, c: pick(COLORS), w: rand(5, 10), h: rand(3, 6), rot: rand(0, TAU), vr: rand(-.2, .2), shape: 'rect' });
  Music.sfx('confetti');
}
function goldDust(x, y, n = 40) {
  for (let i = 0; i < n; i++) P.push({ x, y, vx: rand(-2.5, 2.5), vy: rand(-4.5, -.5), g: .06, drag: .98, life: rand(40, 90), max: 90, c: pick(['#f5c542', '#ffe39a', '#fff']), r: rand(1, 2.4), shape: 'dot' });
}
function starRain() {
  for (let i = 0; i < 70; i++) P.push({ x: rand(0, W), y: rand(-H * .5, 0), vx: rand(-.4, .4), vy: rand(2, 5), g: .01, drag: 1, life: rand(110, 200), max: 80, c: pick(['#ffe39a', '#fff', '#4cc3ff']), r: rand(1.5, 3.2), shape: 'dot' });
  Music.sfx('sparkle');
}
function loop(t) {
  bg.clearRect(0, 0, W, H);
  dust.forEach(d => { if (!reduce) { d.y -= d.s; d.x += Math.sin(t / 1800 + d.p) * .25; if (d.y < -5) { d.y = H + 5; d.x = rand(0, W); } }
    bg.globalAlpha = .25 + .45 * Math.abs(Math.sin(t / 1400 + d.p)); bg.fillStyle = '#f5c542'; bg.beginPath(); bg.arc(d.x, d.y, d.r, 0, TAU); bg.fill(); });
  bg.globalAlpha = 1;
  if (introOn) {
    st.clearRect(0, 0, W, H);
    stars.forEach(s => { st.globalAlpha = .3 + .7 * Math.abs(Math.sin(t / 700 + s.p)); st.fillStyle = '#fff'; st.beginPath(); st.arc(s.x * W, s.y * H, s.r, 0, TAU); st.fill(); });
    st.globalAlpha = 1;
  }
  fx.clearRect(0, 0, W, H);
  if (P.length > 2200) P.splice(0, P.length - 2200);
  P = P.filter(p => p.life > 0 && p.y < H + 40);
  for (const p of P) {
    p.vx *= p.drag; p.vy = p.vy * (p.drag > .99 ? 1 : p.drag) + p.g; p.x += p.vx; p.y += p.vy; p.life--;
    fx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max)); fx.fillStyle = p.c;
    if (p.shape === 'dot') { fx.globalCompositeOperation = 'lighter'; fx.beginPath(); fx.arc(p.x, p.y, p.r, 0, TAU); fx.fill(); }
    else { fx.globalCompositeOperation = 'source-over'; p.rot += p.vr; p.x += Math.sin(p.rot * 2) * .6; fx.save(); fx.translate(p.x, p.y); fx.rotate(p.rot); fx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 1.5)) + 1); fx.restore(); }
  }
  fx.globalAlpha = 1; fx.globalCompositeOperation = 'source-over';
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ---------------- Three.js: floating golden gems (optional, needs vendor/three.min.js) ---------------- */
function initThree() {
  const cv = $('#three');
  if (!cv || !window.THREE) { if (cv) cv.remove(); return; }
  try {
    const R = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, powerPreference: 'low-power' });
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); R.setSize(innerWidth, innerHeight, false);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, .1, 100); cam.position.z = 14;
    scene.add(new THREE.AmbientLight(0xffffff, .55));
    [[0xf5c542, 2.2, 6, 6, 8], [0x2ea8ff, 1.8, -8, -4, 6], [0xb07cff, 1.4, 0, 8, -4]].forEach(([c, i, x, y, z]) => { const l = new THREE.PointLight(c, i, 60); l.position.set(x, y, z); scene.add(l); });
    const geos = [new THREE.OctahedronGeometry(.5), new THREE.IcosahedronGeometry(.4), new THREE.TetrahedronGeometry(.55)];
    const mats = [0xf5c542, 0xb07cff, 0x2ea8ff, 0xffe39a].map(c => new THREE.MeshStandardMaterial({ color: c, metalness: .7, roughness: .25, flatShading: true, emissive: c, emissiveIntensity: .12 }));
    const gems = [], n = innerWidth < 700 ? 16 : 34;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(pick(geos), pick(mats));
      m.position.set(rand(-14, 14), rand(-9, 9), rand(-6, 3)); m.scale.setScalar(rand(.6, 1.5));
      m.userData = { rx: rand(.002, .01), ry: rand(.002, .012), ph: rand(0, TAU), by: m.position.y };
      scene.add(m); gems.push(m);
    }
    const pg = new THREE.BufferGeometry(), pos = new Float32Array(300 * 3);
    for (let i = 0; i < pos.length; i += 3) { pos[i] = rand(-18, 18); pos[i + 1] = rand(-11, 11); pos[i + 2] = rand(-8, 4); }
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffe39a, size: .07, transparent: true, opacity: .8 })); scene.add(pts);
    let mx = 0, my = 0;
    addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
    addEventListener('resize', () => { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
    (function draw(t) {
      const k = reduce ? 0 : 1;
      gems.forEach(g => { const u = g.userData; g.rotation.x += u.rx * k; g.rotation.y += u.ry * k; g.position.y = u.by + Math.sin(t / 1600 + u.ph) * .5 * k; });
      pts.rotation.y = t / 60000 * k;
      cam.position.x += (mx * 3 - cam.position.x) * .04; cam.position.y += (-my * 2 - scrollY * .002 - cam.position.y) * .04; cam.lookAt(0, 0, 0);
      R.render(scene, cam); requestAnimationFrame(draw);
    })(0);
  } catch (err) { cv.remove(); }
}
initThree();

/* ---------------- loader + grand opening ---------------- */
let skipped = false;
const intro = $('#intro'), reveal = $('#reveal'), enter = $('#enter');
function showReveal() {
  intro.classList.add('open'); $$('.il').forEach(l => l.classList.remove('show'));
  reveal.classList.add('on'); enter.classList.add('on'); gsapReveal();
}
async function openingSequence() {
  const L = $$('.il');
  await wait(900);
  for (const l of L) { if (skipped) return; l.classList.add('show'); await wait(3000); l.classList.remove('show'); await wait(700); }
  if (skipped) return;
  intro.classList.add('open'); await wait(1400); if (skipped) return;
  reveal.classList.add('on'); gsapReveal();
  for (let i = 0; i < 5; i++) { fireworks(W * (.2 + i * .15), H * rand(.2, .45)); await wait(350); }
  confetti(120); await wait(1200); enter.classList.add('on');
}
$('#skip').addEventListener('click', () => { skipped = true; showReveal(); });
let started = false;
function begin() { if (started) return; started = true; $('#loader').classList.add('hide'); openingSequence(); }
addEventListener('load', () => setTimeout(begin, 700));
setTimeout(begin, 5000);

enter.addEventListener('click', () => {
  Music.init(); Music.setVolume(CFG.music.volume); Music.play(); Music.sfx('bells');
  intro.classList.add('gone'); document.body.classList.remove('locked'); introOn = false; gsapEnter();
  setTimeout(() => { intro.style.display = 'none'; }, 1500);
  for (let i = 0; i < 4; i++) setTimeout(() => fireworks(), i * 300);
  confetti(160);
});

/* ---------------- reveal on scroll ---------------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
$$('.rv').forEach(el => io.observe(el));
$$('.sl').forEach((el, i) => { el.style.transitionDelay = (i * .35) + 's'; io.observe(el); });

/* ---------------- 3D cake with exactly 19 (CFG.age) candles ---------------- */
const cake = $('#cake');
function prism(R, Hh, y, body, cap, n = 26) {
  const t = document.createElement('div'); t.className = 'tier'; t.style.transform = `translateY(${y}px)`;
  const w = 2 * R * Math.tan(Math.PI / n) + 1.6;
  for (let i = 0; i < n; i++) {
    const f = document.createElement('div'); f.className = 'face';
    f.style.cssText = `width:${w}px;height:${Hh}px;margin:${-Hh / 2}px 0 0 ${-w / 2}px;background:radial-gradient(circle at 50% 0,#fff 62%,transparent 64%) 0 0/100% 22px no-repeat,radial-gradient(circle at 50% 85%,var(--gold2) 3px,transparent 4px),${body};transform:rotateY(${i * 360 / n}deg) translateZ(${R}px)`;
    t.appendChild(f);
  }
  [1, -1].forEach(s => { const p = document.createElement('div'); p.className = 'cap';
    p.style.cssText = `width:${2 * R}px;height:${2 * R}px;margin:${-R}px 0 0 ${-R}px;background:${cap};transform:rotateX(90deg) translateZ(${s * Hh / 2}px)`; t.appendChild(p); });
  cake.appendChild(t);
}
prism(150, 10, 108, '#fff', 'radial-gradient(#fff,#e8d6ff)');
prism(118, 66, 64, 'linear-gradient(#3b1a78,#1a0a3e)', 'radial-gradient(circle,#fff,#d8c2ff)');
prism(80, 56, 4, 'linear-gradient(#f5c542,#b07800)', 'radial-gradient(circle,#fff,#ffe9b0)');
(function candles() {
  const top = document.createElement('div'); top.className = 'top'; top.style.transform = 'translateY(-26px)';
  const total = CFG.age, outer = Math.ceil(total * 0.63), inner = total - outer;
  const cols = ['#f5c542', '#b07cff', '#4cc3ff', '#ff6fb1'];
  const place = (n, r, off) => { for (let i = 0; i < n; i++) {
    const a = off + i / n * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const c = cols[(i + n) % cols.length], bar = `repeating-linear-gradient(60deg,${c} 0 6px,#fff 6px 10px)`;
    [0, 90].forEach(rot => { const d = document.createElement('div'); d.className = 'cd';
      d.style.cssText = `--bar:${bar};animation-delay:${-Math.random() * .3}s;transform:translate3d(${x}px,0,${z}px) rotateY(${rot}deg)`; top.appendChild(d); }); } };
  place(outer, 58, 0); place(inner, 26, .4);
  [0, 90].forEach(rot => { const d = document.createElement('div'); d.className = 'cherry'; d.style.transform = `rotateY(${rot}deg)`; top.appendChild(d); });
  cake.appendChild(top);
  cake.dataset.candles = $$('.cd', cake).length / 2;
})();

const wishCard = $('#wishCard');
let lastWish = -1;
function randomWish() { let i; do { i = (Math.random() * CFG.messages.length) | 0; } while (i === lastWish && CFG.messages.length > 1); lastWish = i; return CFG.messages[i]; }
function lightCandles() {
  if (cake.classList.contains('lit')) { wishCard.textContent = '🕯️ ' + randomWish(); Music.sfx('sparkle'); return; }
  Music.init(); cake.classList.add('lit'); Music.play(); Music.sfx('sparkle');
  const r = $('#cakeStage').getBoundingClientRect();
  for (let i = 0; i < 3; i++) setTimeout(() => fireworks(r.left + r.width * rand(.1, .9), r.top - rand(0, 160)), i * 380);
  confetti(170); wishCard.textContent = '🎂 ' + randomWish(); pop(wishCard);
}
function blowOut() {
  if (!cake.classList.contains('lit')) { wishCard.textContent = 'पहले मोमबत्तियाँ जलाओ 🕯️'; return; }
  cake.classList.remove('lit'); Music.sfx('blow');
  const r = $('#cakeStage').getBoundingClientRect(); goldDust(r.left + r.width / 2, r.top + 120, 60);
  setTimeout(() => { confetti(120); fireworks(r.left + r.width / 2, r.top - 20); }, 500);
  wishCard.textContent = '🌟 Wish पूरी होगी! ' + randomWish(); pop(wishCard);
}
$('#cakeStage').addEventListener('click', lightCandles);
$('#cakeStage').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lightCandles(); } });
$('#lightBtn').addEventListener('click', lightCandles);
$('#blowBtn').addEventListener('click', blowOut);

/* ---------------- balloons (click to pop) ---------------- */
const balloonBox = $('#balloons'), BCOL = ['#f5c542', '#6b2fd0', '#2ea8ff', '#111', '#ff6fb1', '#b07cff'];
function spawnBalloon(delay = rand(0, 12)) {
  const b = document.createElement('div'); b.className = 'balloon';
  b.style.cssText = `left:${rand(2, 94)}%;--c:${pick(BCOL)};animation-duration:${rand(13, 22)}s;animation-delay:${-delay}s;pointer-events:auto`;
  b.addEventListener('click', e => { const r = b.getBoundingClientRect(); burst(r.left + 23, r.top + 29, 30, [getComputedStyle(b).getPropertyValue('--c').trim() || '#fff', '#fff'], 4); Music.sfx('pop'); b.remove(); setTimeout(() => spawnBalloon(0), 2500); e.stopPropagation(); });
  balloonBox.appendChild(b);
}
if (!reduce) for (let i = 0; i < 9; i++) spawnBalloon();

/* ---------------- gift room ---------------- */
let opened = new Set();
$$('.gift').forEach(btn => btn.addEventListener('click', () => {
  const i = +btn.dataset.i, g = CFG.gifts[i];
  btn.classList.toggle('open');
  if (!btn.classList.contains('open')) return;
  Music.init(); Music.sfx('gift');
  const r = btn.getBoundingClientRect(); goldDust(r.left + r.width / 2, r.top + 40, 50);
  $('#giftMsg').innerHTML = ''; const h = document.createElement('div');
  h.textContent = g.emoji + ' ' + g.title; h.style.cssText = 'font-family:Cinzel,serif;font-size:1.3rem;margin-bottom:6px';
  const p = document.createElement('div'); p.textContent = g.msg; $('#giftMsg').append(h, p);
  opened.add(i); $('#giftCount').textContent = opened.size;
  pop($('#giftMsg')); if (G && !reduce) G.fromTo(btn, { rotation: -7 }, { rotation: 0, duration: .9, ease: 'elastic.out(1,.3)', clearProps: 'transform' });
  if (opened.size === CFG.gifts.length) { setTimeout(() => { confetti(200); fireworks(); Music.sfx('bells'); }, 500); }
}));

/* ---------------- gallery + lightbox ---------------- */
const track = $('#track'), frames = $$('.frame[data-src]'); let cur = 0;
$('#gPrev').addEventListener('click', () => track.scrollBy({ left: -320, behavior: 'smooth' }));
$('#gNext').addEventListener('click', () => track.scrollBy({ left: 320, behavior: 'smooth' }));
const lb = $('#lightbox');
function showLB(i) { cur = (i + frames.length) % frames.length; $('#lbImg').src = frames[cur].dataset.src; $('#lbImg').alt = frames[cur].dataset.cap; $('#lbCap').textContent = frames[cur].dataset.cap; }
frames.forEach((f, i) => $('.open', f).addEventListener('click', () => { showLB(i); lb.hidden = false; $('#lbClose').focus(); }));
$('#lbClose').addEventListener('click', () => { lb.hidden = true; });
$('#lbPrev').addEventListener('click', () => showLB(cur - 1)); $('#lbNext').addEventListener('click', () => showLB(cur + 1));
addEventListener('keydown', e => { if (lb.hidden) return; if (e.key === 'Escape') lb.hidden = true; if (e.key === 'ArrowLeft') showLB(cur - 1); if (e.key === 'ArrowRight') showLB(cur + 1); });
lb.addEventListener('click', e => { if (e.target === lb) lb.hidden = true; });

/* ---------------- surprises ---------------- */
function tickCount() {
  const now = new Date(), y = now.getFullYear(), today = new Date(y, now.getMonth(), now.getDate());
  let target = new Date(y, CFG.birth_month - 1, CFG.birth_day);
  const el = $('#count');
  if (+today === +target) { el.innerHTML = '<b style="font-size:1.4rem;color:var(--gold)">🎉 आज तुम्हारा दिन है! 🎉</b>'; return; }
  if (target < today) target = new Date(y + 1, CFG.birth_month - 1, CFG.birth_day);
  let s = Math.max(0, Math.floor((target - now) / 1000));
  const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); s %= 60;
  el.innerHTML = [['DAYS', d], ['HRS', h], ['MIN', m], ['SEC', s]].map(([l, v]) => `<div><b>${String(v).padStart(2, '0')}</b><small>${l}</small></div>`).join('');
}
tickCount(); setInterval(tickCount, 1000);

let typing = 0;
function typeInto(el, text) { const id = ++typing; el.textContent = ''; let i = 0;
  (function step() { if (id !== typing) return; el.textContent = text.slice(0, ++i); if (i < text.length) setTimeout(step, reduce ? 0 : 28); })(); }
$('#wishBtn').addEventListener('click', () => { Music.init(); Music.sfx('sparkle'); typeInto($('#wishOut'), randomWish()); pop($('#wishOut')); const r = $('#wishBtn').getBoundingClientRect(); goldDust(r.left + r.width / 2, r.top, 30); });

$$('.bcard').forEach(c => c.addEventListener('click', () => { c.classList.toggle('flip'); Music.init(); Music.sfx('sparkle'); const r = c.getBoundingClientRect(); goldDust(r.left + r.width / 2, r.top + 40, 24); }));

let party = null;
$('#partyBtn').addEventListener('click', e => {
  const b = e.currentTarget;
  if (party) { clearInterval(party); party = null; b.setAttribute('aria-pressed', 'false'); b.textContent = '🎉 Celebration Mode'; document.body.style.filter = ''; return; }
  Music.init(); Music.play(); b.setAttribute('aria-pressed', 'true'); b.textContent = '⏹ Stop Celebration';
  let n = 0; fireworks(); confetti(100);
  party = setInterval(() => { fireworks(); if (++n % 4 === 0) confetti(90); }, 900);
});
const magic = [
  () => { starRain(); return '🌟 सितारों की बारिश!'; },
  () => { for (let i = 0; i < 5; i++) setTimeout(fireworks, i * 250); return '🎆 आतिशबाज़ी का जादू!'; },
  () => { confetti(220); return '🎊 कॉन्फ़ेटी की बौछार!'; },
  () => { Music.sfx('bells'); balloonBurst(); return '🎈 ग़ुब्बारों की बहार!'; },
];
function balloonBurst() { if (!reduce) for (let i = 0; i < 8; i++) spawnBalloon(0); }
$('#magicBtn').addEventListener('click', () => { Music.init(); const msg = pick(magic)(); $('#magicOut').textContent = msg + ' ' + randomWish(); });

/* ---------------- finale ---------------- */
let finRunning = false;
$('#finBtn').addEventListener('click', async () => {
  if (finRunning) return; finRunning = true;
  Music.init(); Music.finale(); $$('.fl').forEach(l => l.classList.remove('in'));
  const L = $$('.fl');
  for (let i = 0; i < L.length; i++) {
    L[i].classList.add('in'); if (G && !reduce) G.fromTo(L[i], { filter: 'blur(10px)' }, { filter: 'blur(0px)', duration: 1.3, clearProps: 'filter' }); fireworks(); if (i === L.length - 1) { for (let k = 0; k < 10; k++) setTimeout(fireworks, k * 260); confetti(260); balloonBurst(); Music.sfx('bells'); }
    await wait(2200);
  }
  for (let k = 0; k < 8; k++) setTimeout(() => { fireworks(); if (k % 3 === 0) confetti(120); }, k * 500);
  finRunning = false;
});

/* ---------------- music dock ---------------- */
const playBtn = $('#playBtn'), muteBtn = $('#muteBtn'), vol = $('#vol'), viz = $('#viz'), vx = viz.getContext('2d'), eq = $$('.eq i');
playBtn.addEventListener('click', () => { Music.init(); Music.toggle(); });
muteBtn.addEventListener('click', () => { Music.init(); Music.mute(); });
vol.addEventListener('input', () => { Music.init(); Music.setVolume(+vol.value); });
Music.onchange(s => {
  playBtn.textContent = s.playing ? '❚❚' : '▶'; playBtn.setAttribute('aria-pressed', s.playing); playBtn.setAttribute('aria-label', s.playing ? 'Pause music' : 'Play music');
  muteBtn.textContent = s.muted ? '🔇' : '🔊'; muteBtn.setAttribute('aria-pressed', s.muted); muteBtn.setAttribute('aria-label', s.muted ? 'Unmute' : 'Mute');
});
(function drawViz() {
  const d = Music.levels(); vx.clearRect(0, 0, 120, 34);
  const bars = 24;
  for (let i = 0; i < bars; i++) {
    const v = d && Music.playing ? d[i + 1] / 255 : 0.06, h = Math.max(2, v * 32);
    const g = vx.createLinearGradient(0, 34, 0, 0); g.addColorStop(0, '#2ea8ff'); g.addColorStop(1, '#f5c542');
    vx.fillStyle = g; vx.fillRect(i * 5, 34 - h, 3, h);
  }
  eq.forEach((b, i) => { b.style.height = (d && Music.playing ? 4 + d[i * 3 + 2] / 255 * 22 : 5) + 'px'; });
  requestAnimationFrame(drawViz);
})();
})();
