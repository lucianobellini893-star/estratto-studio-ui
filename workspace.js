(() => {
 'use strict';
 const core=window.EstrattoWorkspace,$=id=>document.getElementById(id),key='estratto-library.v1';
 const names={editor:'Выписка по сделкам',account:'Выписка по счёту',mail:'Письмо'},stateKeys={editor:core.keys[0],account:core.keys[1],mail:core.keys[2]};
 const profileKeys=['coName','coAddr','coSite','discA','discC','logoSvg','logoFills','logoParts','logoLayout','logoGap'];
 let library={version:1,clients:[],drafts:[],history:[],templates:[]},editingClient=null,pendingBackup=null,autoTimer,noticeTimer,switching=false,libraryReadError=false;
 try{const raw=localStorage.getItem(key);if(raw)library=core.library(JSON.parse(raw));}catch(_){libraryReadError=true;notice('Не удалось прочитать библиотеку. Скачайте резервную копию перед изменениями.',true);}
 library.history=library.history||[];library.templates=library.templates||[];
 const id=()=>crypto.randomUUID(),clone=value=>JSON.parse(JSON.stringify(value));
 function notice(text,error=false){const box=$('library-message');box.hidden=false;box.textContent=text;box.classList.toggle('error',error);clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>box.hidden=true,9000);}
 function write(next,quiet){
  if(libraryReadError){notice('Библиотека повреждена. Сначала сохраните резервную копию или восстановите корректную.',true);return false;}
  try{
   slimLibrary(next);
   const raw=localStorage.getItem(key),latest=raw?core.library(JSON.parse(raw)):{version:1,clients:[],drafts:[],history:[],templates:[]};
   const merged=core.mergeLibrary(library,next,latest);
   localStorage.setItem(key,JSON.stringify(merged));library=merged;return true;
  }catch(_){if(!quiet)notice('Не удалось сохранить: проверьте свободное место в хранилище браузера и резервную копию.',true);return false;}
 }
 function syncLibrary(){
  try{const raw=localStorage.getItem(key);const latest=raw?core.library(JSON.parse(raw)):{version:1,clients:[],drafts:[],history:[],templates:[]};library={...latest,history:latest.history||[],templates:latest.templates||[]};libraryReadError=false;}
  catch(_){libraryReadError=true;notice('Не удалось прочитать библиотеку. Скачайте резервную копию перед изменениями.',true);}
 }
 window.addEventListener('storage',event=>{if(event.key===key||event.key===null){syncLibrary();render();}});
 window.addEventListener('focus',()=>{syncLibrary();render();});

 function current(type){return type==='editor'?window.EstrattoDocument.getState():type==='account'?window.EstrattoAccountForm.get():window.EstrattoMailForm.get();}
 // Large images/logos are kept once in the live editor state; saved copies point to it instead of duplicating megabytes.
 const HEAVY=['signaturePhoto','signatureLogoData','logoUrl','parts','logoSvg','logoFills','logoParts'];
 const isLive=value=>value==='@live'||(Array.isArray(value)&&value.length===1&&value[0]&&value[0].__live==='1')||(value&&typeof value==='object'&&!Array.isArray(value)&&value.__live==='1');
 const liveMarker=value=>typeof value==='string'?'@live':Array.isArray(value)?[{__live:'1'}]:{__live:'1'};
 function liveOf(type){try{return current(type)||{};}catch(_){return {};}}
 function slimData(data,live){if(!data||typeof data!=='object')return;for(const field of HEAVY){const value=data[field];if(value===undefined||isLive(value))continue;const json=JSON.stringify(value);if(json.length>4000&&json===JSON.stringify(live[field]))data[field]=liveMarker(value);}}
 function fillData(data,live){if(!data||typeof data!=='object')return data;for(const field of HEAVY)if(isLive(data[field])){if(live[field]!==undefined)data[field]=clone(live[field]);else delete data[field];}return data;}
 function slimLibrary(next){const lives={editor:liveOf('editor'),account:liveOf('account'),mail:liveOf('mail')};for(const field of ['drafts','history','templates'])for(const row of next[field]||[]){slimData(row.data,lives[field==='templates'?'mail':row.type]||{});slimData(row.profile,lives.editor);}return next;}
 function profile(){const data=current('editor');return Object.fromEntries(profileKeys.filter(key=>key in data).map(key=>[key,data[key]]));}
 function flush(){for(const type of core.types)localStorage.setItem(stateKeys[type],JSON.stringify(current(type)));}
 function active(type){try{return sessionStorage.getItem('estratto-active-'+type)||'';}catch(_){return '';}}
 function setActive(type,value){try{sessionStorage.setItem('estratto-active-'+type,value);}catch(_){}}
 function button(text,action,style=''){const b=document.createElement('button');b.type='button';b.className='btn small '+style;b.textContent=text;b.addEventListener('click',action);return b;}
 function text(tag,value,className=''){const n=document.createElement(tag);n.textContent=value;n.className=className;return n;}
 function symbol(kind){
  const node=document.createElement('span');node.className='library-symbol '+(kind==='mail'?'peach':'');
  node.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(kind==='mail'?'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>':'<path d="M6 3h8l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM14 3v5h5M8 12h7M8 16h7"/>')+'</svg>';return node;
 }
 function identity(title,subtitle,avatar){const box=document.createElement('div');box.className='library-identity';const copy=document.createElement('div');copy.append(text('h2',title),text('p',subtitle,'hint'));box.append(avatar,copy);return box;}
 function moreMenu(actions){const menu=document.createElement('details');menu.className='library-more';const summary=document.createElement('summary');summary.textContent='•••';summary.setAttribute('aria-label','Другие действия');const popup=document.createElement('div');popup.className='library-more-menu';popup.append(...actions);menu.append(summary,popup);menu.addEventListener('toggle',()=>{if(menu.open)document.querySelectorAll('.library-more[open]').forEach(other=>{if(other!==menu)other.open=false;});});popup.addEventListener('click',()=>menu.open=false);return menu;}
 function emptyState(list,filtered,kind){const box=document.createElement('div');box.className='library-empty';box.append(symbol(kind),text('h3',filtered?'Ничего не найдено':kind==='clients'?'Ваш первый клиент':'Здесь будут ваши черновики'),text('p',filtered?'Попробуйте другое имя или название.':kind==='clients'?'Заполните карточку справа, чтобы быстро создавать выписки.':'Сохраните выписку или письмо в редакторе — и продолжайте работу в любое время.'));list.append(box);}
 function stamp(value){const date=new Date(value);return Number.isFinite(date.getTime())?date.toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}):'—';}
 function saveDraft(type,newCopy=false,automatic=false){
  const input=$('draft-name-'+type),data=current(type),existing=!newCopy&&library.drafts.find(row=>row.id===active(type)&&row.type===type);
  if(automatic&&!existing)return;
  const title=input.value.trim()||data.clientName||data.title||names[type];
  const draft={id:existing?.id||id(),type,name:title.slice(0,120),updatedAt:new Date().toISOString(),data,profile:type==='mail'?undefined:profile()};
  const next=clone(library);if(existing)next.drafts[next.drafts.findIndex(row=>row.id===existing.id)]=draft;else next.drafts.push(draft);
  if(next.drafts.length>1000){notice('Достигнут лимит в 1000 черновиков. Удалите ненужные.',true);return;}
  if(write(next)){setActive(type,draft.id);input.value=draft.name;$('draft-status-'+type).textContent='Сохранено · '+stamp(draft.updatedAt);renderDrafts();renderDocumentHub();if(!automatic)notice('Черновик сохранён. Дальнейшие изменения сохраняются автоматически.');}
 }
 const CHECKPOINT='Перед переключением · ';
 function checkpoint(type){
  const data=current(type),next=clone(library);
  const draft={id:id(),type,name:CHECKPOINT+(data.clientName||data.title||names[type]),updatedAt:new Date().toISOString(),data,profile:type==='mail'?undefined:profile()};
  // Keep only the latest automatic snapshots of this type so they never fill the browser storage.
  const auto=next.drafts.filter(row=>row.type===type&&String(row.name).startsWith(CHECKPOINT)).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)));
  const drop=new Set(auto.slice(2).map(row=>row.id));
  const slim=clone(data);slimData(slim,liveOf(type));
  if(auto[0]&&JSON.stringify(auto[0].data)===JSON.stringify(slim))return true;
  next.drafts=next.drafts.filter(row=>!drop.has(row.id));
  if(next.drafts.length>=1000)return false;
  next.drafts.push(draft);
  if(write(next,true))return true;
  // Not enough space: retry keeping a single snapshot.
  const lean=clone(library);lean.drafts=lean.drafts.filter(row=>!(row.type===type&&String(row.name).startsWith(CHECKPOINT)));lean.drafts.push(draft);
  return write(lean,true);
 }
 function switchTo(type,data,savedProfile,draftId=''){
  try{
   clearTimeout(autoTimer);
   if(!checkpoint(type)&&!confirm('Не хватает места, чтобы сохранить текущую работу в черновики. Открыть новый документ всё равно? Текущий несохранённый текст будет заменён.'))return;
   flush();
   data=fillData(clone(data),liveOf(type));if(savedProfile)savedProfile=fillData(clone(savedProfile),liveOf('editor'));
   const before=core.capture(localStorage),next=clone(before);
   next.storage[stateKeys[type]]=clone(data);
   if(savedProfile&&type!=='mail')next.storage[stateKeys.editor]={...next.storage[stateKeys.editor],...Object.fromEntries(profileKeys.filter(key=>key in savedProfile).map(key=>[key,savedProfile[key]]))};
   core.restore(localStorage,next);setActive(type,draftId);switching=true;location.hash=type;location.reload();
  }catch(error){notice(/quota/i.test(String(error&&error.name)+String(error&&error.message))?'Хранилище браузера переполнено. Удалите старые черновики «Перед переключением» (иконка карандаша вверху) и попробуйте снова.':(error.message||'Не удалось открыть документ.'),true);}
 }
 function renderDrafts(){
  const list=$('draft-list'),query=$('draft-search').value.trim().toLocaleLowerCase(),filter=$('draft-filter').value;list.replaceChildren();
  const rows=library.drafts.filter(row=>(!filter||row.type===filter)&&[row.name,row.data.clientName,row.data.title].some(value=>String(value||'').toLocaleLowerCase().includes(query))).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)));
  $('draft-total').textContent=library.drafts.length;
  if(!rows.length)emptyState(list,Boolean(query||filter),'editor');
  for(const row of rows){const card=document.createElement('article');card.className='card library-item';card.append(identity(row.name,names[row.type],symbol(row.type)),text('time',stamp(row.updatedAt),'library-date'));
   const actions=document.createElement('div');actions.className='library-actions';actions.append(button('Открыть',()=>switchTo(row.type,row.data,row.profile,row.id)),moreMenu([button('Создать копию',()=>{const next=clone(library);next.drafts.push({...clone(row),id:id(),name:(row.name+' · копия').slice(0,120),updatedAt:new Date().toISOString()});if(next.drafts.length>1000)return notice('Лимит: 1000 черновиков.',true);if(write(next))renderDrafts();}),button('Удалить',()=>removeRecord('drafts',row.id),'library-delete')]));
   card.append(actions);list.append(card);
  }
 }
 function removeRecord(collection,id){
  const next=clone(library),record=next[collection].find(row=>row.id===id);next[collection]=next[collection].filter(row=>row.id!==id);
  if(write(next)){render();const box=$('library-message');notice('Запись удалена.');box.append(button('Отменить удаление',()=>{const restored=clone(library);if(!restored[collection].some(row=>row.id===id))restored[collection].push(record);if(write(restored)){render();notice('Запись восстановлена.');}}));}
 }
 function resetClient(){editingClient=null;$('client-form').reset();$('client-form-title').textContent='Новый клиент';$('client-cancel').hidden=true;}
 $('client-cancel').addEventListener('click',resetClient);
 $('client-form').addEventListener('submit',event=>{
  event.preventDefault();const name=$('library-client-name').value.trim(),publicId=$('library-client-id').value.trim().toUpperCase(),currency=$('library-client-currency').value;
  if(!name)return $('library-client-name').focus();
  const next=clone(library);if(publicId&&next.clients.some(row=>row.publicId.replace(/\s/g,'')===publicId.replace(/\s/g,'')&&row.id!==editingClient))return notice('Клиент с таким публичным ID уже существует.',true);
  const client={id:editingClient||id(),name,publicId,currency,updatedAt:new Date().toISOString()};const index=next.clients.findIndex(row=>row.id===editingClient);if(index>=0)next.clients[index]=client;else next.clients.push(client);
  if(next.clients.length>2000)return notice('Лимит: 2000 клиентов.',true);
  if(write(next)){resetClient();renderClients();notice('Клиент сохранён.');}
 });
 function renderClients(){
  const query=$('client-search').value.trim().toLocaleLowerCase(),list=$('client-list');list.replaceChildren();
  const rows=library.clients.filter(row=>(row.name+' '+row.publicId).toLocaleLowerCase().includes(query)).sort((a,b)=>a.name.localeCompare(b.name));
  $('client-total').textContent=library.clients.length;
  if(!rows.length)emptyState(list,Boolean(query),'clients');
  for(const row of rows){const card=document.createElement('article');card.className='card library-item';card.classList.add('client-item');const avatar=text('span',row.name.split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase(),'library-avatar');card.append(identity(row.name,row.publicId||'Без публичного ID',avatar));
   const actions=document.createElement('div');actions.className='library-actions';actions.append(text('span',row.currency,'library-currency'),button('Выписка по счёту',()=>switchTo('account',{clientName:row.name,publicId:row.publicId,clientId:'',accountId:'',currency:row.currency,date:new Date().toLocaleDateString('en-CA'),cash:[],crypto:[],transactions:[]})),moreMenu([button('Новая выписка по сделкам',()=>switchTo('editor',{...current('editor'),clientName:row.name,clientId:row.publicId,trades:''})),button('Изменить',()=>{editingClient=row.id;$('library-client-name').value=row.name;$('library-client-id').value=row.publicId;const select=$('library-client-currency');if(![...select.options].some(option=>option.value===row.currency))select.add(new Option(row.currency,row.currency));select.value=row.currency;$('client-form-title').textContent='Редактирование клиента';$('client-cancel').hidden=false;$('library-client-name').focus();}),button('Удалить',()=>removeRecord('clients',row.id),'library-delete')]));
   card.append(actions);list.append(card);
  }
 }
 for(const type of core.types){
  const root=$('page-'+type),heading=root.querySelector('.editor-heading');
  const bar=document.createElement('div');bar.className='draft-toolbar';
  const input=document.createElement('input');input.type='text';input.id='draft-name-'+type;input.maxLength=120;input.placeholder='Название черновика';input.setAttribute('aria-label','Название черновика');input.value=library.drafts.find(row=>row.id===active(type))?.name||'';
  const status=text('span','Сохраните черновик, чтобы включить автосохранение.','hint');status.id='draft-status-'+type;
  bar.append(input,button('Сохранить черновик',()=>saveDraft(type)),button('Сохранить копию',()=>saveDraft(type,true)),status);heading.after(bar);
  root.addEventListener('input',event=>{if(!active(type))return;clearTimeout(autoTimer);status.textContent='Сохраняю…';autoTimer=setTimeout(()=>saveDraft(type,false,true),700);});
  root.addEventListener('click',event=>{if(event.target.closest('[data-account-add],[data-remove],#mail-logo-remove,[data-mail-format],#mail-footer-enabled')){clearTimeout(autoTimer);autoTimer=setTimeout(()=>saveDraft(type,false,true),700);}});
 }
 document.addEventListener('estratto:navigate',()=>{syncLibrary();for(const type of core.types)if(active(type))saveDraft(type,false,true);render();});
 document.addEventListener('click',event=>document.querySelectorAll('.library-more[open]').forEach(menu=>{if(!menu.contains(event.target))menu.open=false;}));
 document.addEventListener('keydown',event=>{if(event.key==='Escape')document.querySelectorAll('.library-more[open]').forEach(menu=>{menu.open=false;menu.querySelector('summary').focus();});});
 $('draft-search').addEventListener('input',renderDrafts);$('draft-filter').addEventListener('change',renderDrafts);$('client-search').addEventListener('input',renderClients);
 function renderDocumentHub(){
  if(!$('document-hub-recent'))return;
  $('document-hub-count').textContent=library.drafts.length;
  const list=$('document-hub-recent');list.replaceChildren();
  const rows=[...library.drafts].sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0,4);
  if(!rows.length)emptyState(list,false,'editor');
  for(const row of rows){const item=document.createElement('article');item.className='card library-item';const actions=document.createElement('div');actions.className='library-actions';actions.append(button('Продолжить',()=>switchTo(row.type,row.data,row.profile,row.id)));item.append(identity(row.name,names[row.type],symbol(row.type)),text('time',stamp(row.updatedAt),'library-date'),actions);list.append(item);}
 }
 window.EstrattoLibraryView={get:()=>clone(library),open:(kind,rowId)=>{const row=(library[kind]||[]).find(item=>item.id===rowId);if(row)switchTo(row.type,row.data,row.profile,kind==='drafts'?row.id:'');}};
 function render(){renderDrafts();renderClients();renderDocumentHub();renderHistory();renderTemplates();$('backup-summary').textContent=library.clients.length+' клиентов · '+library.drafts.length+' черновиков · '+library.history.length+' в истории · '+library.templates.length+' шаблонов';document.dispatchEvent(new CustomEvent('estratto:library'));}
 $('backup-download').addEventListener('click',()=>{try{flush();if(!localStorage.getItem(key)&&!write(library))return;const backup=core.capture(localStorage);const url=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='estratto-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notice('Резервная копия скачана.');}catch(_){notice('Не удалось создать резервную копию. Проверьте доступность хранилища браузера.',true);}});
 function cancelBackup(){pendingBackup=null;$('backup-review').hidden=true;}
 $('backup-file').addEventListener('change',async event=>{const file=event.target.files[0];event.target.value='';cancelBackup();if(!file)return;try{if(file.size>12000000)throw new Error('Файл — до 12 МБ.');pendingBackup=core.parseBackup(await file.text());const data=pendingBackup.storage[key];$('backup-review-text').textContent='Файл проверен: '+(data?.clients.length||0)+' клиентов, '+(data?.drafts.length||0)+' черновиков, '+(data?.history?.length||0)+' в истории, '+(data?.templates?.length||0)+' шаблонов. Разделов данных: '+Object.keys(pendingBackup.storage).length+'.';$('backup-review').hidden=false;}catch(error){notice(error.message,true);}});
 $('backup-cancel').addEventListener('click',cancelBackup);
 $('backup-restore').addEventListener('click',()=>{if(!pendingBackup)return;try{clearTimeout(autoTimer);core.restore(localStorage,pendingBackup);switching=true;for(const type of core.types)setActive(type,'');location.hash='backup';location.reload();}catch(_){notice('Восстановление не выполнено. Текущие данные сохранены; возможно, хранилище заполнено.',true);}});

 window.EstrattoRecordExport=(type,action,data,savedProfile)=>{
  if(!core.types.includes(type))return false;
  const snapshot=clone(data||current(type));const next=clone(library);
  if(next.history.length>=1000){notice('История заполнена (1000 записей). Экспорт выполнен, но запись не сохранена. Удалите ненужные записи.',true);return false;}
  const rowId=id();next.history.push({id:rowId,type,action,name:(snapshot.clientName||snapshot.title||names[type]).slice(0,200),createdAt:new Date().toISOString(),data:snapshot,profile:type==='mail'?undefined:savedProfile|| (type==='editor'?Object.fromEntries(profileKeys.filter(key=>key in snapshot).map(key=>[key,snapshot[key]])):profile())});
  if(write(next)){renderHistory();return rowId;}return false;
 };
 let archiveRows=[];
 const fileNames={editor:'Выписка по сделкам',account:'Выписка по счёту',withdrawal:'Вывод на банковский счёт',transfer:'Перевод на банк. счёт',contracts:'Договор',mail:'Письмо'};
 function refreshArchive(){if(!window.EstrattoArchive)return;window.EstrattoArchive.list().then(rows=>{archiveRows=rows;renderHistory();}).catch(()=>{});}
 document.addEventListener('estratto:archive',refreshArchive);
 function pdfButton(fileId){return button('Скачать PDF',()=>window.EstrattoArchive.download(fileId).catch(error=>notice(error.message,true)),'primary');}
 function renderHistory(){
  const list=$('history-list'),query=$('history-search').value.trim().toLocaleLowerCase(),filter=$('history-filter').value;list.replaceChildren();
  const linked=new Map(archiveRows.filter(row=>row.historyId).map(row=>[row.historyId,row]));
  const files=archiveRows.filter(row=>!row.historyId||!library.history.some(h=>h.id===row.historyId));
  $('history-total').textContent=library.history.length+files.length;
  const items=[...library.history.map(row=>({kind:'history',row,at:row.createdAt,type:row.type,search:[row.name,row.data.publicId,row.data.clientId,row.action,stamp(row.createdAt)]})),...files.map(row=>({kind:'file',row,at:row.createdAt,type:row.type,search:[row.name,row.client,row.publicId,row.filename,row.note,stamp(row.createdAt)]}))];
  const rows=items.filter(item=>(!filter||item.type===filter)&&item.search.some(value=>String(value||'').toLocaleLowerCase().includes(query))).sort((a,b)=>String(b.at).localeCompare(String(a.at)));
  if(!rows.length){const box=document.createElement('div');box.className='library-empty';box.append(symbol('editor'),text('h3',query||filter?'Ничего не найдено':'Здесь появится история'),text('p',query||filter?'Попробуйте другой запрос.':'Скачайте PDF или экспортируйте письмо — запись и сам файл сохранятся здесь автоматически.'));list.append(box);}
  for(const item of rows){
   const card=document.createElement('article');card.className='card library-item history-item';const actions=document.createElement('div');actions.className='library-actions';
   if(item.kind==='history'){const row=item.row,file=linked.get(row.id);if(file)actions.append(pdfButton(file.id));actions.append(button('Открыть копию',()=>switchTo(row.type,row.data,row.profile)),moreMenu([button('Удалить запись',()=>removeRecord('history',row.id),'library-delete')]));card.append(identity(row.name,names[row.type]+' · '+row.action,symbol(row.type)),text('time',stamp(row.createdAt),'library-date'),actions);}
   else{const row=item.row;actions.append(pdfButton(row.id),moreMenu([button('Открыть в браузере',()=>window.EstrattoArchive.preview(row.id).catch(error=>notice(error.message,true))),button('Удалить',()=>{if(confirm('Удалить этот PDF из архива?'))window.EstrattoArchive.remove(row.id).catch(error=>notice(error.message,true));},'library-delete')]));card.append(identity(row.name,(fileNames[row.type]||'Документ')+' · PDF скачан'+(row.note?' · '+row.note:''),symbol(row.type)),text('time',stamp(row.createdAt),'library-date'),actions);}
   list.append(card);
  }
 }
 $('history-search').addEventListener('input',renderHistory);$('history-filter').addEventListener('change',renderHistory);refreshArchive();
 let editingTemplate=null,templateSource=null,usingTemplate=null;
 function resetTemplate(){editingTemplate=null;templateSource=null;$('template-form').reset();$('template-form-title').textContent='Новый шаблон';$('template-cancel').hidden=true;}
 $('template-cancel').addEventListener('click',resetTemplate);
 $('template-form').addEventListener('submit',event=>{
  event.preventDefault();const name=$('template-name').value.trim(),body=$('template-text').value;if(!name||!body.trim())return;
  const data={...(templateSource||current('mail')),title:$('template-title').value,text:body};
  if(templateSource?.text!==body)delete data.runs;
  const next=clone(library),index=next.templates.findIndex(row=>row.id===editingTemplate),row={id:editingTemplate||id(),name,updatedAt:new Date().toISOString(),data};
  if(index>=0)next.templates[index]=row;else next.templates.push(row);
  if(next.templates.length>1000)return notice('Лимит: 1000 шаблонов.',true);
  if(write(next)){resetTemplate();renderTemplates();notice('Шаблон письма сохранён.');}
 });
 document.querySelectorAll('[data-template-token]').forEach(button=>button.addEventListener('click',()=>{const input=$('template-text');input.setRangeText('{{'+button.dataset.templateToken+'}}',input.selectionStart,input.selectionEnd,'end');input.focus();input.dispatchEvent(new Event('input',{bubbles:true}));}));
 function editTemplate(row){editingTemplate=row.id;templateSource=clone(row.data);$('template-name').value=row.name;$('template-title').value=row.data.title||'';$('template-text').value=row.data.text||'';$('template-form-title').textContent='Редактирование шаблона';$('template-cancel').hidden=false;$('template-name').focus();}
 function renderTemplates(){
  const list=$('template-list'),query=$('template-search').value.trim().toLocaleLowerCase();list.replaceChildren();$('template-total').textContent=library.templates.length;
  const rows=library.templates.filter(row=>(row.name+' '+row.data.title).toLocaleLowerCase().includes(query)).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)));
  if(!rows.length){const box=document.createElement('div');box.className='library-empty';box.append(symbol('mail'),text('h3',query?'Ничего не найдено':'Ваш первый шаблон'),text('p',query?'Попробуйте другое название.':'Добавьте текст в форме или сохраните оформленное письмо из редактора.'));list.append(box);}
  for(const row of rows){const item=document.createElement('article');item.className='card library-item template-item';const actions=document.createElement('div');actions.className='library-actions';actions.append(button('Использовать',()=>useTemplate(row)),moreMenu([button('Изменить',()=>editTemplate(row)),button('Удалить',()=>removeRecord('templates',row.id),'library-delete')]));item.append(identity(row.name,row.data.title||'Без заголовка',symbol('mail')),actions);list.append(item);}
 }
 $('template-search').addEventListener('input',renderTemplates);
 const saveTemplate=button('Сохранить как шаблон',()=>{const data=current('mail');if(!String(data.text||'').trim())return notice('Сначала добавьте текст письма.',true);resetTemplate();templateSource=clone(data);$('template-name').value=data.title||'Новый шаблон';$('template-title').value=data.title||'';$('template-text').value=data.text;window.EstrattoNavigate('templates');$('template-name').focus();});
 $('page-mail').querySelector('.draft-toolbar').append(saveTemplate);
 function values(){return {client_name:$('template-use-name').value,company:$('template-use-company').value,amount:$('template-use-amount').value,date:$('template-use-date').value};}
 function previewTemplate(){
  if(!usingTemplate)return;
  try{const data=core.applyTemplate(usingTemplate.data,values());$('template-result-title').textContent=data.title;$('template-result-text').textContent=data.text;$('template-use-message').textContent='Готово к открытию в редакторе письма.';}
  catch(error){$('template-result-title').textContent=usingTemplate.data.title||'';$('template-result-text').textContent=usingTemplate.data.text||'';$('template-use-message').textContent=error.message;}
 }
 function useTemplate(row){
  usingTemplate=row;const used=String((row.data.title||'')+' '+(row.data.text||''));
  for(const [field,input] of [['client_name','template-use-name'],['company','template-use-company'],['amount','template-use-amount'],['date','template-use-date']]){const label=$(input).closest('label');label.hidden=!used.includes('{{'+field+'}}')&&!new RegExp('{{\\s*'+field+'\\s*}}').test(used);}
  for(const row of $('template-use-form').querySelectorAll('.row'))row.hidden=[...row.querySelectorAll('label')].every(label=>label.hidden);const select=$('template-use-client');select.replaceChildren(new Option('Ввести вручную',''));for(const client of library.clients)select.add(new Option(client.name,client.id));select.closest('label').hidden=!library.clients.length;
  $('template-use-name').value='';$('template-use-company').value=current('editor').coName||'';$('template-use-amount').value='';$('template-use-date').value=new Date().toLocaleDateString('it-IT');
  $('template-use-title').textContent=row.name;previewTemplate();$('template-use-dialog').showModal();
 }
 window.EstrattoUseTemplate=preset=>{const data={...current('mail'),title:preset.title,text:preset.text};delete data.runs;useTemplate({id:preset.id||'preset',name:preset.name,data});setTimeout(()=>{const first=[...$('template-use-form').querySelectorAll('label:not([hidden]) input')].find(input=>!input.value);if(first)first.focus();},30);};
 window.EstrattoSavedTemplates=()=>clone(library.templates).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)));
 window.EstrattoOpenSavedTemplate=templateId=>{const row=library.templates.find(item=>item.id===templateId);if(row)useTemplate(row);};
 $('template-use-client').addEventListener('change',event=>{const client=library.clients.find(row=>row.id===event.target.value);if(client)$('template-use-name').value=client.name;previewTemplate();});
 $('template-use-form').addEventListener('input',previewTemplate);
 for(const id of ['template-use-close','template-use-cancel'])$(id).addEventListener('click',()=>$('template-use-dialog').close());
 $('template-use-form').addEventListener('submit',event=>{event.preventDefault();if(!usingTemplate)return;try{const data=core.applyTemplate(usingTemplate.data,values());$('template-use-dialog').close();switchTo('mail',data);}catch(error){$('template-use-message').textContent=error.message;}});
 window.addEventListener('beforeunload',()=>{if(switching)return;for(const type of core.types)if(active(type))saveDraft(type,false,true);});
 render();
 // Compact existing saved copies once the editors are loaded (frees browser storage).
 setTimeout(()=>{if(libraryReadError)return;const before=JSON.stringify(library).length,next=slimLibrary(clone(library));if(JSON.stringify(next).length<before)write(next,true);},600);
})();
