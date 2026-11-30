/* Ready-made client letters (Italian) + the drop-down under the "Письма" tab. */
(() => {
 'use strict';
 const PRESETS = [
  { id: 'benvenuto', icon: 'wave', name: 'Приветствие', desc: 'Новому клиенту', title: 'Benvenuto in {{company}}',
   text: 'Gentile {{client_name}},\n\nle diamo il benvenuto in {{company}} e la ringraziamo per la fiducia accordataci.\n\nIl suo account è stato creato con successo. Nei prossimi giorni il suo consulente la contatterà per presentarle la piattaforma, rispondere alle sue domande e accompagnarla nei primi passi.\n\nPer qualsiasi necessità può rispondere direttamente a questa email: saremo lieti di assisterla.\n\nCordiali saluti,\nIl team di {{company}}' },
  { id: 'verifica', icon: 'id', name: 'Запрос документов', desc: 'Верификация счёта', title: 'Verifica del suo account — documenti richiesti',
   text: 'Gentile {{client_name}},\n\nper completare la verifica del suo account, come previsto dalla normativa antiriciclaggio, le chiediamo di inviarci i seguenti documenti:\n\n• documento d’identità in corso di validità (fronte e retro);\n• prova di residenza recente (bolletta o estratto bancario degli ultimi 3 mesi);\n• codice fiscale.\n\nPuò inviarli rispondendo a questa email entro il {{date}}. I dati saranno trattati in modo riservato e utilizzati esclusivamente per la verifica.\n\nCordiali saluti,\nIl team di {{company}}' },
  { id: 'attivato', icon: 'check', name: 'Счёт активирован', desc: 'Верификация пройдена', title: 'Il suo account è attivo',
   text: 'Gentile {{client_name}},\n\nla informiamo che la verifica è stata completata con esito positivo: il suo account è ora pienamente attivo.\n\nDa oggi può accedere a tutte le funzionalità della piattaforma. Il suo consulente resta a disposizione per qualsiasi chiarimento.\n\nCordiali saluti,\nIl team di {{company}}' },
  { id: 'deposito', icon: 'in', name: 'Пополнение зачислено', desc: 'Сумма и дата', title: 'Conferma di accredito fondi',
   text: 'Gentile {{client_name}},\n\nle confermiamo che in data {{date}} sul suo conto è stato accreditato l’importo di {{amount}}.\n\nIl saldo aggiornato è visibile nella sua area personale. Per qualsiasi domanda sul movimento può rispondere a questa email.\n\nCordiali saluti,\nIl team di {{company}}' },
  { id: 'prelievo', icon: 'bank', name: 'Перевод на банк. счёт', desc: 'Вывод средств выполнен', title: 'Conferma del trasferimento sul suo conto bancario',
   text: 'Gentile {{client_name}},\n\nla informiamo che la sua richiesta di prelievo è stata elaborata: in data {{date}} abbiamo disposto il trasferimento di {{amount}} sul conto bancario a lei intestato.\n\nI tempi di accredito dipendono dalla sua banca e sono generalmente di 1–3 giorni lavorativi. In allegato trova la ricevuta del trasferimento.\n\nCordiali saluti,\nIl team di {{company}}' },
  { id: 'estratto', icon: 'doc', name: 'Выписка готова', desc: 'PDF во вложении', title: 'Il suo estratto è disponibile',
   text: 'Gentile {{client_name}},\n\nin allegato trova l’estratto aggiornato al {{date}}, con il riepilogo delle operazioni e del saldo del suo conto.\n\nLe consigliamo di verificarne il contenuto e di contattarci per qualsiasi chiarimento.\n\nCordiali saluti,\nIl team di {{company}}' },
  { id: 'informativa', icon: 'info', name: 'Информационное', desc: 'Новости и обновления', title: 'Comunicazione informativa — {{company}}',
   text: 'Gentile {{client_name}},\n\ndesideriamo informarla di alcune novità relative ai nostri servizi, in vigore dal {{date}}.\n\n[Scriva qui il contenuto della comunicazione.]\n\nLe ricordiamo che il suo consulente è a disposizione per approfondire qualsiasi aspetto.\n\nCordiali saluti,\nIl team di {{company}}' },
  { id: 'promemoria', icon: 'clock', name: 'Напоминание', desc: 'Звонок или встреча', title: 'Promemoria: il nostro appuntamento',
   text: 'Gentile {{client_name}},\n\nle ricordiamo il nostro appuntamento previsto per il {{date}}.\n\nSe l’orario non fosse più comodo, può rispondere a questa email indicando una nuova disponibilità e ci organizzeremo di conseguenza.\n\nCordiali saluti,\nIl team di {{company}}' }
 ];
 const ICONS = {
  wave: '<path d="M7 11V6.5a1.5 1.5 0 0 1 3 0V11m0-1V4.5a1.5 1.5 0 0 1 3 0V11m0-.5V6a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-7 7h-.5a6 6 0 0 1-4.7-2.3L3 15a1.6 1.6 0 0 1 2.5-2L7 14.5"/>',
  id: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="11" r="2"/><path d="M6 16a3 3 0 0 1 6 0M14 10h4M14 14h3"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  in: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  bank: '<path d="m3 9 9-5 9 5M5 10v8M19 10v8M9.5 10v8M14.5 10v8M3 21h18"/>',
  doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  saved: '<path d="M6 3h12v18l-6-4-6 4z"/>'
 };
 const svg = key => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[key] + '</svg>';
 window.EstrattoMailPresets = PRESETS;

 const tab = document.querySelector('.top-tabs [data-page="mail"]');
 if (!tab) return;
 tab.classList.add('has-drop');
 tab.setAttribute('aria-haspopup', 'menu');
 tab.setAttribute('aria-expanded', 'false');
 tab.insertAdjacentHTML('beforeend', '<span class="drop-caret" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg></span>');

 const panel = document.createElement('div');
 panel.className = 'mail-drop'; panel.id = 'mail-drop'; panel.setAttribute('role', 'menu'); panel.hidden = true;
 document.body.append(panel);

 const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
 function build() {
  const saved = (window.EstrattoSavedTemplates ? window.EstrattoSavedTemplates() : []).slice(0, 4);
  panel.innerHTML = PRESETS.map(p => `<button type="button" role="menuitem" class="md-r" data-preset="${p.id}" title="${esc(p.desc)}">${svg(p.icon)}<span>${esc(p.name)}</span></button>`).join('') +
   (saved.length ? '<div class="md-sep"></div>' + saved.map(t => `<button type="button" role="menuitem" class="md-r saved" data-saved="${esc(t.id)}">${svg('saved')}<span>${esc(t.name)}</span></button>`).join('') : '') +
   `<div class="md-sep"></div><button type="button" role="menuitem" class="md-r muted" data-go="mail">${svg('plus')}<span>Пустое письмо</span></button><button type="button" role="menuitem" class="md-r muted" data-go="templates">${svg('list')}<span>Все шаблоны</span></button>`;
 }

 let hideTimer = 0;
 const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
 function place() {
  const r = tab.getBoundingClientRect(), w = Math.min(252, window.innerWidth - 24);
  panel.style.width = w + 'px';
  let left = r.left + r.width / 2 - w / 2;
  left = Math.max(12, Math.min(left, window.innerWidth - w - 12));
  panel.style.left = left + 'px'; panel.style.top = (r.bottom + 10) + 'px';
 }
 function show() { clearTimeout(hideTimer); if (panel.hidden) { build(); panel.hidden = false; } place(); tab.setAttribute('aria-expanded', 'true'); requestAnimationFrame(() => panel.classList.add('open')); }
 function hide(now) {
  clearTimeout(hideTimer);
  const go = () => { panel.classList.remove('open'); panel.hidden = true; tab.setAttribute('aria-expanded', 'false'); };
  if (now) go(); else hideTimer = setTimeout(go, 180);
 }
 tab.addEventListener('mouseenter', () => { if (canHover.matches) show(); });
 tab.addEventListener('mouseleave', () => { if (canHover.matches) hide(); });
 panel.addEventListener('mouseenter', () => clearTimeout(hideTimer));
 panel.addEventListener('mouseleave', () => { if (canHover.matches) hide(); });
 // Touch screens: first tap opens the list instead of navigating.
 tab.addEventListener('click', e => {
  if (!canHover.matches && panel.hidden) { e.preventDefault(); e.stopImmediatePropagation(); show(); }
  else hide(true);
 }, true);
 tab.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); show(); panel.querySelector('button')?.focus(); }
 });
 panel.addEventListener('keydown', e => {
  const items = [...panel.querySelectorAll('button')], i = items.indexOf(document.activeElement);
  if (e.key === 'Escape') { hide(true); tab.focus(); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); items[(i + 1) % items.length]?.focus(); }
  else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
 });
 panel.addEventListener('focusout', e => { if (!panel.contains(e.relatedTarget) && e.relatedTarget !== tab) hide(); });
 document.addEventListener('click', e => { if (!panel.hidden && !panel.contains(e.target) && !tab.contains(e.target)) hide(true); });
 window.addEventListener('resize', () => { if (!panel.hidden) place(); });
 window.addEventListener('scroll', () => { if (!panel.hidden) place(); }, { passive: true });
 panel.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  hide(true);
  if (b.dataset.preset) {
   const p = PRESETS.find(x => x.id === b.dataset.preset);
   if (p && window.EstrattoUseTemplate) window.EstrattoUseTemplate({ id: 'preset-' + p.id, name: p.name, title: p.title, text: p.text });
  } else if (b.dataset.saved) {
   window.EstrattoOpenSavedTemplate && window.EstrattoOpenSavedTemplate(b.dataset.saved);
  } else if (b.dataset.go) {
   window.EstrattoNavigate(b.dataset.go);
  }
 });
})();
