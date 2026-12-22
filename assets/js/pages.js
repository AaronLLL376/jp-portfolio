/** 內頁互動 */
import { $, $$, player, track } from './site.js';

/* 音檔列 */
$$('.play[data-src]').forEach((b) => {
  const bar = $('.prog i', b.parentElement);
  player(b, b.dataset.src, (p) => { bar.style.transform = `scaleX(${p})`; });
  b.addEventListener('click', () => track('Interview', 'play', b.dataset.src));
});
const ro = $('#romaji');
ro?.addEventListener('change', () => document.body.classList.toggle('show-romaji', ro.checked));

/* 分頁 */
$$('[role=tablist]').forEach((l) => {
  const ts = $$('[role=tab]', l);
  const pick = (t) => ts.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
  ts.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = ts[(i + d + ts.length) % ts.length]; pick(n); n.focus(); } });
  });
});

/* 工程階段 */
const sb = $$('.sdlc button');
sb.forEach((b) => b.addEventListener('click', () => { sb.forEach((x) => x.setAttribute('aria-pressed', x === b)); $('.sdlc .out').textContent = b.dataset.d; }));

/* 術語搜尋 */
const q = $('#q');
q?.addEventListener('input', () => {
  const k = q.value.trim().toLowerCase(); let n = 0;
  $$('.gloss > div').forEach((d) => { const ok = d.textContent.toLowerCase().includes(k); d.hidden = !ok; n += ok; });
  $('.none').hidden = n > 0;
});

/* 申請表：依服務顯示欄位，未選的欄位不送出 */
const f = $('#apply');
if (f) {
  const upd = () => {
    const v = $('input[name=service_type]:checked', f)?.value;
    $$('.grp', f).forEach((g) => { const on = g.dataset.for === v; g.hidden = !on; $$('input, select', g).forEach((i) => { i.disabled = !on; if ('req' in i.dataset) i.required = on; }); });
  };
  f.addEventListener('change', upd); upd();
  $$('[data-pick]').forEach((a) => a.addEventListener('click', () => { $(`input[value=${a.dataset.pick}]`, f).checked = true; upd(); }));
}
