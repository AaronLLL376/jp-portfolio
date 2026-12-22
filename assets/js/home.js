/** 首頁：捲動 = 東京的一天 */
import { $, $$, reduced, setClock, headerTone, mountTokyo, idle, player, track } from './site.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

/* ---------- 各段鏡頭（時間為 24 小時制） ---------- */
const VIEWS = {
  hero: { pos: [12.5, 2.15, 1.2], look: [0, 1.95, 3.4], fov: 32, hour: 5.5, sx: 0.2, sy: -0.12 },
  direct: { pos: [-3, 5.2, 13], look: [0.6, 0.2, -1], fov: 34, hour: 8.5, sy: 0.12 },
  wards: { pos: [2, 29, 23], look: [0.6, 0, 1.4], fov: 37, hour: 10.5, sx: 0.17, sy: 0.05 },
  work: { pos: [6, 1.9, 9.5], look: [0.4, 1.85, 1], fov: 36, hour: 18.4, sx: 0.2, sy: -0.14 },
  contact: { pos: [9.6, 1.5, 2.4], look: [2.5, 2.2, 0.6], fov: 38, hour: 22.5, sy: -0.08 },
};
const FLIGHT = [[-60, 7, 34], [-24, 9, 20], [-6, 6.5, 17], [3.6, 0.2, 15.6]];

const WARDS = [
  ['ちよだく', '東京站・丸之內，企業總部林立'], ['ちゅうおうく', '日本橋、銀座，金融與商社'], ['みなとく', '六本木、虎之門，外商與科技總部'],
  ['しんじゅくく', '西新宿超高層辦公街'], ['ぶんきょうく', '後樂園、本鄉，大學與研究'], ['たいとうく', '上野、淺草，老街與美術館'],
  ['すみだく', '晴空塔腳下'], ['こうとうく', '豐洲、臨海，水岸辦公區'], ['しながわく', '大崎、五反田，新創聚落'],
  ['めぐろく', '中目黑，河岸與咖啡'], ['おおたく', '羽田機場、蒲田，製造業據點'], ['せたがやく', '二子玉川，大型住宅區'],
  ['しぶやく', '澀谷，網路公司聚集地'], ['なかのく', '中野，新宿的隔壁站'], ['すぎなみく', '高圓寺、荻窪，中央線生活圈'],
  ['としまく', '池袋，北側的轉運中心'], ['きたく', '赤羽，通勤方便的老街'], ['あらかわく', '日暮里，直通成田機場'],
  ['いたばしく', '板橋，商店街與住宅'], ['ねりまく', '練馬，動畫公司的故鄉'], ['あだちく', '北千住，五線交會'],
  ['かつしかく', '柴又、龜有，下町風景'], ['えどがわく', '葛西臨海公園，靠海生活'],
];

const STEPS = [
  { n: '投遞履歷', j: '履歴書提出', d: '3 個工作天內回覆初審' },
  { n: '線上技術面', j: 'オンライン面接', d: '視訊進行，含筆試或 Live Coding' },
  { n: '部長面接', j: '部長面接', d: '聊專案、角色與技術判斷' },
  { n: '社長面接', j: '社長面接', d: '面試階段通常 2–4 週走完' },
  { n: '簽證辦理', j: 'ビザ申請', d: '由 CTSS 申請，協助備妥文件' },
  { n: '到任', j: '入社', d: '全程約 8–12 週，抵達東京' },
];

let tokyo = null;

/* ---------- 站名標 ---------- */
const lineSign = $('.line .sign'), stopLinks = $$('.stops a'), stopsEl = $('.stops');
let step = -1;
function setStep(i) {
  if (i === step) return;
  step = i;
  const s = STEPS[i];
  $('.main', lineSign).innerHTML = `<div class="flip"><b>${s.n}</b><span lang="ja">${s.j}</span></div>`;
  $('.ends', lineSign).innerHTML = `<span>${i ? '◀ ' + STEPS[i - 1].n : ''}</span><span>${i < 5 ? STEPS[i + 1].n + ' ▶' : '終點・東京'}</span>`;
  $('.note', lineSign).textContent = s.d;
  stopLinks.forEach((a, k) => { a.classList.toggle('done', k < i); k === i ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'); });
}
const lineSec = $('.line');
stopLinks.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); const r = lineSec.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + ((r.height - innerHeight) * i) / 5, behavior: reduced ? 'auto' : 'smooth' }); }));

