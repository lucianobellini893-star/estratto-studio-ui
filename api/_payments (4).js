// "Учёт платежей" — admin-only UI served inside the protected panel. Not a route (underscore prefix).
'use strict';

const CSS = `
.bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:18px 0 14px}
.bar h2{margin:0;font-size:20px;font-weight:500;letter-spacing:-.02em}
.bar.head{align-items:flex-end;margin:6px 0 18px}.bar.head h1{margin:0;font-size:clamp(32px,3vw,42px);font-weight:400;letter-spacing:-.035em;line-height:1.15}.bar.head .sub{margin:6px 0 0;color:var(--muted);font-size:13px}.bar .sp{flex:1}
.search{min-height:40px;width:220px;padding:8px 14px;border:1px solid var(--line);border-radius:999px;background:#fff;font:400 13px Inter,sans-serif}
.search:focus{outline:2px solid var(--blue);outline-offset:1px}
.period{min-height:40px;padding:8px 36px 8px 16px;border:1px solid var(--line);border-radius:999px;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238A93A3' stroke-width='2.2' stroke-linecap='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 14px center;color:var(--ink);font:500 13px Inter,sans-serif;appearance:none;-webkit-appearance:none;cursor:pointer}
.period:focus-visible{outline:2px solid var(--blue);outline-offset:1px}
.stat.total{background:var(--blue);color:#fff}.stat.total .l,.stat.total .n small,.stat.total .cur span{color:#dbe3ff}.stat.total .d-all{background:#fff}
.agent-total{display:grid;grid-template-columns:1fr;margin-top:16px;padding:14px 16px;border-radius:14px;background:var(--soft)}
.agent-total .l{color:var(--blue);font-size:12px;font-weight:600}.agent-total b{margin-top:4px;font-size:24px;font-weight:500;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.agent-total b.usd{margin-top:0;font-size:16px;color:var(--ink2)}.agent-total small{margin-top:4px;color:var(--muted);font-size:12px}
.pill.small{min-height:38px;padding:8px 14px;font-size:13px}.pill.ghost{background:#fff}
.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.stat{padding:16px 18px;border-radius:18px;background:#fff}
.stat .l{display:flex;align-items:center;gap:7px;color:var(--muted);font-size:12.5px}
.dot{width:8px;height:8px;border-radius:50%;flex:none}.d-cr{background:#1e9d5b}.d-se{background:var(--blue)}.d-ca{background:#d8323c}.d-all{background:#0b0d12}
.stat .n{margin-top:6px;font-size:28px;font-weight:400;letter-spacing:-.03em;line-height:1.15}.stat .n small{margin-left:6px;color:var(--muted);font-size:13px;letter-spacing:0}
.cur{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;margin-top:10px;font-variant-numeric:tabular-nums}
.cur span{color:var(--muted);font-size:12px}.cur b{font-weight:500;font-size:13.5px;text-align:right}
.tablewrap{margin-top:14px;border-radius:20px;background:#fff;overflow:auto}
table{width:100%;border-collapse:collapse;min-width:760px}
th{padding:12px 16px;background:#f7f8fa;color:var(--muted);font-size:11.5px;font-weight:500;text-align:left;white-space:nowrap}
td{padding:11px 16px;border-top:1px solid #eef0f3;vertical-align:middle}
td.num{text-align:right;font-variant-numeric:tabular-nums;font-weight:500;white-space:nowrap}th.num{text-align:right}
td.client{font-weight:500}td.num small.of{display:block;color:var(--muted);font-size:11px;font-weight:400}td.date{color:var(--ink2);white-space:nowrap;font-variant-numeric:tabular-nums}
.chip{display:inline-block;margin:2px 4px 2px 0;padding:3px 9px;border-radius:999px;background:#f1f3f6;color:#2a2e36;font-size:12px;white-space:nowrap}
.chip.none{background:#fff4de;color:#9a6200}
.st{min-height:32px;padding:5px 30px 5px 12px;border:0;border-radius:999px;font:600 12.5px Inter,sans-serif;appearance:none;-webkit-appearance:none;cursor:pointer;background-repeat:no-repeat;background-position:right 10px center;background-size:10px}
.st:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.st-credited{background-color:#e6f4ec;color:#1e7f4f;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231e7f4f' stroke-width='3' stroke-linecap='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")}
.st-sent{background-color:#e8eeff;color:#2f5bff;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%232f5bff' stroke-width='3' stroke-linecap='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")}
.st-cancelled{background-color:#fcecee;color:#c33e47;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23c33e47' stroke-width='3' stroke-linecap='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")}
.rowact{display:flex;gap:4px;justify-content:flex-end}
.ib{display:grid;place-items:center;width:32px;height:32px;border:0;border-radius:9px;background:transparent;color:var(--muted)}.ib:hover{background:#f1f3f6;color:var(--ink)}.ib.del:hover{background:#fcecee;color:#c33e47}.ib svg{width:16px;height:16px}
.empty{padding:40px 20px;text-align:center;color:var(--muted)}
.agents{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px}
.agent{padding:20px;border-radius:20px;background:#fff}
.agent-h{display:flex;align-items:center;gap:12px;width:100%;padding:0;border:0;background:transparent;text-align:left;color:var(--ink)}
.agent-h .av{width:42px;height:42px;font-size:14px}.agent-h strong{display:block;font-size:16px;font-weight:600}.agent-h small{color:var(--muted);font-size:12.5px}
.agent-h:hover strong{color:var(--blue)}.agent-h .go{margin-left:auto;color:var(--muted)}.agent-h .go svg{width:18px;height:18px}
.agent-rows{margin-top:14px;border-top:1px solid #eef0f3}
.arow{display:grid;grid-template-columns:1fr auto auto;gap:6px 12px;align-items:baseline;padding:10px 0;border-bottom:1px solid #eef0f3;font-variant-numeric:tabular-nums}
.arow .k{display:flex;align-items:center;gap:7px;font-size:13px}.arow .c{color:var(--muted);font-size:12px}.arow .v{text-align:right;font-size:13px;font-weight:500;line-height:1.5}
.note{margin:14px 0 0;color:var(--muted);font-size:12.5px;line-height:1.55}
.crumbs{display:flex;align-items:center;gap:8px;margin-top:6px;flex-wrap:wrap}.pill.danger{color:#c33e47}.pill.danger:hover{background:#fcecee}
dialog{width:min(480px,calc(100vw - 32px));padding:0;border:0;border-radius:22px;box-shadow:0 30px 80px rgba(16,24,40,.25)}dialog::backdrop{background:rgba(11,13,18,.4)}
.dlg{padding:24px}.dlg h3{margin:0 0 16px;font-size:20px;font-weight:500;letter-spacing:-.02em}
.dlg label{display:block;margin-bottom:12px;color:var(--ink2);font-size:12.5px;font-weight:500}
.dlg input,.dlg select{display:block;width:100%;margin-top:6px;min-height:44px;padding:10px 12px;border:1px solid #d9dde4;border-radius:12px;background:#fafbfc;font:400 14px Inter,sans-serif;color:var(--ink)}
.dlg input:focus,.dlg select:focus{border-color:var(--blue);background:#fff;box-shadow:0 0 0 3px var(--soft);outline:none}
.dlg .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}.dlg .three{display:grid;grid-template-columns:1.4fr 1fr;gap:10px}
fieldset{margin:0 0 12px;padding:0;border:0}legend{margin-bottom:6px;color:var(--ink2);font-size:12.5px;font-weight:500}
.checks{display:flex;flex-wrap:wrap;gap:6px}.checks label{display:inline-flex;align-items:center;gap:7px;margin:0;padding:8px 12px;border:1px solid #d9dde4;border-radius:999px;font-weight:500;color:var(--ink);cursor:pointer}
.checks input{width:auto;min-height:0;margin:0;accent-color:var(--blue)}.checks label:has(input:checked){border-color:var(--blue);background:var(--soft);color:var(--blue)}
.ferr{margin:0 0 12px;color:#c33e47;font-size:13px}
.dlg .acts{display:flex;gap:8px;justify-content:flex-end;margin-top:8px}
.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);padding:10px 16px;border-radius:12px;background:#0b0d12;color:#fff;font-size:13px;opacity:0;transition:opacity .2s;pointer-events:none}.toast.on{opacity:1}
.foot{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:22px;color:var(--muted);font-size:12px}
@media(max-width:980px){.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.agents{grid-template-columns:minmax(0,1fr)}}
@media(max-width:560px){.period{width:100%}.stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.stat{padding:12px 12px}.stat .n{font-size:22px}.stat .n small{display:none}.cur b{font-size:12px}.search{width:100%}.bar .sp{display:none}.dlg .two,.dlg .three{grid-template-columns:1fr}}
`;

