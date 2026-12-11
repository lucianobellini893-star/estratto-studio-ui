/* PDF colours chosen by the user, shared by every PDF (trade statement, account statement, transfer, withdrawal):
   - strip: background of the table header strips (header text turns white on dark strips);
   - title: colour of section titles and accents (was always blue).
   One setting per user, stored in this browser. A pipette lets you pick a colour anywhere on screen, e.g. from the logo. */
(() => {
 'use strict';
 const KEY = 'estratto-pdf-style.v1';
 const DEF = { strip: '#E8ECF9', title: '#1F4FD1' };
 const PRESETS = {
  strip: [['#E8ECF9', 'Голубой'], ['#EEF0F3', 'Серый'], ['#E3F4EC', 'Мятный'], ['#F6EEDF', 'Бежевый'], ['#FBE9EC', 'Розовый'], ['#EEE8FB', 'Сиреневый'], ['#1F4FD1', 'Синий'], ['#0B0D12', 'Чёрный']],
  title: [['#1F4FD1', 'Синий'], ['#0B2A6F', 'Тёмно-синий'], ['#0B0D12', 'Чёрный'], ['#3A3F4B', 'Графит'], ['#1E7F4F', 'Зелёный'], ['#8B1E2D', 'Бордовый'], ['#5B3CC4', 'Фиолетовый'], ['#C2410C', 'Оранжевый']]
 };
 const LABEL = { strip: 'Полоски таблиц', title: 'Текст заголовков' };
 const valid = v => /^#[0-9a-f]{6}$/i.test(String(v || ''));
 function read() {
  let v = {}; try { v = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (_) {}
  return { strip: valid(v.strip) ? v.strip.toUpperCase() : DEF.strip, title: valid(v.title) ? v.title.toUpperCase() : DEF.title };
 }
 let cur = read();
 function luminance(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4));
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
 }
 const ink = () => luminance(cur.strip) < .35 ? '#FFFFFF' : '#3A3F4B';
 function set(kind, hex) {
  if (!valid(hex) || !DEF[kind]) return;
  cur[kind] = hex.toUpperCase();
  try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch (_) {}
  document.dispatchEvent(new CustomEvent('estratto:pdfstyle', { detail: { ...cur } }));
 }
 window.EstrattoPdfStyle = { strip: () => cur.strip, title: () => cur.title, ink, set, DEFAULTS: DEF };

 // ---------- control on each PDF page ----------
 const PAGES = ['page-editor', 'page-account', 'page-transfer', 'page-withdrawal'];
 const canPipette = 'EyeDropper' in window;
 const PIPETTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/></svg>';
 let pipetting = false;
 // Every PDF page listens for 'estratto:pdfstyle' and rebuilds its preview right away.
 function section(kind) {
  return '<div class="strip-sec" data-kind="' + kind + '"><div class="strip-title">' + LABEL[kind] + '</div><div class="strip-grid">' +
   PRESETS[kind].map(([c, n]) => '<button type="button" class="strip-opt" data-color="' + c + '" title="' + n + '"><i style="background:' + c + '"></i><span>' + n + '</span></button>').join('') +
   '</div><div class="strip-foot"><label class="strip-own"><input type="color" aria-label="Свой цвет: ' + LABEL[kind] + '"><span>Свой цвет</span></label>' +
   (canPipette ? '<button type="button" class="strip-pip" title="Взять цвет с экрана, например с логотипа">' + PIPETTE + 'Пипетка</button>' : '') +
   '<button type="button" class="strip-reset">Как было</button></div></div>';
 }
 function build(page) {
  const heading = page.querySelector('.editor-heading'); if (!heading || heading.querySelector('.strip-ctl')) return;
  const box = document.createElement('div'); box.className = 'strip-ctl';
  box.innerHTML = '<button type="button" class="strip-btn" aria-haspopup="true" aria-expanded="false"><b class="strip-sw-text">Aa</b><i class="strip-sw strip-sw-strip"></i>Цвета PDF<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg></button>' +
   '<div class="strip-pop" hidden>' + section('title') + section('strip') + (canPipette ? '<p class="strip-hint">Пипетка: нажмите её и кликните по логотипу в превью — цвет возьмётся точно как в логотипе.</p>' : '<p class="strip-hint">Пипетка есть в Chrome и Edge. Здесь цвет можно выбрать через «Свой цвет».</p>') + '</div>';
  let actions = heading.querySelector('.heading-actions');
  if (!actions) {
   actions = document.createElement('div'); actions.className = 'heading-actions';
   const back = heading.querySelector('.back-overview');
   heading.append(actions);
   if (back) actions.append(back);
  }
  actions.prepend(box);
  const btn = box.querySelector('.strip-btn'), pop = box.querySelector('.strip-pop');
  const close = () => { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', e => { e.stopPropagation(); pop.hidden = !pop.hidden; btn.setAttribute('aria-expanded', String(!pop.hidden)); });
  document.addEventListener('click', e => { if (!box.contains(e.target) && !pipetting) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden && !pipetting) { close(); btn.focus(); } });
  for (const sec of box.querySelectorAll('.strip-sec')) {
   const kind = sec.dataset.kind, apply = c => set(kind, c);
   sec.querySelectorAll('[data-color]').forEach(b => b.addEventListener('click', () => apply(b.dataset.color)));
   sec.querySelector('input[type=color]').addEventListener('input', e => apply(e.target.value));
   sec.querySelector('.strip-reset').addEventListener('click', () => apply(DEF[kind]));
   const pip = sec.querySelector('.strip-pip');
   if (pip) pip.addEventListener('click', async () => {
    pipetting = true;
    try { const r = await new window.EyeDropper().open(); if (r && valid(r.sRGBHex)) apply(r.sRGBHex); }
    catch (_) { /* cancelled with Esc */ }
    setTimeout(() => { pipetting = false; }, 0);
   });
  }
 }
 function paint() {
  for (const box of document.querySelectorAll('.strip-ctl')) {
   box.querySelector('.strip-sw-strip').style.background = cur.strip;
   box.querySelector('.strip-sw-text').style.color = cur.title;
   for (const sec of box.querySelectorAll('.strip-sec')) {
    const kind = sec.dataset.kind;
    sec.querySelector('input[type=color]').value = cur[kind].toLowerCase();
    sec.querySelectorAll('[data-color]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.color === cur[kind])));
   }
  }
 }
 function init() { for (const id of PAGES) { const p = document.getElementById(id); if (p) build(p); } paint(); }
 document.addEventListener('estratto:pdfstyle', paint);
 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
