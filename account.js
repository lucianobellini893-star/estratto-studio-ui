/* Manual trading-account workflow. The trade statement keeps its own data. */
(() => {
  'use strict';
  const core = window.EstrattoAccount, shared = window.EstrattoDocument, catalog = window.EstrattoAssets, picker = window.EstrattoPicker, numbers = window.EstrattoNumbers;
  const $ = id => document.getElementById(id);
  const storeKey = 'estratto-conto.v1';
  const now = new Date();
  const today = [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-');
  const initial = { clientName:'', clientId:'', accountId:'', publicId:'', date:today, currency:'EUR', transactionsScope:'all', cash:[], crypto:[], transactions:[] };
  let state = { ...initial };
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey));
    if (saved && typeof saved === 'object') state = { ...initial, ...saved };
  } catch (_) { /* Storage can be disabled by browser settings. */ }
  for (const group of ['cash','crypto','transactions']) {
    if (!Array.isArray(state[group])) state[group] = [];
    state[group] = state[group].filter(row => row && typeof row === 'object').slice(0,1000);
  }
  // Correct the specific legacy Euro/ETH mismatch without changing amounts or FX rates.
  let repairedSymbol=false;
  for(const row of state.cash)if(catalog.findByName('cash',row.asset)?.symbol==='EUR'&&String(row.symbol||'').trim().toUpperCase()==='ETH'){
    row.symbol='EUR';repairedSymbol=true;
  }
  state.cash=state.cash.map(row=>core.cashRow(row,state.currency));
  if(!state.publicId&&state.clientId)state.publicId=state.clientId;
  const formatPublicId=value=>String(value||'').replace(/\s+/g,'').toUpperCase().replace(/(.{4})(?=.)/g,'$1 ');
  const statusLabels={approved:'Подтверждено',pending:'Ожидает одобрения',failed:'Не выполнено',rejected:'Отклонено',cancelled:'Отменено'};
  const labels = { deposit:'Пополнение', withdrawal:'Вывод', transfer:'Перевод', fee:'Комиссия', result:'Торговый результат', interest:'Проценты', adjustment:'Корректировка', other:'Другое' };
  let lastPdf = null, generation = 0, renderGeneration = 0, timer = null, attemptedDownload = false, importIssue = '', importIssueTarget = 'ac-deposit-source';
  const persist = () => { try { localStorage.setItem(storeKey, JSON.stringify(state)); } catch (_) {} };
  const node = (tag, className, text) => { const e = document.createElement(tag); if(className)e.className=className; if(text!==undefined)e.textContent=text; return e; };
  function field(group, index, key, label, options = {}) {
    const wrapper = node('label','f',label);
    const input = node(options.select ? 'select' : options.textarea ? 'textarea' : 'input');
    input.dataset.group = group; input.dataset.index = index; input.dataset.field = key;
    input.id = `ac-${group}-${index}-${key}`;
    if (options.select) for (const [value, text] of Object.entries(options.select==='status'?statusLabels:labels)) { const o=node('option','',text); o.value=value; input.append(o); }
    else if (!options.textarea) input.type = options.date ? 'date' : 'text';
    if (options.number) { input.inputMode='decimal'; input.autocomplete='off'; }
    if (options.placeholder) input.placeholder = options.placeholder;
    if (options.max) input.maxLength = options.max;
    if (options.textarea) { input.rows=2; input.maxLength=300; }
    input.value = state[group][index][key] || (key==='status'?'approved':'');
    if(options.number)numbers.attach(input,{value:input.value,precision:key==='amount'?2:0});
    wrapper.append(input);
    if(['asset','symbol','wallet','currency'].includes(key))attachPicker(input,group,index,key);
    return wrapper;
  }
  function attachPicker(input,group,index,key) {
    const pair=key==='asset'||key==='symbol';
    const searchGroup=pair?group:key==='wallet'?'wallets':group==='transactions'?'all':'currency';
    const heading=pair?(group==='crypto'?'Криптовалюты · название и символ':'Денежные валюты · название и символ'):key==='wallet'?'Тип портфеля / кошелька':'Валюта операции';
    picker.attach(input,{group:searchGroup,title:heading,onSelect:item=>{
      if(pair){
        const row=state[group][index],previousAsset=catalog.findByName(group,row.asset);
        const changed=String(row.symbol||'').trim().toUpperCase()!==item.symbol || previousAsset?.symbol!==item.symbol;
        row.asset=item.name;row.symbol=item.symbol;
        $(`ac-${group}-${index}-asset`).value=item.name;$(`ac-${group}-${index}-symbol`).value=item.symbol;
        if(changed){row.price=group==='cash'&&item.symbol===state.currency.trim().toUpperCase()?'1':'';const priceInput=$(`ac-${group}-${index}-price`);if(priceInput)numbers.set(priceInput,row.price);}
      } else state[group][index][key]=key==='wallet'?item.name:item.symbol;
      if(!pair)input.value=state[group][index][key];
      if(group==='cash'&&pair)renderRows('cash');
      persist();invalidate();
    }});
  }
  function renderRows(group) {
    picker.close();
    const container = $(`ac-${group}-rows`); container.replaceChildren();
    if (!state[group].length) {
      container.append(node('p','account-empty',group==='transactions' ? 'Операции необязательны. Если их нет, таблицы операций в PDF не будет.' : 'Остатки пока не добавлены.'));
    }
    state[group].forEach((row,index) => {
      const article=node('div','account-entry'), header=node('div','account-entry-heading');
      header.append(node('span','',`${group==='transactions'?'Операция':'Актив'} ${String(index+1).padStart(2,'0')}`));
      const remove=node('button','account-remove','Удалить'); remove.type='button'; remove.dataset.remove=group; remove.dataset.index=index;
      remove.setAttribute('aria-label',`Удалить ${group==='transactions'?'операцию':'актив'} ${index+1}`);
      header.append(remove); article.append(header);
      if(group==='transactions')article.hidden=!core.selectedTransactions(state).some(item=>item.index===index);
      const row1=node('div','row'), row2=node('div','row');
      if (group==='transactions') {
        row1.append(field(group,index,'date','Дата',{date:true}),field(group,index,'type','Тип операции',{select:true}));
        row2.append(field(group,index,'amount','Сумма (+ / −)',{number:true,placeholder:'+100.00 или −25.00'}),field(group,index,'currency','Валюта',{max:10,placeholder:'USD'}));
        const row3=node('div','row');row3.append(field(group,index,'status','Статус',{select:'status'}),field(group,index,'reference','ID / Референс (необязательно)',{max:80}));
        article.append(row1,row2,field(group,index,'description','Описание',{textarea:true}),row3);
      } else {
        row1.append(field(group,index,'asset',group==='crypto'?'Название криптовалюты':'Название валюты',{max:80,placeholder:group==='cash'?'Euro':'Ethereum'}),field(group,index,'symbol',group==='crypto'?'Символ криптовалюты':'Код валюты',{max:16,placeholder:group==='cash'?'EUR':'ETH'}));
        if(group==='cash'){
          row2.append(field(group,index,'amount',`Остаток (${row.symbol||state.currency})`,{number:true,placeholder:'0,00'}));
          if(String(row.symbol||'').trim().toUpperCase()!==state.currency.trim().toUpperCase())row2.append(field(group,index,'price',`Курс в ${state.currency} за 1 ${row.symbol||'ед.'}`,{number:true,placeholder:'1'}));
        }else row2.append(field(group,index,'quantity','Количество',{number:true,placeholder:'0'}),field(group,index,'price',`Цена (${state.currency})`,{number:true,placeholder:'0'}));
        article.append(row1,field(group,index,'wallet','Кошелёк / Портфель',{max:40,placeholder:group==='cash'?'Trading':'Spot'}),row2);
        const total=node('div','account-row-total'); total.append(node('span','','Стоимость'));
        const result=node('output'); result.id=`ac-${group}-${index}-value`; total.append(result); article.append(total);
      }
      container.append(article);
    });
    $(`ac-${group}-count`).textContent = group==='transactions'?core.selectedTransactions(state).length:state[group].length;
  }
  function updateSummary(model) {
    const valid = model.cash.length===state.cash.length && model.crypto.length===state.crypto.length && (model.cash.length+model.crypto.length)>0;
    $('ac-total').textContent = valid ? `${core.money(model.total)} ${model.currency}` : '—';
    $('ac-cash-total').textContent = valid ? `${core.money(model.cashTotal)} ${model.currency}` : '—';
    $('ac-crypto-total').textContent = valid ? `${core.money(model.cryptoTotal)} ${model.currency}` : '—';
    for (const group of ['cash','crypto']) state[group].forEach((row,index) => {
      let text='—';
      try { text=core.money(core.productMoney(core.decimal(group==='cash'?row.amount:row.quantity),core.decimal(group==='cash'&&String(row.symbol||'').trim().toUpperCase()===state.currency.trim().toUpperCase()?'1':row.price)))+' '+(state.currency||'USD').toUpperCase(); } catch (_) {}
      const output=$(`ac-${group}-${index}-value`); if(output)output.textContent=text;
    });
  }
  function issueTarget(path) {
    if (path === 'assets') return document.querySelector('[data-account-add="cash"]');
    const row = path.match(/^(cash|crypto|transactions)\.(\d+)\.(\w+)$/);
    return row ? $(`ac-${row[1]}-${row[2]}-${row[3]}`) : document.querySelector(`[data-account-field="${path}"]`);
  }
  function showValidation(checked, focus = false) {
    const root = $('page-account');
    for (const target of root.querySelectorAll('[data-account-invalid]')) {
      target.removeAttribute('aria-invalid'); target.removeAttribute('aria-describedby'); delete target.dataset.accountInvalid;
    }
    root.querySelectorAll('.account-field-error').forEach(message => message.remove());
    const box = $('ac-validation'); box.replaceChildren(); box.hidden = !attemptedDownload || !checked.issues.length;
    if (!attemptedDownload) return;
    if (checked.issues.length) box.textContent = 'Заполните или исправьте поля, выделенные красным. PDF пока не скачан.';
    checked.issues.forEach((issue,index) => {
      const target = issueTarget(issue.path); if (!target || target.dataset.accountInvalid) return;
      target.dataset.accountInvalid='true'; target.setAttribute('aria-invalid','true');
      const message=node('span','account-field-error',issue.message); message.id=`account-error-${index}`;
      target.setAttribute('aria-describedby',message.id);
      if(target.closest('label.f'))target.closest('label.f').append(message); else target.after(message);
    });
    if (focus && checked.issues.length) {
      const first = issueTarget(checked.issues[0].path);
      if (first) { first.scrollIntoView({block:'center',behavior:'instant'}); first.focus({preventScroll:true}); }
    }
  }
  function invalidate() {
    clearTimeout(timer); generation++; renderGeneration++; lastPdf=null;
    $('ac-download-message').hidden=true;
    const checked=core.validate(state), model=core.preview(state); updateSummary(checked); showValidation(checked);
    $('ac-download').textContent='Скачать PDF';
    $('ac-pv-status').textContent='Обновляю PDF…';$('ac-stage').setAttribute('aria-busy','true');
    const seq=generation;timer=setTimeout(()=>build(model,seq),300);
  }

  function drawContent(model) {
    return ({doc,f,C,W,H,MX,RIGHT,PT,PAD,ROW_H,HEAD_H,FRAME_FIRST,FRAME_NEXT,FRAME_BOTTOM}) => {
      let y=FRAME_FIRST;
      const width=RIGHT-MX, lineHeight=3.7;
      const newPage=()=>{doc.addPage('a4','landscape');y=FRAME_NEXT;};
      const ensure=height=>{if(y+height>FRAME_BOTTOM)newPage();};
      const title=text=>{f('InterSB',12,C.BLUE);doc.text(text,MX,y+4.3);y+=9;};
      const header=columns=>{
        doc.setFillColor(C.HEAD);doc.rect(MX,y,width,HEAD_H,'F');f('InterR',7.2,C.HEAD_INK);
        let x=MX;
        for(const col of columns){doc.text(col.label,col.right?x+col.width-PAD:x+PAD,y+HEAD_H/2+7.2*PT*.36,{align:col.right?'right':'left'});x+=col.width;}
        y+=HEAD_H;
      };
      function table(name,columns,rows,total,empty) {
        f('InterR',8.3,C.BLACK);
        const firstHeight=rows.length?Math.max(ROW_H,...rows[0].cells.map((value,i)=>doc.splitTextToSize(String(value),columns[i].width-2*PAD).length*lineHeight+3)):ROW_H;
        ensure(9+HEAD_H+firstHeight+(rows.length<=1&&total!==undefined?9:0));title(name);header(columns);
        if(!rows.length){ensure(ROW_H);f('InterR',8.3,C.GRAY);doc.text(empty,MX+PAD,y+5);y+=ROW_H;}
        rows.forEach((row,index)=>{
          f('InterR',8.3,C.BLACK);
          const lines=row.cells.map((value,i)=>doc.splitTextToSize(String(value),columns[i].width-2*PAD));
          const height=Math.max(ROW_H,...lines.map(l=>l.length*lineHeight+3));
          const reserve=index===rows.length-1&&total!==undefined?9:0;
          if(y+height+reserve>FRAME_BOTTOM){newPage();title(name+' (segue)');header(columns);}
          if(index%2===1){doc.setFillColor(C.ALT);doc.rect(MX,y,width,height,'F');}
          doc.setDrawColor(C.LINE);doc.setLineWidth(.4*PT);doc.line(MX,y+height,RIGHT,y+height);
          let x=MX;
          lines.forEach((cell,i)=>{
            let color=C.BLACK;
            if(row.amountIndex===i)color=row.amount===null||row.status!=='approved'?C.GRAY:row.amount>0n?C.GREEN:C.RED;
            if(row.statusIndex===i)color=row.status==='approved'?C.GREEN:['failed','rejected','cancelled'].includes(row.status)?C.RED:C.GRAY;
            f('InterR',8.3,color);
            cell.forEach((text,j)=>doc.text(text,columns[i].right?x+columns[i].width-PAD:x+PAD,y+4.9+j*lineHeight,{align:columns[i].right?'right':'left'}));x+=columns[i].width;
          });y+=height;
        });
        if(total!==undefined){ensure(9);f('InterSB',9,C.BLACK);doc.text('Totale',MX+PAD,y+6);doc.text((total===null?'—':core.money(total))+' '+(model.currency||'—'),RIGHT-PAD,y+6,{align:'right'});y+=9;}
        y+=6;
      }
      const assetColumns=[['ATTIVITÀ',62],['SIMBOLO',26],['PORTAFOGLIO',40],['QUANTITÀ',42,true],[`PREZZO (${model.currency})`,45,true],[`VALORE (${model.currency})`,50,true]].map(([label,width,right])=>({label,width,right}));
      const assetRows=rows=>rows.map(r=>({cells:[r.asset,r.symbol,r.wallet,numbers.display(numbers.canonical(r.quantity).replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'')),numbers.display(numbers.canonical(r.price).replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'')),r.value===null?'—':core.money(r.value)]}));
      const foreignCash=model.cash.some(row=>row.symbol!==model.currency);
      const cashColumns=(foreignCash?[['VALUTA',80],['PORTAFOGLIO',55],['SALDO',60,true],[`CONTROVALORE (${model.currency})`,70,true]]:[['VALUTA',90],['PORTAFOGLIO',85],[`SALDO (${model.currency})`,90,true]]).map(([label,width,right])=>({label,width,right}));
      const cashRows=model.cash.map(row=>({cells:[`${row.asset} (${row.symbol})`,row.wallet,...(foreignCash?[row.amount==='—'?'—':core.money(core.toMoney(core.decimal(row.amount)))+' '+row.symbol]:[]),row.value===null?'—':core.money(row.value)]}));
      if(model.cash.length)table('Disponibilità liquide',cashColumns,cashRows,model.cashTotal,'Disponibilità liquide non indicate.');
      if(model.crypto.length)table('Criptoattività',assetColumns,assetRows(model.crypto),model.cryptoTotal,'Criptoattività non indicate.');
      const txColumns=[['DATA',26],['OPERAZIONE',34],['DESCRIZIONE',67],['IMPORTO',34,true],['VALUTA',20],['STATO',42],['RIFERIMENTO',42]].map(([label,width,right])=>({label,width,right}));
      const date=value=>value?value.split('-').reverse().join('/'):'—';
      if(model.transactions.length)table(model.transactionsScope==='deposits'?'Versamenti':model.transactionsScope==='withdrawals'?'Prelievi':'Movimenti del conto',txColumns,model.transactions.map(r=>({cells:[date(r.date),core.types[r.type]||'—',r.description||'—',r.amount===null?'—':core.money(r.amount,true),r.currency,core.statuses[r.status||'approved']||'—',r.reference||'—'],amount:r.amount,amountIndex:3,status:r.status||'approved',statusIndex:5})),undefined,'Dati sui movimenti non forniti.');

    };
  }
  async function build(model,seq) {
    try {
      const profile=shared.collectProfile();
      const data={...profile,mode:'conto',trades:[],clientName:model.clientName||'—',clientId:model.clientId||'—',publicId:model.publicId||'—',
        accountBalance:model.total===null?'':core.money(model.total)+' '+(model.currency||'—'),accountCurrency:model.currency||'—',
        referenceDate:core.validDate(model.date||'')?model.date.split('-').reverse().join('/'):'—',toIso:model.date,
        disclaimer:'Il presente documento riepiloga le disponibilità e i movimenti del conto alla data indicata, sulla base dei dati forniti. La valorizzazione degli attivi è espressa nella valuta di riferimento. I movimenti mantengono la propria valuta e non vengono sommati nuovamente al saldo. Documento riservato al cliente; non costituisce consulenza finanziaria.'};
      const result=await shared.buildPdf(data,drawContent(model));
      if(seq!==generation)return;
      lastPdf={bytes:result.bytes,pages:result.pages,model,generation:seq};
      $('ac-pv-status').textContent=`${result.pages} ${result.pages===1?'страница':'стр.'} · ${model.transactions.length} операций`;
      if($('page-account').classList.contains('active')) {
        try { await renderPreview(lastPdf); }
        catch(e) { if(seq===generation)previewError(e); }
      }
    } catch(e) {
      if(seq!==generation)return;
      lastPdf=null;$('ac-pv-status').textContent='Не удалось собрать PDF';
      $('ac-validation').hidden=false;$('ac-validation').textContent='PDF не собран: '+e.message;
    } finally { if(seq===generation)$('ac-stage').removeAttribute('aria-busy'); }
  }
  function previewError(error) {
    const message=node('div','msg','PDF сформирован и доступен для скачивания. Не удалось показать предпросмотр: '+error.message);
    $('ac-stage').replaceChildren(message);
    $('ac-pv-status').textContent='PDF готов; предпросмотр недоступен';
  }
  async function renderPreview(pdf) {
    const seq=++renderGeneration, stage=$('ac-stage');
    if(typeof pdfjsLib==='undefined'){stage.replaceChildren(node('div','msg','Предпросмотр недоступен. Готовый PDF можно скачать.'));return;}
    const documentPdf=await pdfjsLib.getDocument({data:new Uint8Array(pdf.bytes.slice(0))}).promise;
    try {
      const fragment=document.createDocumentFragment();
      const width=Math.max(320,stage.clientWidth-48),dpr=Math.max(2,Math.min(devicePixelRatio||1,3));
      for(let i=1;i<=documentPdf.numPages;i++){
        const page=await documentPdf.getPage(i),base=page.getViewport({scale:1});
        const viewport=page.getViewport({scale:width/base.width*dpr}),canvas=node('canvas');canvas.width=Math.round(viewport.width);canvas.height=Math.round(viewport.height);canvas.setAttribute('aria-label',`Выписка по счёту, страница ${i}`);
        await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
        if(seq!==renderGeneration)return;
        fragment.append(canvas,node('div','pagelabel',`стр. ${i} из ${documentPdf.numPages}`));
      }
      if(seq===renderGeneration)stage.replaceChildren(fragment);
    } finally { await documentPdf.destroy(); }
  }
  $('ac-public-id').addEventListener('blur',()=>{
    const input=$('ac-public-id');input.value=formatPublicId(input.value);state.publicId=input.value;persist();invalidate();
  });
  $('page-account').addEventListener('input',event=>{
    const input=event.target;
    if(input.dataset.accountField){
      state[input.dataset.accountField]=input.value;
      if(input.dataset.accountField==='currency'){renderRows('cash');renderRows('crypto');}
      if(input.dataset.accountField==='transactionsScope')renderRows('transactions');
      persist();invalidate();
    }
    else if(input.dataset.group){state[input.dataset.group][Number(input.dataset.index)][input.dataset.field]=input.dataset.numericInput?input.dataset.numericValue:input.value;persist();invalidate();}
    else if(input.dataset.profileField){const original=$(input.dataset.profileField);original.value=input.value;original.dispatchEvent(new Event('input',{bubbles:true}));}
  });
  $('page-account').addEventListener('change',event=>{if(event.target.dataset.group==='cash'&&event.target.dataset.field==='symbol')renderRows('cash');});
  $('page-account').addEventListener('click',event=>{
    const add=event.target.closest('[data-account-add]'),remove=event.target.closest('[data-remove]');
    if(add){
      const group=add.dataset.accountAdd;
      if(state[group].length>=1000)return;
      state[group].push(group==='transactions'?{date:state.date,type:state.transactionsScope==='withdrawals'?'withdrawal':'deposit',amount:'',currency:state.currency,description:'',reference:'',status:'approved'}:group==='cash'?{asset:catalog.findBySymbol('cash',state.currency)?.name||state.currency,symbol:state.currency,wallet:'Trading',amount:'',price:'1'}:{asset:'',symbol:'',wallet:'Spot',quantity:'',price:''});
      renderRows(group);persist();invalidate();$(`ac-${group}-${state[group].length-1}-${group==='transactions'?'date':'asset'}`).focus();
    }
    if(remove){
      const group=remove.dataset.remove,index=Number(remove.dataset.index);state[group].splice(index,1);renderRows(group);persist();invalidate();
      const focus=$(`ac-${group}-${Math.min(index,state[group].length-1)}-${group==='transactions'?'date':'asset'}`)||document.querySelector(`[data-account-add="${group}"]`);focus.focus();
    }
  });
  function syncProfile() {
    for(const input of document.querySelectorAll('[data-profile-field]'))if(input!==document.activeElement)input.value=$(input.dataset.profileField).value;
    $('ac-logo-status').textContent=shared.collectProfile().logo?'Используется ваш логотип':'Логотип пока не загружен';
  }
  document.addEventListener('estratto:profilechange',()=>{syncProfile();invalidate();});
  function moveLogo(page) {
    const account=page==='account', slot=$(account?'account-logo-slot':'trade-logo-slot');
    slot.append($('shared-logo-editor'));
    $('h-logo').querySelector('.step').textContent=account?'7':'5';
    shared.relayoutLogo();
  }
  document.addEventListener('estratto:navigate',event=>{
    // Other document editors mount this same SVG element in their own slots.
    if(event.detail==='account'||event.detail==='editor')moveLogo(event.detail);
    if(event.detail==='account'&&lastPdf)renderPreview(lastPdf).catch(previewError);
  });
  let resizeTimer;
  window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(lastPdf&&$('page-account').classList.contains('active'))renderPreview(lastPdf).catch(()=>{});},250);});
  $('ac-download').addEventListener('click',async()=>{
    attemptedDownload=true;
    if(importIssue&&state.transactionsScope!=='none'){
      const source=$(importIssueTarget)||$('ac-deposit-source');source.setAttribute('aria-invalid','true');
      $('ac-deposit-error').textContent=importIssue;$('ac-deposit-error').hidden=false;
      source.scrollIntoView({block:'center',behavior:'instant'});source.focus({preventScroll:true});return;
    }
    const checked=core.validate(state); showValidation(checked,true);
    if(checked.issues.length)return;
    clearTimeout(timer);
    const seq=generation,historySnapshot=JSON.parse(JSON.stringify(state)),historyProfile=shared.getState();
    $('ac-download').disabled=true;
    try {
      if(!lastPdf || lastPdf.generation!==seq)await build(core.preview(state),seq);
      if(!lastPdf || generation!==seq || lastPdf.model.errors.length)return;
      const slug=lastPdf.model.publicId.replace(/[^A-Za-z0-9]+/g,'_')||'account';
      const url=URL.createObjectURL(new Blob([lastPdf.bytes],{type:'application/pdf'})),link=node('a');
      link.href=url;link.download=`estratto_conto_${slug}_${(lastPdf.model.date||'').replace(/-/g,'')}.pdf`;
      document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
      const historySaved=window.EstrattoRecordExport?.('account','PDF скачан',historySnapshot,Object.fromEntries(['coName','coAddr','coSite','discA','discC','logoSvg','logoFills','logoParts','logoLayout','logoGap'].filter(key=>key in historyProfile).map(key=>[key,historyProfile[key]])));
      window.EstrattoArchive?.add({type:'account',name:historySnapshot.clientName||'Выписка по счёту',client:historySnapshot.clientName,publicId:lastPdf.model.publicId,filename:link.download,blob:new Blob([lastPdf.bytes],{type:'application/pdf'}),historyId:historySaved,note:'Conto di trading'});
      $('ac-download-message').textContent=historySaved?'PDF скачан и добавлен в историю.':'PDF скачан, но запись в историю не сохранена. Обновите страницу и проверьте доступность хранилища браузера.';$('ac-download-message').hidden=false;
    } finally { $('ac-download').disabled=false; }
  });
  document.addEventListener('estratto:pdfstyle',()=>invalidate());
  window.EstrattoAccountForm={
    refresh:()=>invalidate(),
    get:()=>JSON.parse(JSON.stringify(state)),
    setImportIssue:(message,target='ac-deposit-source')=>{importIssue=String(message||'');importIssueTarget=target;},
    setClient:name=>{state.clientName=name;$('ac-client-name').value=name;persist();invalidate();},
    // CRM paste is a complete source-of-truth snapshot, not an append.
    // Keep a local recovery copy before replacing any existing operations.
    replaceOperations:(rows)=>{
      if(!Array.isArray(rows)||!rows.length)throw new Error('Нет операций для переноса.');
      const client=String(rows[0].sourceClient||'').trim();
      if(!client||rows.some(row=>window.EstrattoDeposits.normalize(row.sourceClient)!==window.EstrattoDeposits.normalize(client))){
        throw new Error('В истории операции разных клиентов. Импорт отменён.');
      }
      const replacement=core.sortTransactions(rows.map(row=>({...row})));
      const previous=state.transactions;
      const changed=JSON.stringify(previous)!==JSON.stringify(replacement);
      if(changed&&previous.length){
        try{localStorage.setItem('estratto-conto.previous-transactions.v1',JSON.stringify({savedAt:new Date().toISOString(),clientName:state.clientName,transactions:previous}));}catch(_){}
      }
      state.transactions=replacement;
      state.clientName=client;
      $('ac-client-name').value=client;
      renderRows('transactions');persist();invalidate();
      return {transactions:replacement,replaced:changed?previous.length:0,added:replacement.length};
    },
    importOperations:(rows,replace=false)=>{
      const client=rows[0]?.sourceClient||'';
      if(!rows.length)throw new Error('Нет операций для добавления.');
      if(state.clientName.trim()&&window.EstrattoDeposits.normalize(state.clientName)!==window.EstrattoDeposits.normalize(client))throw new Error('Имя клиента отличается от отчёта. Проверьте имя перед добавлением.');
      const importedTypes=new Set(rows.map(row=>row.type));
      const existing=replace?state.transactions.filter(row=>!importedTypes.has(row.type)):state.transactions;
      const result=window.EstrattoDeposits.merge(existing,rows);
      if(!state.clientName.trim()){state.clientName=client;$('ac-client-name').value=client;}
      state.transactions=result.transactions;renderRows('transactions');persist();invalidate();
      return result;
    }
  };
  for(const input of document.querySelectorAll('[data-account-field]'))input.value=input.dataset.accountField==='publicId'?formatPublicId(state.publicId):state[input.dataset.accountField]||'';
  picker.attach($('ac-currency'),{group:'currency',title:'Валюта оценки счёта',onSelect:item=>{
    $('ac-currency').value=item.symbol;$('ac-currency').dispatchEvent(new Event('input',{bubbles:true}));
  }});
  persist();
  state.transactions=core.sortTransactions(state.transactions);
  for(const group of ['cash','crypto','transactions'])renderRows(group);
  moveLogo($('page-account').classList.contains('active')?'account':'editor');
  syncProfile();invalidate();
})();
