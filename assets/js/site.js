/** 全站共用：頁首、時鐘、進場、表單、事件追蹤、內頁 3D 主視覺 */
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const lowPower = matchMedia('(max-width: 820px)').matches || (navigator.hardwareConcurrency || 8) <= 4 || !!navigator.connection?.saveData;
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const track = (category, action, label) => { if (typeof window.gtag === 'function') window.gtag('event', action, { event_category: category, event_label: label }); };

/* 車站時鐘 */
const hh = $('.clock .hh'), mm = $('.clock .mm'), tx = $('.clock span');
let shown = '';
export function setClock(h) {
  if (!hh) return;
  const m = Math.round(h * 12) * 5, H = Math.floor(m / 60) % 24, M = m % 60;
  hh.setAttribute('transform', `rotate(${(h % 12) * 30} 50 50)`);
  mm.setAttribute('transform', `rotate(${(h % 1) * 360} 50 50)`);
  const t = `${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}`;
  if (t !== shown) tx.textContent = shown = t;
}

/* 選單 */
const burger = $('.burger'), nav = $('.top nav'), has = $('.top .has'), hasBtn = $('.top .has > button');
const drop = (o) => { has.classList.toggle('open', o); hasBtn.setAttribute('aria-expanded', o); };
const menu = (o) => { nav.classList.toggle('open', o); document.documentElement.classList.toggle('menu-open', o); burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? '關閉選單' : '開啟選單'); };
burger?.addEventListener('click', () => menu(!nav.classList.contains('open')));
nav?.addEventListener('click', (e) => { if (e.target.closest('a')) { menu(false); drop(false); } });
if (has) {
  hasBtn.addEventListener('click', () => drop(!has.classList.contains('open')));
  has.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !nav.classList.contains('open')) drop(true); });
  has.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') drop(false); });
  has.addEventListener('focusout', (e) => { if (!has.contains(e.relatedTarget)) drop(false); });
  document.addEventListener('pointerdown', (e) => { if (!has.contains(e.target)) drop(false); });
}
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (has?.classList.contains('open')) { drop(false); hasBtn.focus(); } else if (nav?.classList.contains('open')) { menu(false); burger.focus(); }
});
/* 目前看到哪一段 */
const spy = $$('.top nav a[href^="#"]').map((a) => ({ a, el: $(a.getAttribute('href')) })).filter((s) => s.el);
const prep = $('#prepare');
function spyNav() {
  if (!spy.length) return;
  const at = innerHeight * 0.4; let cur = null, best = -1e9;
  for (const s of [...spy, { a: hasBtn, el: prep }, { a: null, el: $('#daily') }, { a: null, el: $('#contact') }]) { const t = s.el?.getBoundingClientRect().top; if (t <= at && t > best) { best = t; cur = s; } }
  const on = cur && cur.el.id === 'daily' ? spy.find((s) => s.el.id === 'services').a : cur?.a;
  spy.forEach((s) => (s.a === on ? s.a.setAttribute('aria-current', 'true') : s.a.removeAttribute('aria-current')));
  hasBtn.classList.toggle('cur', on === hasBtn);
}
addEventListener('scroll', spyNav, { passive: true });
spyNav();

/* 進場 */
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.25 });
$$('[data-in]').forEach((e) => io.observe(e));

/* 依目前落在頁首下方的區塊切換深淺（供 3D 區塊的文字使用） */
const secs = $$('[data-tone-sec]');
export function headerTone() {
  let cur = secs[0];
  for (const s of secs) if (s.getBoundingClientRect().top <= 38) cur = s;
  if (cur) document.body.dataset.tone = cur.dataset.toneNow || cur.dataset.toneSec;
}
addEventListener('scroll', headerTone, { passive: true });
headerTone();

/* 表單（Formspree） */
$$('form[data-ajax]').forEach((form) => {
  const st = $('.status', form), btn = $('button[type=submit]', form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    btn.disabled = true; st.className = 'status'; st.textContent = '傳送中…';
    try {
      const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error(r.status);
      form.reset(); form.dispatchEvent(new Event('change'));
      st.className = 'status good'; st.textContent = '已送出，我們會盡快與你聯絡。';
      track('Contact', 'submit', 'contact_form');
    } catch {
      st.className = 'status bad'; st.textContent = '沒有送出成功。請再試一次，或直接寄信到 aaron.liao@ctss.co.jp。';
    } finally { btn.disabled = false; }
  });
});