const BODY = `
<section id="view-all">
 <div class="bar head"><div><h1>Все переводы</h1><p class="sub">Переводы клиентов: суммы, агенты и статусы.</p></div><span class="sp"></span><select class="period" data-period aria-label="Период"></select><input class="search" id="q" type="search" placeholder="Поиск по клиенту" aria-label="Поиск по клиенту"><button type="button" class="pill blue small" id="add"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>Добавить клиента</button></div>
 <div class="stats" id="stats"></div>
 <div class="tablewrap"><table><thead><tr><th>Клиент</th><th>Дата</th><th class="num">Сумма</th><th>Валюта</th><th>Агент</th><th>Статус</th><th></th></tr></thead><tbody id="rows"></tbody></table></div>
</section>
<section id="view-agents" hidden>
 <div class="bar head"><div><h1>Результаты агентов</h1><p class="sub">В итог агента входят только зачисленные переводы. Отправленные и отменённые показаны отдельно.</p></div><span class="sp"></span><button type="button" class="pill ghost small" id="add-agent"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>Добавить агента</button><select class="period" data-period aria-label="Период"></select></div>
 <div class="agents" id="agents"></div>
 <p class="note">Если над переводом работали несколько агентов, сумма делится между ними поровну: при двух агентах каждому половина. Перевод виден в карточке каждого из них, а в разделе «Все переводы» считается один раз.</p>
</section>
<section id="view-agent" hidden>
 <div class="crumbs"><button type="button" class="pill ghost small" id="back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>Все агенты</button><span class="sp" style="flex:1"></span><button type="button" class="pill ghost small" id="agent-rename">Переименовать</button><button type="button" class="pill ghost small danger" id="agent-delete">Удалить агента</button></div>
 <div class="bar head"><div><h1 id="agent-title"></h1><p class="sub">Переводы агента. При нескольких агентах показана его доля.</p></div><span class="sp"></span><select class="period" data-period aria-label="Период"></select></div>
 <div class="stats" id="agent-stats"></div>
 <div class="tablewrap"><table><thead><tr><th>Клиент</th><th>Дата</th><th class="num">Сумма</th><th>Валюта</th><th>Агент</th><th>Статус</th><th></th></tr></thead><tbody id="agent-rows"></tbody></table></div>
</section>
<div class="foot"><span>Записи хранятся в этом браузере.</span><button type="button" class="pill ghost small" id="export">Скачать копию (JSON)</button><label class="pill ghost small" for="import" style="cursor:pointer">Загрузить копию</label><input type="file" id="import" accept="application/json,.json" hidden></div>
<dialog id="dlg"><form class="dlg" id="form" method="dialog" novalidate>
 <h3 id="dlg-title">Новый перевод</h3>
 <label>Имя клиента<input name="client" maxlength="120" required autocomplete="off"></label>
 <div class="two"><label>Дата<input name="date" inputmode="numeric" placeholder="дд/мм/гггг" maxlength="10" required></label><label>Статус<select name="status"><option value="sent">Отправлено</option><option value="credited">Зачислено</option><option value="cancelled">Отменено</option></select></label></div>
 <div class="three"><label>Сумма<input name="amount" inputmode="decimal" placeholder="Например 1.250,00" required></label><label>Валюта<select name="currency"><option>EUR</option><option>USD</option></select></label></div>
 <fieldset><legend>Агенты</legend><div class="checks" id="agent-checks"></div></fieldset>
 <p class="ferr" id="ferr" hidden></p>
 <div class="acts"><button type="button" class="pill ghost" id="cancel">Отмена</button><button type="submit" class="pill blue" id="save">Сохранить</button></div>
</form></dialog>
<dialog id="agent-dlg"><form class="dlg" id="agent-form" method="dialog" novalidate>
 <h3 id="agent-dlg-title">Новый агент</h3>
 <label>Имя и фамилия<input name="name" maxlength="60" required autocomplete="off" placeholder="Например, Marco Bianchi"></label>
 <p class="ferr" id="aerr" hidden></p>
 <div class="acts"><button type="button" class="pill ghost" id="agent-cancel">Отмена</button><button type="submit" class="pill blue">Сохранить</button></div>
</form></dialog>
<div class="toast" id="toast" role="status"></div>`;