/* ---------- 23 區 ---------- */
const wardsSec = $('.wards'), wardSign = $('.wards .sign'), pin = $('.wards .pin'), range = $('#sun'), sunOut = $('#sun-out');
const wardBtns = $$('.wardlist button');
let ward = -1, hover = -1, userHour = null, touring = !reduced, tourT = 0;
const TOUR = [0, 3, 12, 2, 7, 8, 15, 6];
function setWard(i, fromUser) {
  if (fromUser) touring = false;
  if (i === ward) return;
  ward = i;
  tokyo?.setWard(i);
  wardBtns.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  const [kana, note] = WARDS[i];
  $('.main', wardSign).innerHTML = `<div class="flip"><b>${wardBtns[i].dataset.name}</b><span lang="ja">${kana}</span></div>`;
  $('.note', wardSign).textContent = note;
  if (fromUser) {
    const l = $('.wardlist'); if (l.scrollWidth > l.clientWidth) l.scrollTo({ left: wardBtns[i].offsetLeft - l.clientWidth / 2 + 30, behavior: reduced ? 'auto' : 'smooth' });
    track('Wards', 'select', wardBtns[i].dataset.name); render();
  }
}
wardBtns.forEach((b, i) => b.addEventListener('click', () => setWard(i, true)));
range.addEventListener('input', () => { userHour = +range.value; sync(); render(); });

let drag = null;
const ndc = (e) => { const c = $('.stage'); return [(e.clientX / c.clientWidth) * 2 - 1, 1 - (e.clientY / c.clientHeight) * 2]; };
const onUI = (e) => e.target.closest('.sign, .wardlist, .sun');
wardsSec.addEventListener('pointerdown', (e) => { if (!tokyo || onUI(e)) return; drag = { x: e.clientX, y: e.clientY, m: 0, id: e.pointerId }; });
wardsSec.addEventListener('pointermove', (e) => {
  if (!tokyo) return;
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m += Math.abs(dx) + Math.abs(dy);
    if (drag.m > 6) { if (!wardsSec.classList.contains('drag')) { wardsSec.classList.add('drag'); wardsSec.setPointerCapture?.(drag.id); } tokyo.orbitBy(dx * 0.006, e.pointerType === 'mouse' ? dy * 0.004 : 0); touring = false; render(); }
    drag.x = e.clientX; drag.y = e.clientY; return;
  }
  if (e.pointerType !== 'mouse') return;
  const h = onUI(e) ? -1 : tokyo.pick(...ndc(e));
  if (h !== hover) { hover = h; wardsSec.classList.toggle('hit', h >= 0); if (h >= 0) pin.textContent = wardBtns[h].dataset.name; }
});
const drop = (e) => { if (drag && drag.m <= 6 && e.type === 'pointerup') { const h = tokyo.pick(...ndc(e)); if (h >= 0) setWard(h, true); } drag = null; wardsSec.classList.remove('drag'); };
wardsSec.addEventListener('pointerup', drop);
wardsSec.addEventListener('pointercancel', drop);
wardsSec.addEventListener('pointerleave', () => { hover = -1; });