/* 播放器：一次只播一段 */
let playing = null;
export function player(btn, src, onTime) {
  const a = new Audio(); a.preload = 'none';
  const icon = (p) => { $('path', btn).setAttribute('d', p ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l13 8-13 8z'); btn.setAttribute('aria-pressed', p); };
  a.addEventListener('play', () => icon(true));
  a.addEventListener('pause', () => icon(false));
  a.addEventListener('ended', () => { icon(false); onTime?.(0); });
  const tick = () => { if (!a.paused) { onTime?.(a.currentTime / (a.duration || 1)); requestAnimationFrame(tick); } };
  a.addEventListener('playing', tick);
  btn.addEventListener('click', () => {
    if (!a.src) a.src = src;
    if (a.paused) { if (playing && playing !== a) { playing.pause(); playing.currentTime = 0; } playing = a; a.play().catch(() => btn.setAttribute('title', '音檔載入失敗')); } else a.pause();
  });
}

/* 事件追蹤 */
document.addEventListener('click', (e) => { const t = e.target.closest('[data-track]'); if (t) { const [c, a, l] = t.dataset.track.split('|'); track(c, a, l || t.textContent.trim()); } });
$$('details').forEach((d) => d.addEventListener('toggle', () => { if (d.open) track(d.dataset.kind || 'FAQ', 'toggle', $('summary', d).textContent.trim().slice(0, 60)); }));

const y = $('#year'); if (y) y.textContent = new Date().getFullYear();

/* 3D 載入 */
export const hasGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
export async function mountTokyo(stage, opts = {}) {
  if (!hasGL()) return null;
  try {
    const { createTokyo } = await import('./tokyo.js');
    const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true'); stage.append(canvas);
    const k = createTokyo(canvas, { low: lowPower, still: reduced, ...opts });
    k.onLost = () => stage.classList.remove('live');
    return k;
  } catch (err) { console.warn('3D 場景無法載入，改用靜態畫面', err); stage.querySelector('canvas')?.remove(); return null; }
}
export const idle = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1200 }) : setTimeout(f, 200));

/* 內頁主視覺 */
const SUB = {
  culture: { pos: [6.4, 1.7, 3.2], look: [1.8, 0.85, 0.4], fov: 40, hour: 9.5, sx: 0.16 },
  interview: { pos: [-1.2, 1.8, 5.2], look: [-3.6, 0.95, 0.2], fov: 38, hour: 17.3, sx: 0.16 },
  resume: { pos: [10.4, 2.4, -6.4], look: [4.6, 1.5, -1.6], fov: 40, hour: 6.6, sx: 0.14 },
};
const sub = $('.sub-hero[data-view]');
if (sub) {
  const v = SUB[sub.dataset.view]; setClock(v.hour);
  const go = () => idle(async () => {
    const stage = $('.stage', sub), k = await mountTokyo(stage);
    if (!k) return;
    let t = 0; k.setView(v); k.snap(); k.render();
    k.onFrame = (dt) => { t += dt; const a = Math.sin(t * 0.09) * 0.16, dx = v.pos[0] - v.look[0], dz = v.pos[2] - v.look[2]; k.setView({ ...v, pos: [v.look[0] + dx * Math.cos(a) - dz * Math.sin(a), v.pos[1], v.look[2] + dx * Math.sin(a) + dz * Math.cos(a)] }); };
    stage.classList.add('live');
    new ResizeObserver(() => k.resize()).observe(stage);
    if (!reduced) {
      let vis = true; const sync = () => (vis && !document.hidden ? k.start() : k.stop());
      new IntersectionObserver(([e]) => { vis = e.isIntersecting; sync(); }).observe(sub);
      document.addEventListener('visibilitychange', sync); sync();
    }
  });
  document.readyState === 'complete' ? go() : addEventListener('load', go);
}
