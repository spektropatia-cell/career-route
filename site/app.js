'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyphs={
 route:'M4 20h5a5 5 0 0 0 0-10H7a3 3 0 0 1 0-6h10m-3 3 3-3-3-3M3 18v4',
 sun:'M5 18h14M3 21h18M6 15a6 6 0 0 1 12 0M12 3v3M4 7l2 2m14-2-2 2M1 14h2m18 0h2',
 search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Zm-2 5 5 6',
 book:'M6 3h13v18H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM3 18a3 3 0 0 1 3-3h13M8 7h7m-7 4h4',
 mail:'M3 5h18v14H3ZM3 6l9 7 9-7',
 compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM16.5 7.5l-3 6-6 3 3-6Z',
 chart:'M4 4v16h17M8 16v-4m5 4V8m5 8V5',
 archive:'M3 4h18v4H3Zm2 4v12h14V8m-9 4h4',
 user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2',
 pin:'M12 22S4.5 14 4.5 9a7.5 7.5 0 0 1 15 0c0 5-7.5 13-7.5 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
 lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
 check:'m4 12 5 5L20 6', next:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',
 down:'m6 9 6 6 6-6',plus:'M4 12h16M12 4v16',close:'M5 5l14 14M5 19 19 5',
 out:'M9 5H4v15h15v-5M13 4h7v7m0-7L10 14',
 calendar:'M3 6h18v15H3ZM7 3v5m10-5v5M3 11h18m-14 5h4',
 work:'M3 7h18v14H3ZM9 7V3h6v4M3 12q9 4 18 0M12 12v4',
 chat:'M21 11a9 9 0 0 1-13 8l-5 2 1.5-5A9 9 0 1 1 21 11ZM8 10h8m-8 4h5',
 edit:'M4 20h5L21 8l-5-5L4 15Zm10-15 5 5',
 menu:'M3 6h18M3 12h18M3 18h18',
 save:'M6 3h12v18l-6-4-6 4Z',
 list:'M10 6h11m-11 6h11m-11 6h11M4 6h1m-1 6h1m-1 6h1'
};
function icon(k) {
  return k?`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[k]}"/></svg>`:'';
}
const btn=(t,a,cl='',k='')=>`<button type="button" class="${cl}" data-a="${esc(a)}">${icon(k)}${esc(t)}</button>`;
const submit=t=>`<button type="submit" class="primary">${esc(t)}</button>`;
const link=(t,u,cl='')=>safeURL(u)?`<a class="${cl}" href="${esc(safeURL(u))}" rel="noreferrer noopener" target="_blank">${esc(t)}${icon('out')}</a>`:'';
const options=(names,n)=>names.map((t,i)=>`<option value="${i}" ${+n===i?'selected':''}>${esc(t)}</option>`).join('');
const fmt=(d,full=false)=>d&&!isNaN(Date.parse(d))?new Date(d.length===10?d+'T12:00:00':d).toLocaleDateString('ru-RU',{day:'numeric',month:full?'long':'short',year:full||d.slice(0,4)!==today().slice(0,4)?'numeric':undefined}):'';
const when=d=>d===today()?'Сегодня':d===plus(1)?'Завтра':fmt(d);
const KEY='career-route-14';
let s=fresh(), storageOK=true, broken=false;
try {
  const saved=localStorage.getItem(KEY);
  if(saved) {
    try {s=migrate(JSON.parse(saved));}
    catch {broken=true;}
  }
} catch { storageOK=false; }
const moveCity=()=>s.format===3&&!['норильск','удаленно'].includes(norm(s.city))?s.city:'';
let conditionDraft=conditionOf(s),cityDraft=moveCity();
let page='today',role='person',step=0,edit=false,answers=[...s.answers],goal=s.goal,unsure=!goal&&answers[1]===2;
let selected=0,letterType=0,topic=-1,filter='all',timer,originButton;
const nav=[
 ['today','Мой план','sun'],['journal','Журнал','book'],['stats','Прогресс','chart'],
 ['guide','Карьерный гид','compass'],['letters','Письма и звонки','mail'],['jobs','Где искать','search'],['archive','Архив','archive']
];
const modes=['В Норильске','Удалённо','Вахтой','С переездом','Рассмотрю разные варианты'];
const stages=['Хочу разобраться, с чего начать','Жду ответа на отклик','Меня пригласили на встречу','Собеседование уже прошло','Мне предложили работу','Знаю, кому хочу написать или позвонить'];
const situations=['Ищу первую работу','Сейчас без работы','Меняю профессию','Возвращаюсь после перерыва','Хочу сменить место работы'];
const cityLabel=()=>s.city==='Норильск'?'Норильск':s.city;
function save(event) {
  undoMark=null;
  if(event) s.events=[...s.events,{t:event,date:today()}].slice(-300);
  if(!broken) try{localStorage.setItem(KEY,JSON.stringify(s));storageOK=true;}catch{storageOK=false;}
  if($('storage')) $('storage').textContent=storageText();
  if(!storageOK||broken) $('header').classList.add('warn');
}
function storageText(){
  if(broken) return 'Не удалось прочитать старые данные. Скачайте копию перед сбросом. Новые записи временные.';
  return storageOK?'Записи видны в этом браузере. Используйте учебные данные.':'Сохранение недоступно. Скачайте копию перед закрытием страницы.';
}
function toast(message) {
  clearTimeout(timer);
  $('toast').textContent=message;
  $('toast').className='show';
  timer=setTimeout(()=>$('toast').className='',4000);
}
function modal(title,content) {
  const d=$('dialog');
  if(!d.open) originButton=document.activeElement;
  d.innerHTML=`<div class="row spread"><h2 id="modalName">${esc(title)}</h2><button class="plain" data-a="close" aria-label="Закрыть">${icon('close')}</button></div>${content}`;
  if(!d.open) d.showModal();
  d.scrollTop=0;
}
function closeModal(){if($('dialog').open) $('dialog').close();}
$('dialog').addEventListener('close',()=>{if(originButton?.isConnected) originButton.focus({preventScroll:true});});
function go(to) {
  closeModal();
  role='person';
  page=to;
  render(true);
  if(page==='jobs' && s.ready && !edit) enterSearch();
}
function render(move=false) {
  const onboard=role==='person' && (!s.ready||edit);
  const person=role==='person';
  const date=new Date().toLocaleDateString('ru-RU',{day:'numeric',month:'long',weekday:'long'});
  $('header').innerHTML=`<div class="wrap bar">
    <button class="brand plain" data-a="home"><svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="13" fill="#006962"/><path d="M10 29h10a5 5 0 0 0 0-10h-2a4 4 0 0 1 0-8h8" stroke="#fff" stroke-width="3.3" fill="none" stroke-linecap="round"/><circle cx="29" cy="11" r="4.4" fill="#ffb267"/></svg>Карьерный маршрут</button>
    <div class="row"><span class="place">${icon('pin')}${esc(cityLabel())}</span>
      ${btn(person?(onboard?'Меню':'Профиль'):(role==='coach'?'Консультант':'Руководитель'),'settings','soft',person&&onboard?'menu':'user')}</div></div>
    ${broken||!storageOK?`<div class="warning">${storageText()}</div>`:''}`;
  document.body.classList.toggle('start',onboard);
  $('main').innerHTML=onboard?wizard():!person?staff():`<div class="wrap layout">
    <nav id="nav" aria-label="Разделы">${nav.map(([key,t,k])=>`<button data-a="go:${key}" ${key===page?'aria-current="page"':''}>${icon(k)}${t}${key==='journal'&&queue(s).filter(({j})=>j.date<=today()).length?`<small>${queue(s).filter(({j})=>j.date<=today()).length}</small>`:''}</button>`).join('')}
    <button class="moreMenu" data-a="sections">${icon('menu')}Ещё</button>
    <div class="support">${btn('Вопрос консультанту','ask','text','chat')}</div></nav>
    <div class="content">
    <div class="row spread title"><h1>${nav.find(x=>x[0]===page)[1]}</h1>
     ${page==='today'?`<span class="day">${esc(date)}</span>`:page==='journal'?btn('Добавить запись','conversation','primary','plus'):''}</div>
    ${{today:home,jobs:searchPanel,journal,archive:archivePanel,letters,guide,stats:progress}[page]()}</div></div>`;
  $('footer').innerHTML=`<div class="wrap foot"><span>${icon('lock')}<span id="storage">${storageText()}</span></span><span>Пилотная версия 2.3.1 · Независимый проект</span>${btn('О сервисе и данных','about','text')}</div>`;
  document.title=(onboard?'Знакомство':person?nav.find(x=>x[0]===page)[1]:'Демонстрация')+' — Карьерный маршрут';
  if(move) {
    $('main').focus({preventScroll:true});
    window.scrollTo(0,0);
    const current=document.querySelector('[aria-current]');
    if(current && innerWidth<861 && innerWidth>680) $('nav').scrollLeft=current.offsetLeft-30;
  }
}
function wizard() {
  if(step===3)return `<section class="wrap intro">
    <div class="landscape"><div class="pitch"><h2>Продолжим<br>с этого места</h2><p>Оставим вопросы об опыте на потом. Сейчас важнее понять, с кем и когда вы хотите поговорить.</p></div><img src="north.svg" alt=""></div>
    ${fastForm(answers[4],true)}</section>`;
  const question=['На каком вы этапе?','Какую работу вы ищете?','Что учесть в вашем плане?'][step];
  const intro=['Выберите, с чем нужна помощь сегодня. Если вы уже общаетесь с работодателем, начнём с вашего разговора.',
    'Если вы пока выбираете профессию, начнём с того, что вам нравится делать. Можно пробовать разные направления и сохранять удачные примеры.',
    'Для поиска первой работы пригодится пример из учёбы. При смене профессии посмотрим, какой опыт можно использовать на новом месте.'][step];
  return `<section class="wrap intro">
  <div class="landscape"><div class="pitch"><h2>Ваш карьерный<br>маршрут</h2><p>${intro}</p></div><img src="north.svg" alt=""></div>
  <form id="wizard" class="questions">
    <div class="row spread"><strong>${edit?'Мой профиль':'Знакомство'}</strong><span>${step===0&&!edit?'Начало':'Шаг '+(step+1)+' из 3'}</span></div>
    <div class="meter" aria-hidden="true">${(step===0&&!edit?[0]:[0,1,2]).map(n=>`<i class="${n<=step?'on':''}"></i>`).join('')}</div>
    <h1>${question}</h1>
    ${step===0?`<fieldset aria-label="Этап поиска">${(edit?[0,1,2,3,4]:[0,5,1,2,3,4]).map(i=>`<label class="choice"><input type="radio" name="stage" value="${i}" ${answers[4]===i?'checked':''} required>${stages[i]}</label>`).join('')}</fieldset>`:
     step===1?`<label>Профессия или должность<input id="goal" value="${esc(goal)}" maxlength="100" placeholder="Например, слесарь" list="prof" ${unsure?'disabled':''} required></label>
     <datalist id="prof">${professions.map(p=>`<option value="${esc(p.name)}"></option>`).join('')}</datalist>
     <label class="tick"><input id="unsure" type="checkbox" ${unsure?'checked':''}>Пока не знаю, кем хочу работать</label>
     <label>Где хотите работать?<select id="format">${options(modes,answers[3]??0)}</select></label>
     <label id="moving" ${answers[3]===3?'':'hidden'}>В какой город готовы переехать?<input id="toCity" maxlength="60" value="${esc(cityDraft)}" placeholder="Например, Красноярск" ${answers[3]===3?'required':'disabled'}></label>
     <p class="hint">Внутри сервиса есть вакансии в Норильске. Для других городов и удалённой работы предложим поиск на площадках.</p>`:
     `<label>Какой вариант вам ближе?<select id="situation" required><option value="">Выберите вариант</option>${options(situations,answers[0]??-1)}</select></label>
     <label>Резюме<select id="cv" required><option value="">Выберите вариант</option>${options(['Готово к отправке','Нужно обновить','Пока нет резюме'],answers[2]??-1)}</select></label>
     <label>Какое условие для вас особенно важно?<input id="condition" maxlength="120" value="${esc(conditionDraft)}" placeholder="Например, только дневные смены"></label>
     <small class="note">Можно пока пропустить. Если указать условие, подскажем, как его уточнить у работодателя.</small>`}
    <div class="actions">${step?btn('Назад','prev','plain','back'):''}<button class="primary" type="submit">${step===2?'Открыть мой план':'Продолжить'}${icon('next')}</button></div>
    <small>Для знакомства не нужны имя и телефон. <button class="text" type="button" data-a="skip">${edit?'Отменить изменения':'Открыть план без анкеты'}</button></small>
  </form></section>`;
}
function rememberStep(){
  if(step===0 && document.querySelector('input[name=stage]:checked')) answers[4]=+$('wizard').elements.stage.value;
  if(step===1) {goal=$('goal').value.trim();unsure=$('unsure').checked;answers[1]=unsure?2:0;answers[3]=+$('format').value;cityDraft=$('toCity').value.trim();}
  if(step===2) {
    conditionDraft=$('condition').value.trim();
    if($('situation').value!=='') answers[0]=+$('situation').value;
    if($('cv').value!=='') answers[2]=+$('cv').value;
  }
}
function nextStep() {
  rememberStep();
  if(step===0&&!edit&&answers[4]>0){step=3;render(true);return;}
  if(step===1&&!unsure&&!goal) return invalid('goal','Укажите профессию или отметьте, что пока выбираете.');
  if(step===1&&!unsure&&!tokens(goal).length) return invalid('goal','Укажите название профессии.');
  if(step===1&&answers[3]===3&&!cityDraft) return invalid('toCity','Укажите город.');
  if(step<2) {step++;render(true);return;}
  if(s.answers[2]!==answers[2]||norm(s.goal)!==norm(goal)) s.done.resume=answers[2]===0;
  if(norm(s.goal)!==norm(goal)||unsure) {s.terms=[];s.salary='';s.goal=unsure?'':goal;}
  if(s.condition!==conditionDraft) s.skipCriterion=false;
  s.needsEntry=answers[4]>0&&!s.jobs.some(j=>active(j)&&j.status!=='Найдена'&&(!goal||matches(j.name,goal)||norm(j.routeGoal)===norm(goal)));
  s.condition=conditionDraft;s.format=answers[3];s.answers=answers;s.ready=true;edit=false;s.paused=false;
  s.city=s.format===1?'Удалённо':s.format===3?cityDraft:'Норильск';
  resetSearch();
  save('Составлен план поиска');go('today');
}
function settings(){
  modal('Меню',`<div class="stack">
    ${role!=='person'?btn('Вернуться к плану','home','','user'):''}
    ${s.ready?btn('Изменить ответы','profile','','edit')+btn(s.paused?'Возобновить поиск':'Приостановить поиск','pause')+btn(s.employed?'Снова ищу работу':'Я вышел на работу','employment'):''}
    ${btn('Данные и резервная копия','about','','lock')}
    <h3>Демонстрация для центра занятости</h3><p class="hint">Эти режимы открывают те же записи на этом устройстве. Авторизации нет.</p>
    ${btn('Консультант','role:coach')+btn('Руководитель','role:lead')}
  </div>`);
}
function about() {
  modal('О сервисе и данных',`<p>Это независимая демонстрация для Норильска. Она не связана с учётной системой центра занятости.</p>
    <p>Профиль, журнал и письма доступны всем, кто пользуется этим браузером на устройстве. Вводите только учебные данные. На общем компьютере удалите их после работы.</p>
    <p>Уведомления видны в разделе «Мой план», когда вы открываете сервис. Письма и отклики отправляете вы. По внешней ссылке площадка получит параметры поиска.</p>
    <div class="actions">${btn('Скачать копию','export','primary')+btn('Загрузить копию','import')}</div>
    <input id="backup" type="file" accept=".json" hidden><p id="fileError" role="alert"></p>
    ${btn('Удалить данные этого сервиса','reset','text danger')}`);
}
function ask() {
  modal('Вопрос консультанту',`<p>Сформулируйте вопрос, чтобы показать его на встрече. Он останется только в этом браузере. Запись на приём через сервис не ведётся.</p>
  <form id="ask"><label>Что вызывает трудности?<textarea id="question" required maxlength="1000" placeholder="Например, как рассказать об опыте после перерыва?">${esc(s.question)}</textarea></label>${submit('Сохранить вопрос')}</form>`);
}