const SCRIPT = `(() => {
 'use strict';
 const KEY = 'estratto-admin-payments.v1';
 const DEFAULT_AGENTS = ['Daniel Martone', 'Claudio Macari', 'Peter Novak'];
 const agentList = () => (Array.isArray(data.agents) && data.agents.length ? data.agents : DEFAULT_AGENTS);
 const STATUS = { credited: 'Зачислено', sent: 'Отправлено', cancelled: 'Отменено' };
 const ORDER = ['credited', 'sent', 'cancelled'];
 const DOT = { credited: 'd-cr', sent: 'd-se', cancelled: 'd-ca' };
 const $ = id => document.getElementById(id);
 let data = { transfers: [], agents: [] }, editing = null, agentView = '', ready = false;
 // Records live in IndexedDB (own space, not shared with the documents site's localStorage, which can be full).
 const DB = 'estratto-admin', STORE = 'kv';
 let dbp = null;
 function db() {
  if (!dbp) dbp = new Promise((res, rej) => { const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => q.result.createObjectStore(STORE); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }).catch(e => { dbp = null; throw e; });
  return dbp;
 }
 function idb(mode, fn) { return db().then(d => new Promise((res, rej) => { const t = d.transaction(STORE, mode), s = t.objectStore(STORE); let out; const q = fn(s); if (q) q.onsuccess = () => { out = q.result; }; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('abort')); })); }
 const cleanAgents = list => Array.isArray(list) ? [...new Set(list.filter(a => typeof a === 'string').map(a => a.trim().replace(/\\s+/g, ' ')).filter(a => a && a.length <= 60))] : null;
 const clean = v => v && Array.isArray(v.transfers) ? { transfers: v.transfers.filter(valid), agents: cleanAgents(v.agents) || DEFAULT_AGENTS.slice() } : null;
 async function load() {
  let v = null;
  try { v = clean(await idb('readonly', s => s.get('payments'))); } catch (_) {}
  let legacy = null;
  try { legacy = clean(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (_) {}
  if (!v && legacy) { v = legacy; try { await idb('readwrite', s => s.put(v, 'payments')); } catch (_) {} }
  if (v && legacy) { try { localStorage.removeItem(KEY); } catch (_) {} }
  return v || { transfers: [], agents: DEFAULT_AGENTS.slice() };
 }
 function valid(t) { return t && typeof t.id === 'string' && typeof t.client === 'string' && /^\\d{4}-\\d{2}-\\d{2}$/.test(t.date) && Number.isInteger(t.cents) && t.cents > 0 && ['EUR', 'USD'].includes(t.currency) && STATUS[t.status] && Array.isArray(t.agents); }
 const channel = 'BroadcastChannel' in window ? new BroadcastChannel('estratto-admin-payments') : null;
 // Apply a change, store it, and roll back if storing fails — so nothing unsaved ever shows up.
 async function commit(change, okMsg) {
  if (!ready) return false;
  const before = JSON.stringify(data);
  change();
  try { await idb('readwrite', s => s.put(JSON.parse(JSON.stringify(data)), 'payments')); }
  catch (_) {
   data = JSON.parse(before); render();
   toast('Не удалось сохранить: браузер не дал доступ к хранилищу. Изменение отменено.');
   return false;
  }
  if (channel) channel.postMessage('changed');
  render(); if (okMsg) toast(okMsg);
  return true;
 }
 const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
 const fmt = cents => (cents / 100).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
 const money = (cents, cur) => fmt(cents) + ' ' + (cur === 'EUR' ? '€' : '$');
 const itDate = iso => iso.split('-').reverse().join('/');
 function parseDate(v) { const m = /^(\\d{2})\\/(\\d{2})\\/(\\d{4})$/.exec(String(v).trim()); if (!m) return null; const d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])); return d.getUTCDate() === +m[1] && d.getUTCMonth() === +m[2] - 1 ? m[3] + '-' + m[2] + '-' + m[1] : null; }
 function parseAmount(v) {
  let s = String(v || '').replace(/[\\s\\u00a0'€$]/g, '').replace(/EUR|USD/gi, '');
  if (!s || !/^[\\d.,]+$/.test(s)) return null;
  const d = s.lastIndexOf('.'), c = s.lastIndexOf(',');
  if (d >= 0 && c >= 0) { const dec = d > c ? '.' : ','; s = s.split(dec === '.' ? ',' : '.').join('').replace(dec, '.'); }
  else if (c >= 0) s = s.split(',').length > 2 ? s.split(',').join('') : s.replace(',', '.');
  else if (d >= 0 && (s.split('.').length > 2 || /^\\d{1,3}\\.\\d{3}$/.test(s))) s = s.split('.').join('');
  if (!/^\\d+(\\.\\d+)?$/.test(s)) return null;
  const cents = Math.round(Number(s) * 100);
  return cents > 0 && cents < 1e13 ? cents : null;
 }
 const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
 function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200); }

 // An agent's part of a transfer: the amount split equally between its agents (leftover cents go to the first ones).
 function share(t, agent) {
  if (!agent) return t.cents;
  const names = agentList().filter(a => t.agents.includes(a)).concat(t.agents.filter(a => !agentList().includes(a)));
  const n = names.length, i = names.indexOf(agent);
  if (!n || i < 0) return 0;
  const base = Math.floor(t.cents / n);
  return base + (i < t.cents - base * n ? 1 : 0);
 }
 function totals(list, agent) {
  const out = { count: list.length };
  for (const s of ORDER) out[s] = { count: 0, EUR: 0, USD: 0 };
  out.all = { EUR: 0, USD: 0 }; out.net = { count: 0, EUR: 0, USD: 0 };
  for (const t of list) {
   const v = share(t, agent); out[t.status].count++; out[t.status][t.currency] += v; out.all[t.currency] += v;
   if (t.status !== 'cancelled') { out.net.count++; out.net[t.currency] += v; }
  }
  return out;
 }
 const curLines = o => '<div class="cur"><span>USD</span><b>' + money(o.USD, 'USD') + '</b><span>EUR</span><b>' + money(o.EUR, 'EUR') + '</b></div>';
 function statsHtml(list, agent) {
  const t = totals(list, agent);
  // For an agent, the total counts only credited transfers; for all transfers, everything except cancelled.
  const top = agent ? t.credited : t.net, note = agent ? ' зачислено' : ' без отменённых';
  return '<div class="stat total"><div class="l"><i class="dot d-all"></i>Итого · ' + esc(periodLabel()) + '</div><div class="n">' + top.count + '<small>' + plural(top.count) + note + '</small></div>' + curLines(top) + '</div>' +
   ORDER.map(s => '<div class="stat"><div class="l"><i class="dot ' + DOT[s] + '"></i>' + STATUS[s] + '</div><div class="n">' + t[s].count + '<small>' + plural(t[s].count) + '</small></div>' + curLines(t[s]) + '</div>').join('');
 }
 function plural(n) { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'перевод' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'перевода' : 'переводов'; }
 const sorted = list => [...list].sort((a, b) => b.date.localeCompare(a.date) || String(b.created).localeCompare(String(a.created)));
 const ICON_EDIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
 const ICON_DEL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
 function rowsHtml(list, agent) {
  if (!list.length) return '<tr><td colspan="7" class="empty">' + (data.transfers.length ? 'За выбранный период переводов нет.' : 'Переводов пока нет. Нажмите «Добавить клиента».') + '</td></tr>';
  return sorted(list).map(t => '<tr data-id="' + esc(t.id) + '"><td class="client">' + esc(t.client) + '</td><td class="date">' + itDate(t.date) + '</td><td class="num">' + (agent && t.agents.length > 1 ? fmt(share(t, agent)) + '<small class="of">из ' + fmt(t.cents) + '</small>' : fmt(t.cents)) + '</td><td>' + t.currency + '</td><td>' +
   (t.agents.length ? t.agents.map(a => '<span class="chip">' + esc(a) + '</span>').join('') : '<span class="chip none">Без агента</span>') + '</td><td><select class="st st-' + t.status + '" data-status aria-label="Статус перевода ' + esc(t.client) + '">' +
   ORDER.map(s => '<option value="' + s + '"' + (s === t.status ? ' selected' : '') + '>' + STATUS[s] + '</option>').join('') + '</select></td><td><div class="rowact"><button type="button" class="ib" data-edit title="Изменить" aria-label="Изменить">' + ICON_EDIT + '</button><button type="button" class="ib del" data-del title="Удалить" aria-label="Удалить">' + ICON_DEL + '</button></div></td></tr>').join('');
 }
 function agentCard(name) {
  const list = data.transfers.filter(t => inPeriod(t) && t.agents.includes(name)), t = totals(list, name);
  const words = name.split(' ').filter(Boolean), ini = ((words[0] || '?')[0] + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
  return '<article class="agent"><button type="button" class="agent-h" data-agent="' + esc(name) + '"><span class="av">' + esc(ini) + '</span><span><strong>' + esc(name) + '</strong><small>' + t.count + ' ' + plural(t.count) + '</small></span><span class="go"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></span></button>' +
   '<div class="agent-total"><span class="l">Итого зачислено · ' + esc(periodLabel()) + '</span><b>' + money(t.credited.USD, 'USD') + '</b><b class="usd">' + money(t.credited.EUR, 'EUR') + '</b><small>' + t.credited.count + ' ' + plural(t.credited.count) + ' со статусом «Зачислено»</small></div>' +
   '<div class="agent-rows">' + ORDER.map(s => '<div class="arow"><span class="k"><i class="dot ' + DOT[s] + '"></i>' + STATUS[s] + '</span><span class="c">' + t[s].count + ' шт.</span><span class="v">' + money(t[s].USD, 'USD') + '<br>' + money(t[s].EUR, 'EUR') + '</span></div>').join('') + '</div></article>';
 }
 // Period: one month (YYYY-MM) or '' for all time; shared by every section.
 const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
 const nowMonth = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
 let period = nowMonth();
 try { const saved = sessionStorage.getItem('estratto-admin-period'); if (saved !== null && /^(\d{4}-\d{2})?$/.test(saved)) period = saved; } catch (_) {}
 const inPeriod = t => !period || t.date.slice(0, 7) === period;
 const monthName = m => MONTHS[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);
 const periodLabel = () => period ? monthName(period).toLowerCase().replace(/^./, c => c.toUpperCase()) : 'за всё время';
 function fillPeriods() {
  const months = [...new Set([nowMonth(), period, ...data.transfers.map(t => t.date.slice(0, 7))].filter(Boolean))].sort().reverse();
  const html = months.map(m => '<option value="' + m + '"' + (m === period ? ' selected' : '') + '>' + monthName(m) + '</option>').join('') + '<option value=""' + (period ? '' : ' selected') + '>За всё время</option>';
  for (const sel of document.querySelectorAll('[data-period]')) sel.innerHTML = html;
 }
 document.addEventListener('change', e => {
  const sel = e.target.closest('[data-period]'); if (!sel) return;
  period = sel.value; try { sessionStorage.setItem('estratto-admin-period', period); } catch (_) {}
  render();
 });
 function render() {
  fillPeriods();
  const q = $('q').value.trim().toLocaleLowerCase();
  const list = data.transfers.filter(t => inPeriod(t) && (!q || t.client.toLocaleLowerCase().includes(q)));
  $('stats').innerHTML = statsHtml(list);
  $('rows').innerHTML = rowsHtml(list);
  $('agents').innerHTML = agentList().map(agentCard).join('');
  renderChecks();
  if (agentView) {
   const al = data.transfers.filter(t => inPeriod(t) && t.agents.includes(agentView));
   $('agent-title').textContent = agentView;
   $('agent-stats').innerHTML = statsHtml(al, agentView);
   $('agent-rows').innerHTML = rowsHtml(al, agentView);
  }
 }
 function show(view) {
  $('view-all').hidden = view !== 'all'; $('view-agents').hidden = view !== 'agents'; $('view-agent').hidden = view !== 'agent';
  $('tab-all').setAttribute('aria-selected', String(view === 'all')); $('tab-agents').setAttribute('aria-selected', String(view !== 'all'));
  if (view !== 'agent') agentView = '';
  render();
 }
 $('tab-all').onclick = () => show('all');
 $('tab-agents').onclick = () => show('agents');
 $('back').onclick = () => show('agents');
 $('agents').addEventListener('click', e => { const b = e.target.closest('[data-agent]'); if (b) { agentView = b.dataset.agent; show('agent'); window.scrollTo(0, 0); } });
 $('q').addEventListener('input', render);

 // Inline status change, edit and delete (both tables share the same records).
 for (const id of ['rows', 'agent-rows']) {
  $(id).addEventListener('change', e => {
   const sel = e.target.closest('[data-status]'); if (!sel) return;
   const t = data.transfers.find(x => x.id === sel.closest('tr').dataset.id); if (!t) return;
   const value = sel.value;
   commit(() => { const x = data.transfers.find(y => y.id === t.id); if (x) { x.status = value; x.updated = new Date().toISOString(); } }, 'Статус: ' + STATUS[value]);
  });
  $(id).addEventListener('click', e => {
   const tr = e.target.closest('tr[data-id]'); if (!tr) return;
   const t = data.transfers.find(x => x.id === tr.dataset.id); if (!t) return;
   if (e.target.closest('[data-edit]')) openForm(t);
   else if (e.target.closest('[data-del]') && confirm('Удалить перевод клиента ' + t.client + ' на ' + money(t.cents, t.currency) + '?')) commit(() => { data.transfers = data.transfers.filter(x => x.id !== t.id); }, 'Перевод удалён');
  });
 }

 // Add / edit form
 function renderChecks() {
  const box = $('agent-checks'); if (dlg.open) return;
  box.innerHTML = agentList().map(a => '<label><input type="checkbox" name="agents" value="' + esc(a) + '">' + esc(a) + '</label>').join('');
 }
 // Agents: add, rename, delete. Stored together with the transfers.
 const adlg = $('agent-dlg'), aform = $('agent-form');
 let renaming = '';
 function openAgentForm(name) {
  renaming = name || ''; aform.reset(); $('aerr').hidden = true;
  $('agent-dlg-title').textContent = name ? 'Переименовать агента' : 'Новый агент';
  aform.name.value = name || ''; adlg.showModal(); aform.name.focus();
 }
 $('add-agent').onclick = () => openAgentForm('');
 $('agent-rename').onclick = () => openAgentForm(agentView);
 $('agent-cancel').onclick = () => adlg.close();
 aform.addEventListener('submit', e => {
  e.preventDefault();
  const name = aform.name.value.trim().replace(/\\s+/g, ' ');
  const fail = msg => { $('aerr').textContent = msg; $('aerr').hidden = false; aform.name.focus(); };
  if (!name) return fail('Введите имя агента.');
  if (name.length > 60) return fail('Не длиннее 60 символов.');
  const taken = agentList().some(a => a.toLocaleLowerCase() === name.toLocaleLowerCase() && a !== renaming);
  if (taken) return fail('Такой агент уже есть.');
  const old = renaming;
  commit(() => {
   const list = agentList().slice();
   if (old) { list[list.indexOf(old)] = name; for (const t of data.transfers) t.agents = t.agents.map(a => a === old ? name : a); }
   else list.push(name);
   data.agents = list;
  }, old ? 'Агент переименован' : 'Агент добавлен').then(ok => { if (ok) { adlg.close(); if (old && agentView === old) { agentView = name; show('agent'); } } });
 });
 $('agent-delete').onclick = () => {
  const name = agentView, used = data.transfers.filter(t => t.agents.includes(name)).length;
  const msg = used ? 'У агента ' + name + ' ' + used + ' ' + plural(used) + '. Удалить агента? Из этих переводов он будет убран, суммы перераспределятся между оставшимися агентами.' : 'Удалить агента ' + name + '?';
  if (!confirm(msg)) return;
  commit(() => { data.agents = agentList().filter(a => a !== name); for (const t of data.transfers) t.agents = t.agents.filter(a => a !== name); }, 'Агент удалён').then(ok => { if (ok) show('agents'); });
 };
 const form = $('form'), dlg = $('dlg');
 function openForm(t) {
  renderChecks();
  editing = t || null; form.reset(); $('ferr').hidden = true;
  $('dlg-title').textContent = t ? 'Изменить перевод' : 'Новый перевод';
  if (t) {
   form.client.value = t.client; form.date.value = itDate(t.date); form.status.value = t.status; form.amount.value = fmt(t.cents).replace(/\\s/g, '.'); form.currency.value = t.currency;
   for (const c of form.querySelectorAll('[name=agents]')) c.checked = t.agents.includes(c.value);
  } else {
   const n = new Date(); form.date.value = String(n.getDate()).padStart(2, '0') + '/' + String(n.getMonth() + 1).padStart(2, '0') + '/' + n.getFullYear();
   if (agentView) for (const c of form.querySelectorAll('[name=agents]')) c.checked = c.value === agentView;
  }
  dlg.showModal(); form.client.focus();
 }
 $('add').onclick = () => openForm(null);
 $('cancel').onclick = () => dlg.close();
 form.date.addEventListener('input', () => { let v = form.date.value.replace(/\\D/g, '').slice(0, 8); if (v.length > 4) v = v.slice(0, 2) + '/' + v.slice(2, 4) + '/' + v.slice(4); else if (v.length > 2) v = v.slice(0, 2) + '/' + v.slice(2); form.date.value = v; });
 form.addEventListener('submit', e => {
  e.preventDefault();
  const fail = (msg, el) => { $('ferr').textContent = msg; $('ferr').hidden = false; el && el.focus(); };
  const client = form.client.value.trim().replace(/\\s+/g, ' ');
  if (!client) return fail('Укажите имя клиента.', form.client);
  const date = parseDate(form.date.value); if (!date) return fail('Дата в формате дд/мм/гггг, например 05/12/2026.', form.date);
  const cents = parseAmount(form.amount.value); if (!cents) return fail('Не понял сумму «' + form.amount.value.trim() + '». Введите только число, например 8000 или 1.250,50.', form.amount);
  const agents = [...form.querySelectorAll('[name=agents]:checked')].map(c => c.value);
  const rec = { client, date, cents, currency: form.currency.value, status: form.status.value, agents, updated: new Date().toISOString() };
  const editId = editing ? editing.id : null;
  $('save').disabled = true;
  commit(() => { if (editId) { const x = data.transfers.find(y => y.id === editId); if (x) Object.assign(x, rec); } else data.transfers.push({ id: uid(), created: rec.updated, ...rec }); }, editId ? 'Перевод обновлён' : 'Перевод добавлен')
   .then(ok => { $('save').disabled = false; if (ok) dlg.close(); });
 });

 // Backup
 $('export').onclick = () => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'uchet-platezhey-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
 };
 $('import').addEventListener('change', async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  try {
   const v = JSON.parse(await file.text()); const list = Array.isArray(v) ? v : v.transfers;
   if (!Array.isArray(list) || !list.every(valid)) throw new Error();
   if (!confirm('Заменить текущие записи (' + data.transfers.length + ') записями из файла (' + list.length + ')?')) return;
   await commit(() => { data = { transfers: list }; }, 'Копия загружена');
  } catch (_) { toast('Файл не подходит: нужна копия, скачанная из этой панели.'); }
 });
 if (channel) channel.onmessage = () => load().then(v => { data = v; render(); });
 render();
 load().then(v => { data = v; ready = true; render(); }).catch(() => { ready = true; render(); toast('Хранилище браузера недоступно.'); });
})();`;

module.exports = { CSS, BODY, SCRIPT };
