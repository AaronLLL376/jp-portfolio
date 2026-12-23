/** 首頁：開場城市一鏡飛入 23 區地圖；其餘區塊為靜態 */
import { $, $$, reduced, mountTokyo, idle, player, track } from './site.js?v=4';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

/* ---------- 各段鏡頭（時間為 24 小時制） ---------- */
const VIEWS = {
  hero: { pos: [12.5, 2.15, 1.2], look: [0, 1.95, 3.4], fov: 32, hour: 5.5, sx: 0.2, sy: -0.12 },
  wards: { pos: [2, 29, 23], look: [0.6, 0, 1.4], fov: 37, hour: 10.5, sx: 0.17, sy: 0.05 },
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

let tokyo = null;

/* ---------- 23 區 ---------- */
const wardsSec = $('.wards'), wardSign = $('.wards .sign'), pin = $('.wards .pin'), range = $('#sun'), sunOut = $('#sun-out');
const wardBtns = $$('.wardlist button');
let ward = -1, hover = -1, userHour = null;
function setWard(i, fromUser) {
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
    if (drag.m > 6) { if (!wardsSec.classList.contains('drag')) { wardsSec.classList.add('drag'); wardsSec.setPointerCapture?.(drag.id); } tokyo.orbitBy(dx * 0.006, e.pointerType === 'mouse' ? dy * 0.004 : 0); render(); }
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
let stops = [], vh = innerHeight;
function measure() {
  vh = innerHeight;
  stops = scenes.map(({ el, id }) => {
    const t = el.getBoundingClientRect().top + scrollY;
    return { id, a: t, b: t };
  });
}
function mix(a, b, t) {
  const o = {}; for (const k of ['fov', 'hour', 'sx', 'sy', 'cut']) o[k] = lerp(a[k] ?? 0, b[k] ?? 0, t);
  o.pos = a.pos.map((v, i) => lerp(v, b.pos[i], t)); o.look = a.look.map((v, i) => lerp(v, b.look[i], t)); o.follow = t > 0.5 ? b.follow : a.follow;
  return o;
}
let here = 'hero';
function sync() {
  const y = scrollY, [H, W] = stops;
  let t = clamp((y - H.a) / (W.a - H.a || 1));
  here = t > 0.5 ? 'wards' : 'hero';
  const inWards = Math.abs(y - W.a) < vh * 0.5;
  if (!inWards && userHour != null) { userHour = null; range.value = VIEWS.wards.hour; }
  const hour = userHour ?? lerp(VIEWS.hero.hour, VIEWS.wards.hour, ease(t));
  wardsSec.classList.toggle('dark', inWards && (hour > 17.9 || hour < 4.8));
  const hm = Math.round((userHour ?? VIEWS.wards.hour) * 12) * 5; sunOut.textContent = `${Math.floor(hm / 60)}:${String(hm % 60).padStart(2, '0')}`;
  if (!tokyo) { poster(here); return; }
  if (reduced) t = t > 0.5 ? 1 : 0;
  tokyo.setView({ ...mix(VIEWS.hero, VIEWS.wards, ease(t)), hour });
  if (!inWards) { tokyo.resetOrbit(); if (tokyo.ward >= 0) tokyo.setWard(-1); } else if (tokyo.ward !== ward) tokyo.setWard(ward);
  covered = wardsSec.getBoundingClientRect().bottom <= 0;
  run();
}
let covered = false, painted = '';
/* 無 WebGL：以預先算繪的畫面代替 */
let fallback = false;
function poster(id) { if (!fallback || id === painted) return; painted = id; $('.stage').style.backgroundImage = `url(assets/img/scene-${id}.webp)`; }

function run() { if (!tokyo || reduced) { if (tokyo) render(); return; } covered || document.hidden ? tokyo.stop() : tokyo.start(); }
function render() { if (tokyo && !tokyo.running) { tokyo.render(); after(); } }
function after() {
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
  k.onFrame = after;
  measure(); sync(); k.snap(); k.render(); after();
  stage.classList.add('live');
});
document.readyState === 'complete' ? boot() : addEventListener('load', boot);
new ResizeObserver(() => { measure(); }).observe($('main'));
window.__ctss = { get tokyo() { return tokyo; } };