/* ---------- 捲動 → 鏡頭 ---------- */
const scenes = $$('[data-scene]').map((el) => ({ el, id: el.dataset.scene }));
const solids = $$('.solid-sec');
let stops = [], vh = innerHeight;
function measure() {
  vh = innerHeight;
  stops = scenes.map(({ el, id }) => {
    const r = el.getBoundingClientRect(), t = r.top + scrollY;
    const end = t + Math.max(0, r.height - vh);
    return { id, a: t, b: id === 'line' ? end : id === 'hero' ? t : Math.max(t, end - vh * 0.1) };
  });
}
/** 第 p (0–1) 段時的列車位置與鏡頭；到站時停留 */
function lineAt(p) {
  const x = clamp(p) * 5, i = Math.min(4, Math.floor(x)), f = ease(clamp((x - i - 0.22) / 0.56));
  const u = tokyo ? lerp(tokyo.stopU[i], tokyo.stopU[i + 1], f) : 0;
  return { x: i + f, near: Math.round(i + f), u };
}
function viewOf(id, y, s) {
  if (id !== 'line') return VIEWS[id];
  const p = clamp((y - s.a) / (s.b - s.a || 1)), l = lineAt(p);
  return { ...tokyo.trainView(l.u), fov: 38, hour: lerp(14.8, 17.3, p), cut: 1, follow: true, sy: 0.04, sx: 0.08, train: l.u };
}
function mix(a, b, t) {
  const o = {}; for (const k of ['fov', 'hour', 'sx', 'sy', 'cut']) o[k] = lerp(a[k] ?? 0, b[k] ?? 0, t);
  o.pos = a.pos.map((v, i) => lerp(v, b.pos[i], t)); o.look = a.look.map((v, i) => lerp(v, b.look[i], t)); o.follow = t > 0.5 ? b.follow : a.follow;
  return o;
}
let here = 'hero', hourNow = 5.5;
function sync() {
  const y = scrollY;
  const L = stops.find((s) => s.id === 'line'), lp = clamp((y - L.a) / (L.b - L.a || 1)), la = lineAt(lp);
  setStep(la.near); stopsEl.style.setProperty('--p', la.x / 5);

  let i = 0; while (i < stops.length - 1 && y >= stops[i + 1].a) i++;
  const s = stops[i], n = stops[i + 1];
  let t = n && y > s.b ? clamp((y - s.b) / (n.a - s.b || 1)) : 0;
  here = t > 0.5 ? n.id : s.id;
  const inWards = here === 'wards' && Math.abs(y - stops.find((q) => q.id === 'wards').a) < vh * 0.5;
  if (!inWards && userHour != null) { userHour = null; range.value = VIEWS.wards.hour; }

  let hr = (id, q) => (id === 'line' ? lerp(14.8, 17.3, lp) : VIEWS[id].hour);
  hourNow = lerp(hr(s.id), n ? hr(n.id) : hr(s.id), ease(t));
  if (userHour != null) hourNow = userHour;
  const dark = inWards && (hourNow > 17.9 || hourNow < 4.8);
  wardsSec.classList.toggle('dark', dark);
  wardsSec.dataset.toneNow = dark ? 'night' : 'day';
  const hm = Math.round((userHour ?? VIEWS.wards.hour) * 12) * 5; sunOut.textContent = `${Math.floor(hm / 60)}:${String(hm % 60).padStart(2, '0')}`;
  headerTone();

  if (!tokyo) { setClock(hourNow); $('.stage').dataset.at = here; poster(here); return; }
  if (reduced) t = t > 0.5 ? 1 : 0;
  const A = viewOf(s.id, y, s), v = t > 0 ? mix(A, viewOf(n.id, y, n), ease(t)) : { ...A };
  v.hour = hourNow;
  tokyo.setView(v);
  tokyo.setTrain(here === 'line' || (n && n.id === 'line') || s.id === 'line' ? la.u : null);
  if (!inWards) { tokyo.resetOrbit(); if (tokyo.ward >= 0) tokyo.setWard(-1); } else if (ward >= 0 && tokyo.ward !== ward) tokyo.setWard(ward);
  covered = solids.some((e) => { const r = e.getBoundingClientRect(); return r.top <= 0 && r.bottom >= vh; });
  run();
  if (!tokyo.running) setClock(hourNow);
}
let covered = false, painted = '';
/* 無 WebGL：以預先算繪的畫面代替 */
let fallback = false;
function poster(id) { if (!fallback || id === painted) return; painted = id; $('.stage').style.backgroundImage = `url(assets/img/scene-${id}.webp)`; }

function run() { if (!tokyo || reduced) { if (tokyo) render(); return; } covered || document.hidden ? tokyo.stop() : tokyo.start(); }
function render() { if (tokyo && !tokyo.running) { tokyo.render(); after(); } }
function after() {
  setClock(tokyo.hour);
  const i = hover >= 0 ? hover : -1;
  pin.classList.toggle('on', i >= 0 && here === 'wards');
  if (i >= 0) { const r = wardsSec.getBoundingClientRect(), [x, y] = tokyo.project(i); pin.style.transform = `translate(${x - r.left}px, ${y - r.top}px) translate(-50%, calc(-100% - 26px))`; }
}