const searchState=()=>({q:s.goal,terms:[...s.terms],city:s.city,min:s.salary||'',dirty:false,all:false});
let draft=searchState(), catalog=null,controller,request=0,results=[],loading=false,error='',limit=8;
function stopSearch(){
  request++;
  controller?.abort();
  loading=false;
  results=[];limit=8;
}
function resetSearch(){stopSearch();draft=searchState();}
function searchPanel(){
  return `<form id="searchForm" class="box">
  <div class="searchline">
    <label>Должность<input type="search" id="query" placeholder="Например, слесарь" value="${esc(draft.q)}" maxlength="100" autocomplete="off"></label>
    <label>Город или формат<input list="cities" id="city" value="${esc(draft.city)}" maxlength="60" required></label>
    <datalist id="cities"><option>Норильск</option><option>Удалённо</option><option>Санкт-Петербург</option><option>Москва</option></datalist>
    <label>Зарплата от, ₽<input id="min" type="number" min="0" max="10000000" value="${esc(draft.min)}" placeholder="Любая"></label>
    <button class="primary" type="submit">${icon('search')}Найти</button>
  </div>
  <div id="variants">${suggestions()}</div>
  <div class="row spread"><small>Ищем по целым словам в названии. Если указать сумму, покажем только вакансии с известной зарплатой от этой суммы.</small>
  ${btn('Все вакансии Норильска','all','text')}</div></form>
  <div id="results" aria-live="polite"></div>`;
}
function suggestions(){
  if(!draft.q.trim()) return '';
  const variants=[draft.q.trim(),...candidates(draft.q,(catalog?.items||[]).filter(x=>x&&ageClass(x)!=='expired'))];
  const chosen=draft.terms.length?draft.terms:[draft.q.trim()];
  for(const name of chosen) if(!variants.some(t=>norm(t)===norm(name))) variants.push(name);
  return `<details id="expand" ${draft.dirty||chosen.length>1?'open':''}><summary>Уточнить названия должностей</summary><p class="hint">Можно выбрать несколько должностей. Если нужна конкретная специальность, снимите галочку с общего названия.</p><div class="pills">${variants.map(t=>`<label class="pill"><input type="checkbox" name="term" value="${esc(t)}" ${chosen.some(x=>norm(x)===norm(t))?'checked':''}>${esc(t)}</label>`).join('')}</div></details>`;
}
function invalidate(target) {
  stopSearch();
  draft.dirty=true;draft.all=false;
  draft.q=$('query').value;draft.min=$('min').value;draft.city=$('city').value;
  if(target==='query') {
    draft.terms=draft.q.trim()?[draft.q.trim()]:[];
    $('variants').innerHTML=suggestions();
  }
  draft.terms=Array.from(document.querySelectorAll('input[name=term]:checked'),x=>x.value);
  $('results').innerHTML='<p class="box">Параметры изменились. Нажмите «Найти», чтобы обновить результаты.</p>';
}
function enterSearch(){
  if(draft.dirty) {$('results').innerHTML='<p class="box">Нажмите «Найти», чтобы применить изменения.</p>';return;}
  if(!draft.q.trim()&&!draft.all) {
    $('results').innerHTML=`<section class="box"><h2>Пока выбираете направление?</h2><p>Можно начать с того, какие задачи вам нравится решать. Покажем несколько профессий для сравнения.</p>${btn('Выбрать занятие','topic:0','primary')}</section>`;
    return;
  }
  if(!draft.terms.length && draft.q.trim()) draft.terms=[draft.q.trim()];
  loadJobs();
}
function runSearch(all=false) {
  if(all) {
    draft={q:'',min:'',city:'Норильск',terms:[],dirty:false,all:true};
    render();
  } else {
    const q=$('query').value.trim(), city=$('city').value.trim();
    if(!city) return invalid('city','Введите город или выберите «Удалённо».');
    const terms=Array.from(document.querySelectorAll('input[name=term]:checked'),x=>x.value);
    if(q&&!tokens(q).length) return invalid('query','Введите название должности.');
    if(q&&!terms.length) { $('expand').open=true;return invalid('query','Отметьте хотя бы одно название ниже.'); }
    if(!q&&norm(city)!=='норильск') return invalid('query','Для поиска на других площадках укажите должность.');
    draft={q,city,terms,min:$('min').value,dirty:false,all:!q};
  }
  loadJobs();
}
async function loadJobs() {
  stopSearch();
  const id=request;
  error='';catalog=null;loading=true;
  if($('expand')) $('expand').open=draft.terms.length>1;
  showResults();
  if(norm(draft.city)!=='норильск') {loading=false;showResults();return;}
  const current=new AbortController();controller=current;
  const time=setTimeout(()=>current.abort(),12000);
  try {
    let data;
    if(location.protocol==='file:' && window.localCatalog) data=window.localCatalog;
    else {
      const r=await fetch('./vacancies.json',{cache:'no-store',signal:current.signal});
      if(!r.ok) throw Error();
      data=await r.json();
    }
    if(id!==request) return;
    if(!Array.isArray(data?.items) || data.items.some(x=>!x||typeof x.name!=='string')) throw Error();
    catalog=data;
    results=search(data.items.filter(x=>x&&ageClass(x)!=='expired'),draft.terms,draft.min,draft.city);
    results.sort((a,b)=>Number(ageClass(a)==='check')-Number(ageClass(b)==='check')||
      Number(norm(b.name)===norm(draft.q))-Number(norm(a.name)===norm(draft.q)));
  } catch {
    if(id===request) error='Не удалось открыть список работодателей. Проверьте соединение или перейдите к поиску на площадках ниже.';
  } finally {
    clearTimeout(time);
    if(id===request) {
      loading=false;
      if(page==='jobs'&&$('variants')) $('variants').innerHTML=suggestions();
      showResults();
    }
  }
}
function resultCard(j,i) {
  const existing=s.jobs.findIndex(x=>x.id===j.id);
  const old=ageClass(j)==='check';
  const date=j.period?new Date(j.period+'-10').toLocaleDateString('ru-RU',{year:'numeric',month:'long'}):'';
  return `<article class="result"><div><h3>${esc(j.name)}</h3>
    <p>${esc(j.company)} · ${esc(j.address)}${j.unit?'<br>'+esc(j.unit):''}</p>
    <small>${esc(j.salary||'Зарплата не указана')} · ${date?'Список за '+date+', строка '+esc(j.row):'Страницу проверили '+fmt(j.checked)}</small>
    ${old?'<small class="late">Набор может быть завершён.</small>':''}
    <div class="row">${link(j.document?'Сайт работодателя':'Открыть вакансию',j.url)}${link('Список в Excel',j.document)}</div></div>
    ${existing<0?btn('Сохранить','pick:'+i,'soft','save'):btn(active(s.jobs[existing])?'В журнале':'В архиве','job:'+existing,'text','check')}</article>`;
}
function showResults() {
  if(page!=='jobs'||!$('results')) return;
  if(loading) {$('results').innerHTML='<div class="box">Проверяем список работодателей…</div>';return;}
  const local=norm(draft.city)==='норильск', rows=catalog?.items||[];
  const eligible=rows.filter(x=>x&&ageClass(x)!=='expired');
  const unknown=Number(draft.min)>0 && search(eligible,draft.terms).some(x=>!x.min);
  const recent=results.filter(x=>ageClass(x)==='recent').length;
  const failed=Object.values(catalog?.sources||{}).some(v=>['unavailable','cached'].includes(v.state));
  const msg=!local?'Этот каталог охватывает Норильск. Используйте подборки ниже и проверьте регион на площадке.':
    error||(!rows.length?'Сейчас нам не удалось получить списки работодателей. Попробуйте поиск на площадках ниже.':
      !eligible.length?'Список давно не обновлялся. Мы скрыли старые записи. Проверьте вакансии на сайтах работодателей.':
      !results.length?'В доступных списках нет совпадений. Попробуйте другое название или посмотрите предложения на площадках ниже.':'');
  const exploring=draft.q&&(norm(draft.q)!==norm(s.goal)||norm(draft.city)!==norm(s.city)||Number(draft.min)!==Number(s.salary)||draft.terms.map(norm).join()!==(s.terms.length?s.terms:[s.goal]).map(norm).join());
  const context=exploring?`<section class="strip"><span>${esc(s.goal?'Пробный поиск. Ваша цель сохранена.':'Вы пока выбираете профессию.')}</span>${btn('Сделать этот поиск моей целью','useQuery','text')}</section>`:
    (conditionOf(s)?`<section class="strip"><span>Ваше условие — <strong>${esc(conditionOf(s))}</strong>. Подтвердите его у работодателя.</span>${btn('Мой план','go:today','text')}</section>`:'');
  $('results').innerHTML=`${context}<section class="box listing"><div class="row spread"><h2>${draft.all?'Все должности':'Поиск по названию'}${results.length?' · '+results.length:''}</h2>
  ${local?btn('Проверить список','refresh','text'):''}</div>
  ${draft.terms.length?`<p class="hint">${esc(draft.terms.join(' / '))} · ${esc(draft.city)}</p>`:''}
  ${failed?'<p class="hint">Не все источники ответили. Показываем доступные данные.</p>':''}
  ${error||msg?`<p>${esc(msg)}</p>`:''}
  ${unknown?`<p>Часть работодателей не указала минимальную зарплату. ${btn('Показать без ограничения','noMin','text')}</p>`:''}
  ${results.slice(0,limit).map((j,i)=>(i===recent?'<div class="notice"><strong>Нужно уточнить актуальность</strong><br>Эти записи из прошлой подборки. На сайте работодателя проверьте, продолжается ли набор.</div>':'')+resultCard(j,i)).join('')}
  ${results.length>limit?btn('Показать ещё','more','soft'):''}
  ${local&&rows.length?`<details><summary>Откуда данные и когда их проверяли</summary><p>Автоматическая проверка запланирована четыре раза в сутки. Дата проверки показывает, когда удалось прочитать страницу. Работодатель может закрыть вакансию раньше.</p>
    ${Object.entries(catalog.sources||{}).filter(([,v])=>v?.state&&v.state!=='external').map(([n,v])=>`<p>${esc(n)} — ${{ok:'список получен',previous_month:'список за прошлый месяц',cached:'последняя копия',unavailable:'нет ответа',expired:'старый список скрыт'}[v.state]||'нет данных'}${v.last_ok?' · '+esc(new Date(v.last_ok).toLocaleString('ru-RU')):''}</p>`).join('')}</details>`:''}
  </section>${results.length?`<details class="box external"><summary>Другие площадки и работодатели</summary>${external()}</details>`:external()}`;
}
function external(){
  if(!draft.terms.length) return `<div class="box"><h2>Ищете другую должность?</h2><p>Укажите профессию выше, чтобы открыть подборки на других площадках.</p>${btn('Указать должность','focus','soft')}</div>`;
  const terms=draft.terms,city=norm(draft.city),remote=city==='удаленно',local=city==='норильск';
  const area={'норильск':'246','санкт-петербург':'2','москва':'1','красноярск':'54'}[city];
  const q=terms.map(t=>'"'+t.replace(/"/g,'')+'"').join(' OR ');
  const p=new URLSearchParams({text:q,search_field:'name'});
  if(area) p.set('area',area);
  if(remote) p.set('work_format','REMOTE');
  if(!remote && s.format===2) p.set('schedule','flyInFlyOut');
  if(draft.min) p.set('salary',draft.min);
  const group=norm(terms.join(' '));
  const cards=[
   ['hh.ru','https://'+(local?'norilsk.':'')+'hh.ru/search/vacancy?'+p,area||remote?'Выбранные должности. Проверьте фильтры.':'Выберите нужный город на сайте.'],
   ['Работа.ру','https://'+(local?'norilsk.':'')+'rabota.ru/vacancy/'+encodeURIComponent(terms[0])+'/',terms[0]+(local?' · Норильск':' · уточните регион')],
   ['SuperJob',local?'https://norilsk.superjob.ru/vacancy/search/?keywords='+encodeURIComponent(terms[0]):'https://www.superjob.ru/vacancy/search/?keywords='+encodeURIComponent(terms[0]),terms[0]+' · возможна проверка при входе'],
   ['Finder','https://finder.work/','Введите название и проверьте формат работы.']
  ];
  const tech=/разработ|дизайн|програм|аналит|поддержк|тестиров/;
  if(tech.test(group)) cards.push(['Хабр Карьера','https://career.habr.com/vacancies?q='+encodeURIComponent(terms[0]),'Цифровые профессии']);
  const employers=[];
  if(local) {
    employers.push(['Норникель','https://career.nornickel.ru/vacancies/norilsk/','Список по Норильску']);
    if(/авиа|водител|диспетч|кладов|слесар|элект|аэропорт|инженер|грузчик/.test(group))
      employers.push(['Аэропорт Норильск','https://www.airport-norilsk.ru/vacansies/otkrytye-vakansii/','Список и порядок обращения']);
    if(/слесар|сварщик|токарь|электромехан|инженер/.test(group))
      employers.push(['Снабремсервис','https://iksrs.ru/vacancy#norilsk','Раздел «Норильск»']);
    if(/кадр|бухгалтер|эконом|юрис|управлен|делопроизвод/.test(group))
      employers.push(['Администрация города','https://www.xn--h1aecgfmj1g.xn--p1ai/power/personnel-policy/municipal_service_1.php','Проверьте ограничения на приём']);
  }
  if(tech.test(group)||remote||/кадр|бухгалтер|эконом|оператор/.test(group)) employers.push(['Яндекс','https://yandex.ru/jobs/','Специалисты и поддержка'],['Т-Банк','https://www.tbank.ru/career/','Офис и удалённая работа']);
  if(/водител|курьер|склад|кладов|логист|разработ/.test(group)) employers.push(['Ozon','https://career.ozon.ru/','Логистика и технологии']);
  const links=xs=>`<div class="links">${xs.map(([n,u,d])=>`<div>${link(n,u)}<small>${esc(d)}</small></div>`).join('')}</div>`;
  return `<section class="box"><h2>Поиск на площадках</h2><p>Вы ищете «${esc(terms.join(', '))}». Сайты откроются в новой вкладке. Условия и количество вакансий могут отличаться.</p>
    ${links(cards)}${employers.length?`<h3>У работодателей</h3><p>Здесь общие списки. Наличие вашей должности нужно проверить.</p>${links(employers)}`:''}
    <div class="row spread"><p>Нашли вакансию на другом сайте?</p>${btn('Добавить в журнал','add','soft','plus')}</div></section>`;
}

function tile(j,i){
  return `<article class="result"><div><small>${esc(j.noReply?'Завершено без ответа':isSaved(j)?'Отложено без срока':labelFor(j.status))}</small><h3>${esc(j.name)}</h3>
    ${j.company?`<p>${esc(j.company)}</p>`:''}
    ${conditionOf(s)&&active(j)?`<small class="${decision(s,j)===2?'late':''}">${['Уточнить','Подходит','Не подходит'][decision(s,j)]} · ${esc(conditionOf(s))}</small>`:''}
    ${active(j)&&j.date?`<p class="${j.date<today()?'late':''}">${when(j.date)} · ${plans[j.status][0]}</p>`:''}</div>
    <div class="tileActions">${decideNext(j,i)}${btn('Открыть запись','job:'+i,'text')}</div></article>`;
}
function journal(){
  const rows=s.jobs.map((j,i)=>({j,i})).filter(({j})=>active(j)).sort((a,b)=>(a.j.date||'9999').localeCompare(b.j.date||'9999'));
  const visible=rows.filter(({j})=>filter==='all'||(filter==='due'?j.date&&j.date<=today():filter==='saved'?isSaved(j):filter==='waiting'?isWaiting(j):j.status===filter));
  return `<section class="box"><p>Откройте запись, чтобы отметить ответ работодателя, проверить условия или выбрать дату следующего шага.</p>
    ${rows.length?`<div class="row">${[['all','Все'],['due','Пора сделать'],['saved','На потом'],['waiting','Жду ответа']].map(([key,t])=>btn(t,'filter:'+key,filter===key?'primary':'soft')).join('')}</div>
    ${visible.map(({j,i})=>tile(j,i)).join('')||'<p>Таких записей пока нет.</p>'}`:
    `<h2>С кем хотите поговорить?</h2><p>Запишите договорённость или подготовьте первое обращение. Ссылка на вакансию не нужна.</p>
    ${btn('Подготовить обращение','fast:5','soft','chat')} ${btn('Открыть архив','go:archive','text')}`}</section>`;
}
function archivePanel(){
  return `<section class="box"><p>Здесь остаются отказы и завершённые отклики. Можно посмотреть историю или вернуть вакансию в работу.</p>
    ${s.jobs.map((j,i)=>active(j)?'':tile(j,i)).join('')||'<h2>Архив пока пуст</h2>'+btn('Перейти в журнал','go:journal','soft')}</section>`;
}
const statusForStage=['Найдена','Отклик отправлен','Приглашение','Собеседование','Предложение'];
function openJob(i,stage=false){
  const j=s.jobs[i], st=j?.status||(stage?statusForStage[s.answers[4]]:'Найдена');
  const inactive=j&&!active(j);
  const proof=j&&matches(j.name,j.routeGoal??s.goal)?careerBook(s,j):null;
  const title=j?j.name:'Добавить запись';
  const date=j?.date??(st==='Найдена'?'':due(st));
  modal(title,`${j?`<p>${esc(j.company)}${j.unit?' · '+esc(j.unit):''}</p>
    <div class="row">${link('Открыть объявление',j.url)}${link('Excel, строка '+j.row,j.document)}</div>`:''}
    ${inactive?`<p>В архиве · ${esc(labelFor(j.status))}</p><p class="pre">${esc(j.note)}</p><div class="actions">${btn('Вернуть в журнал','restore:'+i,'primary')}${btn('Подготовить письмо','write:'+i)}</div>`:
    `<form id="jobForm" data-index="${i}">
      ${!j?`<label>Должность<input id="name" required maxlength="200" value="${esc(page==='jobs'&&draft.q?draft.q:s.goal)}" placeholder="Например, бухгалтер"></label>`:''}
      <label>Работодатель<input id="company" value="${esc(j?.company)}" maxlength="200" placeholder="Можно указать позже"></label>
      ${!j?.url?`<label>Ссылка на объявление, если есть<input type="url" id="url" placeholder="https://…" maxlength="1600"></label>`:''}
      <label>Что произошло?<select id="status">${options(labels,statuses.indexOf(st))}</select></label>
      <div id="follow">${follow(st,date)}</div>
      ${fitBlock(j)}
      ${j?.talk?`<label>Вопрос к встрече<textarea rows="2" maxlength="600" id="talkNote">${esc(j.talk)}</textarea></label>`:''}
      <details class="prep"><summary>Подходит ли мне эта вакансия?</summary>
        <p>Проверьте обязательные требования, график и дорогу. Если чего-то не хватает в объявлении, запишите вопрос работодателю.</p>
        <label>Что нужно уметь<textarea rows="2" maxlength="800" id="requirement" placeholder="Например, читать технические чертежи">${esc(j?.requirement)}</textarea></label>
        ${proof?`<div class="notice"><strong>Ваш пример из плана</strong><p class="pre">${esc(proof.text)}</p>${btn('Вставить в эту запись','reuse:'+i,'text')}</div>`:''}
        <label>Чем я могу это подтвердить<textarea rows="2" maxlength="1500" id="example" placeholder="${esc(promptFor(j?.name||s.goal)[1])}">${esc(j?.example)}</textarea></label>
        <small>Этот пример появится в новом письме по этой вакансии. Чтобы обновить старый черновик, нажмите «Собрать заново» в разделе «Письма».</small>
      </details>
      <label>Заметки<textarea id="notes" rows="2" placeholder="Например, время встречи или вопрос об оплате" maxlength="3000">${esc(j?.note)}</textarea></label>
      <div class="actions">${submit('Сохранить в журнале')}${j?btn('Сохранить и написать письмо','saveWrite','','mail'):''}</div></form>`}
    ${j?`<details><summary>История действий</summary>${(j.history||[]).slice().reverse().map(h=>`<p>${fmt(h.date)} · ${esc(labelFor(h.status))}${h.next?' · следующее дело '+fmt(h.next):''}</p>`).join('')||'<p>Нет записей</p>'}</details>
      ${!inactive?btn('Перенести в архив','archive:'+i,'text'):''}`:''}`);
}
function follow(st,date){
  const [name,n,hint]=plans[st];
  if(st==='Найдена')return `<section class="notice"><label>Когда вернуться к записи<input id="due" type="date" value="${esc(date)}"></label><small id="dateText">${date?dateText(date):'Без даты запись останется в журнале и не попадёт в список дел.'}</small><div class="row">${btn('Взять на сегодня','date:0','text')}${btn('Оставить без срока','noDue','text')}</div></section>`;
  return `<section class="notice"><strong>${name}</strong><p>${hint}</p>
    ${n===null?'':`<label>${dateLabels[st]||'Когда вернуться к записи'}<input type="date" id="due" required value="${esc(date)}"></label>
      <small id="dateText">${dateText(date)}</small>
      <div class="row">${[0,1,3,7].map((n,i)=>btn(['Сегодня','Завтра','Через 3 дня','Через неделю'][i],'date:'+n,'text')).join('')}</div>`}</section>`;
}
function dateText(date) {
  return date?(date<today()?'Дата прошла. Дело появится в плане сразу.':fmt(date,true)+' дело появится в разделе «Мой план».')+' Проверьте план сами, уведомлений на телефон нет.':'Выберите дату, чтобы добавить дело в план.';
}
function invalid(id,msg) {
  const el=$(id);el.setCustomValidity(msg);el.reportValidity();el.setCustomValidity('');
}
function saveJob(andWrite=false) {
  if(!$('jobForm').reportValidity()) return;
  let i=+$('jobForm').dataset.index;
  const st=statuses[+$('status').value],date=$('due')?.value||'';
  const url=$('url')?.value.trim();
  if(url&&!safeURL(url)) return invalid('url','Укажите ссылку, начинающуюся с https:// или http://.');
  const company=$('company').value.trim(),name=$('name')?.value.trim();
  if(i<0) {
    if(!tokens(name).length) return invalid('name','Укажите должность.');
    if(url&&s.jobs.some(j=>j.url===safeURL(url)&&norm(name)===norm(j.name))) return invalid('url','Эта вакансия уже есть в журнале или архиве.');
    i=s.jobs.push({name,routeGoal:matches(name,s.goal)?s.goal:name,id:'user:'+Date.now(),drafts:{}})-1;
  }
  const j=s.jobs[i];
  if(url) j.url=safeURL(url);
  if($('talkNote')) j.talk=$('talkNote').value.trim();
  j.company=company;j.note=$('notes').value;rememberFit(j);
  j.requirement=$('requirement').value.trim();j.example=$('example').value.trim();
  if(st==='Найдена'&&$('fitValue')&&+$('fitValue').value)j.direct=false;
  change(j,st,date);
  if(st!=='Найдена'&&belongs(s,j)){s.needsEntry=false;s.answers[4]=0;}
  if(st==='На работе') {if(!s.employed)s.done.guide6=false;s.employed=true;s.paused=false;}
  save('Журнал · '+labelFor(st));
  filter='all';
  if(andWrite && decision(s,j)===2) {
    go('today');return toast('Вы отметили, что условие не подходит. Письмо по-прежнему доступно в журнале.');
  }
  if(andWrite) return openLetter(i);
  go(j.archived?'archive':isSaved(j)?'journal':'today');
  toast(date?'В плане на '+fmt(date)+' — '+plans[st][0].toLowerCase()+'.':j.archived?'Запись в архиве':'Результат сохранён');
}
function pick(i) {
  const x=results[i];
  if(!x||s.jobs.some(j=>j.id===x.id)) return;
  const j={...x,routeGoal:draft.q||s.goal,note:'',drafts:{}};
  change(j,'Найдена','');
  const idx=s.jobs.push(j)-1;
  filter='all';save('Вакансия добавлена в журнал');
  showResults();
  modal('Сохранено в журнале',`<h3>${esc(j.name)}</h3><p>${esc(j.company)}</p>
    <p>У записи пока нет срока. Чтобы заняться ей сегодня, выберите «Взять в работу».</p>
    <div class="actions">${btn('Взять в работу','begin:'+idx,'primary')+btn('Оставить на потом','close')+btn('Открыть запись','job:'+idx,'text')}</div>`);
}
const letterNames=['Сопроводительное письмо','Напомнить об отклике','После собеседования','Уточнить причину отказа','Согласовать встречу','Уточнить условия','Первый разговор'];
function typeFor(st){return [0,1,1,4,4,2,5,5,5,3,3,6][statuses.indexOf(st)]??0;}
function openLetter(i,type){
  selected=i;letterType=type??(s.jobs[i].status==='Найдена'&&s.jobs[i].direct&&!s.jobs[i].drafts?.[0]?.trim()?6:typeFor(s.jobs[i].status));go('letters');
}
function template(j,type){
  const name='«'+j.name+'»';
  if(type===6){
    const condition=conditionOf(s);
    const question=condition&&decision(s,j)!==1?(norm(j.criterion)===norm(condition)&&j.interviewQuestion||priorityQuestion(condition)):'Какие задачи предстоит решать в первые недели?';
    return 'Здравствуйте! Подскажите, пожалуйста, идёт ли у вас набор на должность '+name+'? '+question+' Кому можно отправить резюме?';
  }
  const proof=(personalExample(s,j)||'').trim();
  return 'Здравствуйте!\n\n'+[
    'Меня заинтересовала вакансия '+name+'. '+(proof?proof:'Хочу подробнее узнать о задачах на этой должности.')+'\n\nМогу рассказать о своём опыте на встрече. Подскажите, когда вам удобно поговорить?',
    'Пишу по поводу моего отклика на вакансию '+name+'. Подскажите, пожалуйста, продолжается ли подбор и удалось ли посмотреть моё резюме?',
    'Спасибо за встречу по вакансии '+name+'. Подскажите, пожалуйста, когда можно ожидать решения и нужны ли дополнительные сведения?',
    'Спасибо за ответ по вакансии '+name+'. Если есть возможность, подскажите, какого опыта или навыка мне не хватило. Это поможет мне подготовиться к следующим встречам.',
    'Спасибо за приглашение на собеседование по вакансии '+name+'. Подскажите, пожалуйста, в какое время и в каком формате пройдёт встреча. Что стоит подготовить?',
    'Спасибо за предложение по вакансии '+name+'. Хочу уточнить сумму на руки, график и предполагаемую дату выхода. До какого числа нужно дать ответ?'
  ][type];
}
function letters(){
  const j=s.jobs[selected];
  if(!j) return `<section class="box"><h2>С кем хотите связаться?</h2><p>Можно написать напрямую или позвонить, даже если у вас нет ссылки на объявление.</p>${btn('Подготовить обращение','fast:5','primary')} ${btn('Где искать работу','target','text')}</section>`;
  return `<section class="box"><div class="fields">
    <label>Должность и работодатель<select id="letterJob">${options(s.jobs.map(x=>x.name+(x.company?' · '+x.company:'')),selected)}</select></label>
    <label>Задача<select id="letterType">${options(letterNames,letterType)}</select></label></div>
    <label>${letterType===6?'Что сказать или написать':'Текст письма'}<textarea id="letter" rows="${letterType===6?5:8}" maxlength="7000">${esc(j.drafts[letterType]??template(j,letterType))}</textarea></label>
    <small>${letterType===6?'Можно прочитать этот текст по телефону или отправить в сообщении. Отметьте ниже, чем закончился разговор.':'Проверьте письмо и отправьте его самостоятельно. Черновик останется в этом браузере.'}</small>
    ${conditionOf(s)&&letterType!==6&&decision(s,j)!==1?`<p class="hint">Перед отправкой проверьте условие «${esc(conditionOf(s))}». Оно не добавлено в письмо.</p>`:''}
    ${letterType===0?'<p>Убедитесь, что пример в письме относится именно к этой должности.</p>':''}
    <div class="actions">${btn('Скопировать текст','copy','primary','mail')+btn('Собрать заново','rebuild','text')+link('Перейти к работодателю',j.url)}</div>
    <p id="copyResult" role="status"></p></section>
    ${afterLetter(j,selected,letterType)}`;
}

const tips=[
  ['Выбор профессии','Какая работа вам ближе? Выберите направление и сравните названия должностей. Это подсказки для поиска.'],
  ['Резюме и примеры опыта','Выберите одно требование из объявления. В двух предложениях опишите, что вы сделали и что изменилось. Подойдёт опыт работы, практики или учёбы. В разделе «Мой план» можно выбрать, добавлять ли этот пример в письма.'],
  ['Перед откликом','Уточните место работы, обязательный разряд и график. Сравните их со своими возможностями. Назовите в письме один подходящий пример из опыта.'],
  ['Собеседование','Выберите сложную задачу из опыта. За минуту расскажите, в чём она состояла, что сделали именно вы и чем всё закончилось. Спросите, как проходит первая неделя и когда ждать решения.'],
  ['Если пришёл отказ','Запишите объяснение работодателя отдельно от собственных предположений. Если причины неизвестны, можно один раз попросить обратную связь. Повторный отклик имеет смысл, когда изменились требования или ваш опыт.'],
  ['Оценка предложения','Сравните сумму на руки и гарантированную часть дохода. Уточните, входят ли северные надбавки в названную сумму, как устроены смены и дорога, есть ли условия возврата выплат за переезд.'],
  ['Первая неделя','Узнайте, к кому обращаться с вопросами и что нужно освоить в первые дни. Договоритесь о короткой встрече с руководителем по итогам недели.']
];
const directions=[
 ['Ремонтировать технику',['Слесарь','Электромеханик','Токарь']],
 ['Работать с документами',['Кадровик','Бухгалтер','Делопроизводитель']],
 ['Помогать людям',['Администратор','Специалист поддержки','Педагог']],
 ['Работать руками',['Швея','Повар','Сварщик']],
 ['Организовывать перевозки',['Водитель','Кладовщик','Диспетчер']],
 ['Работать за компьютером',['Дизайнер','Разработчик','Аналитик']]
];
function guide(){
  return `<section class="box"><p>Выберите задачу. Заметки к каждому шагу сохраняются на этом устройстве.</p>
  ${tips.map(([t,d],i)=>`<details class="topic" ${topic===i?'open':''}><summary>${s.done['guide'+i]?icon('check'):''}${t}</summary><p>${d}</p>
    ${i===1&&s.goal?`<p class="pre">${esc(careerBook(s)?.text||'')}</p>${btn('Мой пример для этой профессии','experience','soft')}`:i===0?directions.map(([name,jobs],n)=>`<div class="direction"><strong>${name}</strong><div class="row">${jobs.map((x,m)=>btn(x,'try:'+n+':'+m,'soft')).join('')}</div></div>`).join(''):
    `<label>${i===1?'Мой пример для резюме и письма':'Моя заметка'}<textarea rows="3" maxlength="2000" data-note="${i}" placeholder="${i===1?'Например, во время практики вёл учёт запчастей и помог сократить время поиска деталей.':'Что хочу запомнить или уточнить'}">${esc(i===1?s.skills20:s['memo'+i])}</textarea></label>`}
    <div class="actions">${i===1?btn(s.done.resume?'Вернуться к плану':'Резюме готово','resume','primary'):btn(s.done['guide'+i]&&!(diagnose(s).action==='topic:'+i&&s.reviewed!==diagnose(s).key)?'Снять отметку':'Шаг выполнен','done:'+i,'soft')}
    ${i===1&&s.done.resume?'':i===4?btn('Открыть архив','go:archive','text'):btn('Вернуться к плану','go:today','text')}</div></details>`).join('')}</section>`;
}
function progress(){return report();}
function staff(){
  const n=stats(role==='coach'?diagnose(s).byGoal:s.jobs);
  return `<div class="wrap staff"><div class="row spread"><h1>${role==='coach'?'Консультант':'Руководитель'}</h1>${btn('К соискателю','home','soft','back')}</div>
   <p>Демонстрация на одном устройстве. Здесь видны данные одного профиля. Эти показатели не отражают результаты работы центра занятости.</p>
   <section class="box"><h2>${esc(s.goal||'Профессия пока не выбрана')}</h2>
   <p>${!s.ready?'Знакомство не завершено':s.employed?'Выход на работу подтверждён':s.paused?'Поиск приостановлен':'Идёт поиск работы'}</p>
   <p>${role==='lead'?`Откликов — ${n[1]}. Собеседований — ${n[3]}. Предложений — ${n[4]}. `:''}Время консультаций — ${Number(s.minutes)||0} мин.</p>
   <p>${s.help?'Есть вопрос к консультанту.':'Открытых вопросов нет.'}</p>
   ${role==='coach'?`<div class="notice"><strong>К встрече</strong><p class="pre">${esc(summaryFor(s))}</p><strong>Ближайшее действие</strong><p>${esc(planFor(s).title)}</p></div><form id="consult">
    <label>Рекомендация<textarea required id="advice" maxlength="2000">${esc(s.advice)}</textarea></label>
    <label>Длительность встречи в минутах<input id="minutes" type="number" min="0" max="240" required value="0"></label>
    ${submit('Сохранить в плане соискателя')}</form>
    <h3>Последние действия</h3>${s.events.slice(-20).reverse().map(e=>`<p>${esc(e.date)} · ${esc(e.t)}</p>`).join('')}`:''}</section></div>`;
}
function download() {
  const blob=new Blob([broken?localStorage.getItem(KEY):JSON.stringify(s,null,2)],{type:'application/json'});
  const el=document.createElement('a');
  el.href=URL.createObjectURL(blob);el.download='career-route-'+today()+'.json';el.click();
  setTimeout(()=>URL.revokeObjectURL(el.href),5000);
}
function restart(next) {
  s=next;conditionDraft=conditionOf(s);cityDraft=moveCity();step=selected=letterType=0;edit=broken=false;topic=-1;filter='all';
  answers=[...s.answers];goal=s.goal;unsure=!goal&&answers[1]===2;
  resetSearch();save();go('today');
}
async function restore(file){
  if(!file) return;
  try {
    if(file.size>4000000) throw Error();
    const data=migrate(JSON.parse(await file.text()));
    if(!['goal','city'].every(k=>typeof data[k]==='string')||data.jobs.some(j=>j.history.some(h=>!h||typeof h.status!=='string'))||data.events.some(e=>!e)) throw Error();
    if(confirm('Заменить текущий план копией? В ней записей — '+data.jobs.length+'.')) restart(data);
  } catch { if($('fileError')) $('fileError').textContent='Не удалось открыть копию. Выберите файл JSON, сохранённый из профиля.'; }
}
document.addEventListener('input',e=>{
  const el=e.target,id=el.id;
  if(['query','min','city'].includes(id)||el.name==='term') invalidate(id);
  if(id==='due') $('dateText').textContent=dateText(el.value);
  if(id==='letter') {s.jobs[selected].drafts[letterType]=el.value;save();}
  if(el.dataset.note) {if(el.dataset.note==='1')s.skillsGoal=s.goal;s[el.dataset.note==='1'?'skills20':'memo'+el.dataset.note]=el.value;save();}
});
document.addEventListener('change',e=>{
  const el=e.target;
  switch(el.id){
    case 'knownTime':
      $('timeBox').hidden=!el.checked;$('meetWhen').disabled=!el.checked;$('meetWhen').required=el.checked;
      $('checkBox').hidden=el.checked;$('checkWhen').disabled=el.checked;$('dateTip').hidden=el.checked;
      return;
    case 'format':{
      const moving=el.value==='3';
      $('moving').hidden=!moving;$('toCity').disabled=!moving;$('toCity').required=moving;
      break;
    }
    case 'unsure':$('goal').disabled=el.checked;break;
    case 'status': {
      const st=statuses[+el.value],current=s.jobs[+$('jobForm').dataset.index];
      $('follow').innerHTML=follow(st,current?.status===st?current.date:st==='Найдена'?'':due(st));break;
    }
    case 'letterJob':openLetter(+el.value);break;
    case 'letterType':letterType=+el.value;render();break;
    case 'backup':restore(el.files[0]);break;
  }
});
document.addEventListener('submit',e=>{
  e.preventDefault();
  switch(e.target.id){
    case 'fastStart':return saveFast();
    case 'sentForm':return recordSent();
    case 'outcomeForm':return recordOutcome();
    case 'adopt':return addPersonal(true);
    case 'reviewForm':return addPersonal(false);
    case 'wizard':return nextStep();
    case 'stepForm':return saveMyStep(false);
    case 'experienceForm':return saveExperience();
    case 'criterionForm':
      return setCriterion($('criterion').value.trim());
    case 'meeting':{
      const current=s.jobs[Number(e.target.dataset.index)];
      if(!$('talk').value.trim()) return invalid('talk','Запишите вопрос.');
      current.talk=$('talk').value.trim();save('Подготовлен вопрос на встречу');go('today');return toast('Вопрос сохранён в записи о вакансии');
    }
    case 'searchForm':return runSearch();
    case 'jobForm':return saveJob();
    case 'consult':
      if(!$('advice').value.trim()) return invalid('advice','Напишите рекомендацию.');
      s.advice=$('advice').value.trim();s.minutes=Number(s.minutes||0)+Number($('minutes').value);
      s.help=false;save('Получена рекомендация');render();return toast('Рекомендация сохранена в этом браузере');
    case 'ask':
      if(!$('question').value.trim()) return invalid('question','Запишите вопрос.');
      s.question=$('question').value.trim();s.help=true;save('Подготовлен вопрос');go('today');return toast('Вопрос сохранён в плане');
  }
});
document.addEventListener('click',async e=>{
  const target=e.target.closest('[data-a]');
  if(!target) return;
  const [action,value,arg]=target.dataset.a.split(':'),i=Number(value);
  switch(action) {
    case 'sections':return modal('Все разделы',`<div class="stack">${nav.map(([key,t,k])=>btn(t,'go:'+key,'soft',k)).join('')}${btn('Вопрос консультанту','ask','','chat')}</div>`);
    case 'conversation':return modal('Что хотите записать?',`<div class="stack">
      ${[5,1,2,3,4].map(t=>btn(startingLabels[t],'fast:'+t,'','next')).join('')}
      ${btn('Сохранить на потом','add','soft','save')}</div>`);
    case 'startOver':step=0;return render(true);
    case 'fast':return fastStart(i);
    case 'contact':return chooseContact();
    case 'saved':filter='saved';return go('journal');
    case 'begin':return beginJob(i);
    case 'defer':return deferJob(i);
    case 'noDue':$('due').value='';$('dateText').textContent='Запись останется в журнале без срока.';return;
    case 'enquire':return startEnquiry(i);
    case 'reply':return replyMenu(i);
    case 'result':return outcome(i,statuses[+arg]);
    case 'later':return outcome(i,s.jobs[i].status,true);
    case 'silent':return noAnswer(i);
    case 'undoMark':
      if(undoMark){
        s.jobs[undoMark.i]=undoMark.prev;s.events=undoMark.oldEvents;
        save();go('today');toast('Отметка отменена. Черновик сохранён.');
      }
      return;
    case 'brief':return consultSheet();
    case 'printBrief':return window.print();
    case 'adopt':return adoptAdvice();
    case 'review':return reviewReplies();
    case 'settings':return settings();
    case 'target':resetSearch();return go('jobs');
    case 'condition':return conditionModal();
    case 'skipCriterion':return setCriterion('');
    case 'reuse':{
      const example=careerBook(s,s.jobs[i]);
      if(example && (!$('example').value.trim()||confirm('Заменить текущий пример текстом из плана?'))) {
        $('example').value=example.text;$('example').focus();
      }
      return;
    }
    case 'criterion':$('criterion').value=criteria[i];return $('criterion').focus();
    case 'fit':return expandJob(i,'fit');
    case 'proof':return expandJob(i,'proof');
    case 'interview':return questionFor(i);
    case 'another':return another();
    case 'myStep':return myStep(value==='practice',value==='second');
    case 'finishStep':return saveMyStep(true);
    case 'removeStep':
      if(confirm('Удалить запланированный шаг? Остальные записи сохранятся.')) {
        if($('stepForm').dataset.slot==='0')s.nextStep=s.queuedStep;
        s.queuedStep=null;save('Шаг снят с плана');go('today');
      }
      break;
    case 'experience':return experienceModal();
    case 'resumeReview':return reviewResume();
    case 'useQuery':return useQuery();
    case 'home':edit=false;if(!s.ready)step=0;return go('today');
    case 'go':if(value==='letters'&&s.jobs.length){
      const due=queue(s).find(({j})=>belongs(s,j))||queue(s)[0];
      const activeIndex=s.jobs.findIndex(j=>active(j)&&belongs(s,j));
      return openLetter(due?.i??(activeIndex>=0?activeIndex:Math.max(0,s.jobs.findIndex(active))));
    }
    if(value==='journal') filter='all';if(target.closest('.hero')) resetSearch();return go(value);
    case 'role':role=value;closeModal();return render(true);
    case 'close':return closeModal();
    case 'about':return about();
    case 'ask':return ask();
    case 'export':return download();
    case 'import':return $('backup').click();
    case 'reset':if(confirm('Удалить профиль, письма и журнал из этого браузера? Отменить удаление нельзя.')) {
      try {localStorage.removeItem(KEY);}catch{}
      restart(fresh());
    }break;
    case 'prev':rememberStep();step--;return render(true);
    case 'skip':if(edit){edit=false;return go('today');}
      s.ready=true;s.answers=[];save();return go('today');
    case 'profile':conditionDraft=conditionOf(s);cityDraft=moveCity();answers=[...s.answers];goal=s.goal;unsure=!goal&&answers[1]===2;step=0;edit=true;return go('today');
    case 'pause':s.paused=!s.paused;save();return go('today');
    case 'employment':
      if(confirm(s.employed?'Возобновить план поиска работы?':'Подтвердить выход на работу? Напоминания о поиске будут приостановлены.')){
        s.employed=!s.employed;s.paused=false;s.done.guide6=false;save(s.employed?'Выход на работу подтверждён':'Поиск возобновлён');go('today');
      }break;
    case 'all':return runSearch(true);
    case 'noMin':$('min').value='';return runSearch();
    case 'more':limit+=10;return showResults();
    case 'refresh':return loadJobs();
    case 'focus':return $('query').focus();
    case 'pick':return pick(i);
    case 'job':return openJob(i);
    case 'add':return openJob(-1,value==='stage');
    case 'date':$('due').value=plus(i);$('dateText').textContent=dateText(plus(i));break;
    case 'archive':
      s.jobs[i].archived=true;save('Запись перенесена в архив');go('archive');return toast('Запись перенесена в архив');
    case 'restore':{
      const j=s.jobs[i];j.archived=false;
      const st=['Отказ','Закрыта'].includes(j.status)?'Найдена':j.status;
      change(j,st,st==='Найдена'?'':j.date||due(st));
      filter='all';save('Запись возвращена в журнал');go('journal');return toast('Запись снова в журнале');
    }
    case 'filter':filter=value;return render();
    case 'write':return openLetter(i);
    case 'saveWrite':return saveJob(true);
    case 'rebuild':
      if(confirm('Заменить этот черновик исходным текстом?')){
        delete s.jobs[selected].drafts[letterType];save();render();
      }break;
    case 'copy':{
      const el=$('letter'),out=$('copyResult');
      try{await navigator.clipboard.writeText(el.value);out.textContent='Скопировано. Вставьте письмо в форму отклика.';}
      catch{el.focus();el.select();out.textContent='Текст выделен. Выберите «Копировать» или нажмите Ctrl+C.';}
      break;
    }
    case 'topic':topic=i;go('guide');document.querySelector('.topic[open]')?.scrollIntoView({block:'nearest'});break;
    case 'try':{
      const name=directions[i][1][+arg];
      if(s.goal){
        stopSearch();draft={q:name,terms:[name],city:s.city,min:'',dirty:false,all:false};return go('jobs');
      }
      s.goal=name;s.salary='';s.terms=[];s.answers[1]=0;s.done.guide0=true;resetSearch();save('Выбрано направление');return go('today');
    }
    case 'done':{
      s.done['guide'+i]=(diagnose(s).action==='topic:'+i&&s.reviewed!==diagnose(s).key)||!s.done['guide'+i];topic=i;
      if(diagnose(s).action==='topic:'+i&&s.done['guide'+i])s.reviewed=diagnose(s).key;
      save();return s.done['guide'+i]?go('today'):render();
    }
    case 'resume':s.answers[2]=0;s.done.resume=s.done.guide1=true;save('Резюме готово');resetSearch();return go('today');
  }
});
let day=today();
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden && day!==today() && !$('dialog').open && s.ready && !edit && role==='person') {
    day=today();if(page==='today'||page==='journal') render();
    if(page==='jobs'&&!draft.dirty) loadJobs();
  }
});
render();