let queued = false;
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; sync(); }); } }, { passive: true });
let lastW = innerWidth;
addEventListener('resize', () => { measure(); if (innerWidth !== lastW || !('ontouchstart' in window)) { lastW = innerWidth; tokyo?.resize(); } sync(); });
document.addEventListener('visibilitychange', () => run());
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && tokyo && !reduced) tokyo.parallax((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }, { passive: true });

/* ---------- 面試音檔試聽 ---------- */
const wave = $('.wave');
wave.innerHTML = Array.from({ length: 44 }, (_, i) => `<i style="--v:${Math.round(18 + 82 * Math.abs(Math.sin(i * 0.53) * Math.cos(i * 0.21 + 0.6)))}"></i>`).join('');
player($('.say .play'), 'interview/q-strength.wav', (p) => [...wave.children].forEach((b, i) => b.classList.toggle('on', p > 0 && i / 44 <= p)));

/* ---------- 高度專門職積分試算（技術類，五個基本項目） ---------- */
const calc = $('#hsp');
if (calc) {
  const v = (n) => +$(`[name=${n}]`, calc).value, svcs = $$('.svc');
  const pay = (y, age) => { const t = [[1000, 40, 99], [900, 35, 99], [800, 30, 99], [700, 25, 39], [600, 20, 39], [500, 15, 34], [400, 10, 29]]; return t.find(([m, , a]) => y >= m && age <= a)?.[1] ?? 0; };
  const upd = () => {
    const age = v('age'), y = v('income');
    const parts = { age: age <= 29 ? 15 : age <= 34 ? 10 : age <= 39 ? 5 : 0, edu: v('edu'), exp: v('exp'), income: pay(y, age), jp: v('jp') };
    const sum = Object.values(parts).reduce((a, b) => a + b, 0);
    for (const k in parts) $(`[data-pt=${k}]`, calc).textContent = `+${parts[k]}`;
    $('#income-out').textContent = `${y} 萬日圓`;
    $('.sum b', calc).textContent = sum;
    $('.meter i', calc).style.width = `${Math.min(100, sum)}%`;
    const row = sum >= 80 ? 0 : sum >= 70 ? 1 : 2;
    $('.verdict', calc).innerHTML = row === 2 ? `<strong>原則 10 年</strong>再 ${70 - sum} 分，就能縮短到約 3 年。` : row ? `<strong>約 3 年</strong>再 ${80 - sum} 分，就能縮短到約 1 年。` : '<strong>約 1 年</strong>已達 80 分以上的最快路線。';
    svcs.forEach((s, i) => s.classList.toggle('me', i === row));
  };
  calc.addEventListener('input', upd); upd();
  calc.addEventListener('change', () => track('Visa', 'hsp_calc', $('.sum b', calc).textContent));
}

/* ---------- 合作連結：預選表單主旨 ---------- */
$$('[data-pick]').forEach((l) => l.addEventListener('click', () => { $(`input[name=subject][value=${l.dataset.pick}]`).checked = true; }));

/* ---------- 啟動 ---------- */
setWard(0);
measure(); sync();
document.fonts?.ready.then(() => { measure(); sync(); });
const boot = () => idle(async () => {
  const stage = $('.stage'), k = await mountTokyo(stage, { planeStart: 0.16 });
  if (!k) { fallback = true; sync(); return; }
  k.setFlight(FLIGHT, 1.25);
  tokyo = k;
  k.onFrame = (dt) => {
    if (touring && here === 'wards') { tourT += dt; if (tourT > 2.6) { tourT = 0; setWard(TOUR[(TOUR.indexOf(ward) + 1) % TOUR.length]); } }
    after();
  };
  measure(); sync(); k.snap(); k.render(); after();
  stage.classList.add('live');
});
document.readyState === 'complete' ? boot() : addEventListener('load', boot);
new ResizeObserver(() => { measure(); }).observe($('main'));
window.__ctss = { get tokyo() { return tokyo; } };
