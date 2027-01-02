'use strict';
// A person can record an existing conversation without going through the CV steps.
const contactStages=['Найдена','Отклик отправлен','Приглашение','Собеседование','Предложение','Найдена'];
const startingLabels=['','Вы уже откликнулись','Вас пригласили на встречу','Вы прошли собеседование','Вам предложили работу','Первый разговор'];
const dateLabels={
 'Найдена':'Когда вернуться к записи, если нужно',
 'Отклик отправлен':'Когда проверить ответ',
 'Напомнил о себе':'Когда проверить ответ ещё раз',
 'Приглашение':'Когда согласовать время встречи',
 'Встреча назначена':'Дата встречи',
 'Собеседование':'Когда проверить решение',
 'Предложение':'До какого дня нужно ответить',
 'Принято':'Дата выхода на работу',
 'Уточнение':'Когда проверить ответ на вопрос'
};
function fastForm(stage,first=false){
  const st=contactStages[stage],direct=stage===5;
  return `<form id="fastStart" class="${first?'questions':''}" data-stage="${stage}">
    ${first?'<div class="over">Мой маршрут · Начало</div><h1>'+startingLabels[stage]+'</h1>':''}
    <p>${direct?'Подготовим текст для звонка или сообщения. Объявление и ссылка не нужны.':'Запишем договорённость, чтобы вы знали, когда к ней вернуться.'}</p>
    <label>Должность или направление<input id="roleName" required maxlength="100" placeholder="Например, слесарь" value="${esc(s.goal)}"></label>
    <label>Работодатель<input id="org" maxlength="160" placeholder="Можно указать позже"></label>
    ${stage===2?`<label class="tick"><input id="knownTime" type="checkbox">Дата встречи уже известна</label>
      <label id="timeBox" hidden>Дата встречи<input id="meetWhen" type="date" disabled></label>`:''}
    ${!direct?`<label id="checkBox">${dateLabels[st]}<input id="checkWhen" type="date" value="${due(st)}" required></label>
      <small id="dateTip">Если срок не назвали, можно оставить предложенную дату. Напоминание появится в плане.</small>
      <label>О чём договорились<input id="termsNote" maxlength="400" placeholder="Например, встреча в 11 часов в отделе кадров"></label>`:''}
    ${first?'<small>В этом браузере записи доступны другим пользователям. Используйте учебные данные.</small>':''}
    <div class="actions">${first?btn('Назад','startOver','plain','back'):''}${submit(direct?'Подготовить обращение':'Сохранить в плане')}</div>
    ${direct&&!first?`<div class="row alternatives">${btn('Найти работодателя','target','text','search')}${s.jobs.some(isSaved)?btn('Выбрать из сохранённых','saved','text','book'):''}</div>`:''}
  </form>`;
}
function fastStart(stage){
  modal(startingLabels[stage],fastForm(stage));
}
function saveFast(){
  const name=$('roleName').value.trim(),company=$('org').value.trim();
  if(!tokens(name).length) return invalid('roleName','Укажите должность или направление работы.');
  const stage=Number($('fastStart').dataset.stage), first=!s.ready;
  const st=$('knownTime')?.checked?'Встреча назначена':contactStages[stage];
  const date=st==='Встреча назначена'?$('meetWhen').value:stage===5?today():$('checkWhen').value;
  const note=$('termsNote')?.value.trim()||'';
  const same=company?s.jobs.findIndex(j=>active(j)&&norm(j.company)===norm(company)&&norm(j.name)===norm(name)):-1;
  if(same>=0){
    if(!confirm('В журнале есть такая запись. '+(stage===5?'Открыть текст обращения?':'Обновить этап и дату в этой записи? Заметки сохранятся.')))return;
    if(stage===5)return openLetter(same,6);
    const previous=s.jobs[same];
    if(note)previous.note=[previous.note,note].filter(Boolean).join('\n');
    change(previous,st,date);s.needsEntry=false;s.answers[4]=0;save('Договорённость обновлена');return go('today');
  }
  if(!s.goal){s.goal=name;s.terms=[];s.salary='';s.answers[1]=0;resetSearch();}
  if(first){s.ready=true;s.answers[3]=0;step=0;edit=false;}
  s.answers[4]=0;s.needsEntry=false;
  const j={id:'user:'+Date.now(),name,company,note,routeGoal:matches(name,s.goal)?s.goal:name,drafts:{},direct:stage===5};
  change(j,st,date);
  const i=s.jobs.push(j)-1;
  save('Записано · '+labelFor(st));
  if(stage===5)return openLetter(i,6);
  go('today');toast('Договорённость сохранена. Дата в плане — '+fmt(date)+'.');
}

function markSent(i,st,date){
  const j=s.jobs[i];
  if(!j||!active(j)||!date||!canSend(j,st))return;
  const prev=structuredClone(j);
  const oldEvents=s.events.slice();
  change(j,st,date);
  save('Журнал · '+labelFor(st));
  undoMark={i,prev,oldEvents};
  go('today');
}
let undoMark=null;
function undoStrip(){
  if(!undoMark)return '';
  const j=s.jobs[undoMark.i];
  return `<div class="strip" role="status"><span>${esc(labelFor(j.status))} · ${esc(j.name)}. Проверить ответ — ${fmt(j.date)}.</span>${btn('Отменить отметку','undoMark','text')}</div>`;
}
function canSend(j,st){
  if(st==='Отклик отправлен')return ['Найдена','Уточнение'].includes(j.status);
  if(st==='Напомнил о себе')return j.status==='Отклик отправлен'&&j.date<=today();
  return st==='Уточнение'&&j.status==='Найдена';
}
function afterLetter(j,i,type){
  const st=({0:'Отклик отправлен',1:'Напомнил о себе',6:'Уточнение'})[type];
  if(!active(j)||!canSend(j,st)) return `<section class="box"><h2>Что изменилось?</h2>
    <p>${type===1&&j.date>today()?'Дождитесь '+fmt(j.date)+', прежде чем напоминать о себе.':'Отметьте ответ или измените договорённость в журнале.'}</p>
    ${btn('Открыть запись','job:'+i,'soft','book')}</section>`;
  return `<form class="box" id="sentForm"><h2>${type===6?'Удалось связаться?':'Уже отправили письмо?'}</h2>
    <p>Укажите обещанную дату ответа. Если срок не назвали, можно оставить предложенную дату.</p>
    <div class="markRow"><label>Когда проверить ответ<input id="replyBy" required type="date" value="${due(st)}"></label>
    ${submit(type===6?'Вопрос задан, жду ответа':type===1?'Напоминание отправлено':'Отклик отправлен')}</div>
    <div class="row">${type===6?btn('Уже есть ответ','reply:'+i,'text')+btn('Не удалось связаться','later:'+i,'text'):''}${btn('Открыть запись','job:'+i,'text','book')}</div>
  </form>`;
}
function recordSent(){
  const st=({0:'Отклик отправлен',1:'Напомнил о себе',6:'Уточнение'})[letterType];
  if(!$('letter')?.value.trim()&&letterType!==6)return invalid('letter','Проверьте текст письма.');
  markSent(selected,st,$('replyBy').value);
}
function replyMenu(i){
  const j=s.jobs[i],early=j.date>today(),contact=['Найдена','Уточнение'].includes(j.status);
  const option=(str,st)=>btn(str,'result:'+i+':'+statuses.indexOf(st),'','next');
  modal('Что ответил работодатель?',`<p>${esc(jobLine(j))}</p><div class="stack">
    ${contact?option('Условия известны','Найдена'):''}
    ${option('Договорились о дате встречи','Встреча назначена')}
    ${option('Пригласили, время пока не выбрали','Приглашение')}
    ${option('Предложили работу','Предложение')}
    ${contact?option('Резюме отправлено по просьбе работодателя','Отклик отправлен'):''}
    ${btn('Попросили подождать','later:'+i)}
    ${option('Получен отказ','Отказ')}
    ${!early?btn('Ответа пока нет','silent:'+i,'soft'):''}
    ${btn('Другой результат','job:'+i,'text')}</div>`);
}
function noAnswer(i){
  const j=s.jobs[i],follow=j.status==='Отклик отправлен';
  modal('Ответа пока нет',`<p>${esc(jobLine(j))}. ${follow?'Если обещанный срок прошёл, можно один раз напомнить о себе.':'Можно дать работодателю ещё время или завершить переписку.'} Молчание не считается отказом.</p>
    <div class="stack">${follow?btn('Подготовить напоминание','write:'+i,'primary'):''}
    ${btn('Дать больше времени','later:'+i)}${btn('Завершить без ответа','result:'+i+':10')+btn('Вернуться в план','go:today','text')}</div>`);
}
function outcome(i,st,later=false){
  const j=s.jobs[i],check=later;
  const brief=st==='Найдена'&&!check,closing=st==='Закрыта';
  const name=st==='Принято'?(check?'Когда вы приступите к работе?':'Когда вы договорились выйти?'):st==='На работе'?'Подтвердить выход на работу?':check?'Когда вернуться к разговору?':brief?'Что удалось выяснить?':closing?'Завершить без ответа?':labelFor(st);
  const dueDate=st==='Принято'?'':check?plus(3,j.date>today()?j.date:today()):due(st);
  modal(name,`<form id="outcomeForm" data-job="${i}" data-status="${statuses.indexOf(st)}" data-kind="${check?'later':brief?'clarified':'change'}">
    <p>${esc(jobLine(j))}</p>
    ${st==='На работе'?'<p>Напоминания о поиске приостановятся. Все записи сохранятся. В плане появится подготовка к первой неделе.</p>':''}
    ${st==='Принято'?'<p>Пока вы не подтвердите фактический выход, в плане останется дата начала работы.</p>':''}
    ${closing?'<p>Запись останется в архиве. В статистике отказов она не появится.</p>':''}
    ${brief&&conditionOf(s)?`<label>${esc(conditionOf(s))}<select id="answerFit">${options(['Ещё неясно','Подходит','Не подходит'],decision(s,j))}</select></label>`:''}
    ${plans[st][1]!==null?`<label>${brief?'Когда решить, стоит ли откликаться':dateLabels[st]}<input id="newDate" type="date" required value="${dueDate}"></label>`:''}
    <label>${st==='Отказ'?'Причина, если её назвали':brief?'Ответ работодателя':'Заметка, если нужна'}<textarea rows="2" id="comment" maxlength="600" placeholder="${st==='Встреча назначена'?'Время и место встречи':'Можно пропустить'}"></textarea></label>
    <div class="actions">${submit(st==='На работе'?'Да, работа началась':closing?'Убрать в архив':'Сохранить в плане')}</div></form>`);
}
function recordOutcome(){
  const {job,status,kind}=$('outcomeForm').dataset,j=s.jobs[+job],st=statuses[+status],detail=$('comment').value.trim();
  if(!j||!active(j))return;
  const date=$('newDate')?.value||'';
  if(kind==='clarified'){
    j.direct=false;
    if($('answerFit')){
      if(j.answer) j.note=[j.note,j.criterion+' — '+j.answer].filter(Boolean).join('\n');
      j.fit=+$('answerFit').value;j.criterion=conditionOf(s);j.answer=detail;j.interviewQuestion=priorityQuestion(j.criterion);
    }
    j.contacted=true;
  }
  if(detail&&!$('answerFit'))j.note=[j.note,fmt(today())+' · '+detail].filter(Boolean).join('\n');
  if(st==='Закрыта')j.noReply=true;
  if(st==='На работе'){s.employed=true;s.paused=false;s.done.guide6=false;}
  if(kind!=='later')j.direct=false;
  change(j,st,date);save(kind==='later'?'Перенесена дата':kind==='clarified'?'Уточнены условия':labelFor(st));
  go('today');toast(st==='На работе'?'Выход на работу подтверждён':j.archived?'Запись сохранена в архиве':'Записано. Следующая дата — '+fmt(date)+'.');
}
function beginJob(i){
  const j=s.jobs[i];if(!j||!isSaved(j))return;
  change(j,'Найдена',today());save('Выбрана запись для работы');go('today');
}
function deferJob(i){
  const j=s.jobs[i];if(!j||j.status!=='Найдена')return;
  change(j,'Найдена','');save('Запись отложена без срока');go('today');
}
function chooseContact(){
  const candidates=s.jobs.map((j,i)=>({j,i})).filter(({j})=>isSaved(j)&&belongs(s,j));
  if(!candidates.length)return fastStart(5);
  modal('С кем хотите связаться?',`<p>Выберите одну из сохранённых записей или укажите другого работодателя.</p>
   <div class="stack">${candidates.map(({j,i})=>btn(jobLine(j),'begin:'+i,'','next')).join('')}
   ${btn('Другой работодатель','fast:5','soft','plus')}${btn('Найти работодателя','target','text','search')}</div>`);
}
function startEnquiry(i){
  openLetter(i,6);
}

function diagnose(s,day=today()){
  const byGoal=s.jobs.filter(j=>belongs(s,j)),records=byGoal.filter(j=>j.applied||j.responded||j.interviewed||j.offered||j.refused||j.noReply||j.contacted);
  const closed=records.filter(j=>!active(j)&&(j.noReply||j.refused));
  const invitations=records.filter(j=>j.responded||j.interviewed||j.offered).length;
  const waiting=records.filter(j=>isWaiting(j)&&j.date>day).length;
  const overdue=records.filter(j=>isWaiting(j)&&j.date<=day).length;
  const misses=closed.filter(j=>j.applied&&!j.responded&&!j.interviewed&&!j.offered);
  const interviews=closed.filter(j=>j.interviewed&&!j.offered);
  let barrier='',action='',summary='';
  if(interviews.length>=3&&!records.some(j=>j.offered)){
    barrier='После встреч пока нет предложения';summary='Вспомните один трудный вопрос. Как ответить на него с примером из вашей работы?';action='topic:3';
  } else if(misses.length>=3&&!invitations){
    barrier='Пока нет приглашений на встречу';summary='Выберите одно требование из объявления. Видно ли в начале резюме, как вы решали такую задачу?';action='review';
  } else if(closed.filter(j=>j.refused).length>=3&&!invitations){
    barrier='Стоит обсудить ответы работодателей';summary='Сравните причины, которые назвали сами работодатели. Если причин нет, не стоит их угадывать.';action='topic:4';
  }
  const key=norm(s.goal)+'|'+action+'|'+closed.length;
  return {byGoal,records,waiting,overdue,misses,interviews,closed,barrier,action,summary,key};
}
function reviewReplies(){
  const examples=diagnose(s).misses.slice(-3);
  modal('Что изменить в следующем отклике?',`<p>По этим откликам вы отметили отказ или завершили переписку без ответа. По записям нельзя узнать причину, если её не назвали.</p>
    ${examples.map(j=>`<div class="personalLine"><strong>${esc(jobLine(j))}</strong><small>${j.refused?'Получен отказ':'Без ответа'}</small>
      ${j.requirement?`<p>Требование — ${esc(j.requirement)}</p>`:''}${j.example?`<p>Мой пример — ${esc(j.example)}</p>`:''}</div>`).join('')}
    <form id="reviewForm"><label>Что попробую иначе<textarea id="changeOne" required maxlength="200" rows="3" placeholder="Например, поставить в начало резюме пример работы с чертежами"></textarea></label>
    <label>Когда попробую<input id="reviewDate" type="date" required value="${today()}"></label>
    <div class="actions">${submit('Добавить в план')}${btn('Обсудить с консультантом','ask','text')}</div></form>`);
}
function summaryFor(person){
  const d=diagnose(person);
  const next=queue(person).filter(({j})=>j.status!=='Найдена').slice(0,3);
  const items=d.records;
  const count=fn=>items.filter(fn).length;
  const lines=[
    'Моя цель — '+(person.goal||'выбрать профессию')+' · '+(person.format===3?person.city:modes[person.format]||person.city),
    conditionOf(person)?'Важно — '+conditionOf(person):'',
    careerBook(person)?'Пример опыта — '+careerBook(person).text:'',
    'По выбранной цели откликов — '+count(j=>j.applied)+', встреч прошло — '+count(j=>j.interviewed)+', предложений — '+count(j=>j.offered)+'.',
    'Жду ответа — '+d.waiting+'. Пора проверить — '+d.overdue+'. Отказов — '+count(j=>j.refused)+'. Завершено без ответа — '+count(j=>j.noReply&&!j.refused)+'.',
    d.barrier?'Для обсуждения — '+d.barrier:'',
    ...next.map(({j})=>fmt(j.date,true)+' · '+jobLine(j)+' · '+plans[j.status][0]),
    person.nextStep?'Свой шаг — '+person.nextStep.text+' · '+fmt(person.nextStep.date):'',
    person.queuedStep?'Затем — '+person.queuedStep.text+' · '+fmt(person.queuedStep.date):'',
    person.help?'Мой вопрос — '+person.question:'',
    person.advice?'Рекомендация — '+person.advice:''
  ];
  return lines.filter(Boolean).join('\n');
}
function consultSheet(){
  modal('К встрече с консультантом',`<p>Проверьте сводку и покажите её на встрече. Сервис никуда её не отправляет.</p>
    <div class="notice pre" id="brief">${esc(summaryFor(s))}</div>
    <div class="actions">${btn(s.help?'Изменить вопрос':'Записать свой вопрос','ask','primary','chat')}${btn('Печать','printBrief','text')}</div>`);
}
function adoptAdvice(){
  modal('Как применить рекомендацию?',`<form id="adopt">
    <label>Что я сделаю<textarea rows="4" id="adviceTask" maxlength="2000" required>${esc(s.advice)}</textarea></label>
    <label>Когда<input type="date" id="adviceDate" required value="${today()}"></label>
    <p>${s.nextStep?'Ваш текущий шаг сохранится. Оба дела будут видны в плане.':'Шаг появится в плане. Его можно изменить или перенести.'}</p>
    ${submit('Добавить в план')}</form>`);
}
function addPersonal(isAdvice){
  const id=isAdvice?'adviceTask':'changeOne',text=$(id).value.trim(),date=$(isAdvice?'adviceDate':'reviewDate').value;
  if(!text)return invalid(id,'Запишите одно конкретное действие.');
  if(s.nextStep&&s.queuedStep) return toast('Сначала завершите одно из выбранных дел.');
  const x={text,date,goal:s.goal};
  if(!s.nextStep)s.nextStep=x;
  else if(date<s.nextStep.date){s.queuedStep=s.nextStep;s.nextStep=x;}
  else s.queuedStep=x;
  if(isAdvice)s.adopted=s.advice;
  else s.reviewed=diagnose(s).key;
  save('Запланировано личное действие');go('today');toast('Дело добавлено в план');
}
function report(){
  const d=diagnose(s), n=stats(d.byGoal);
  const fields=[
    ['Отклик отправлен',n[1]],['Приглашение получено',n[2]],['Собеседование прошло',n[3]],['Получено предложение',n[4]],['Выход на работу',d.byGoal.filter(j=>j.started).length]
  ];
  const recommend=d.key!==s.reviewed&&d.action&&!(s.queuedStep&&d.action==='review');
  return `<div class="columns"><section class="box"><h2>${esc(s.goal||'Мой поиск')}</h2>
    <p>Показаны только отмеченные события по этой цели. Каждую запись считаем один раз на каждом этапе.</p>
    ${fields.map(([name,count])=>`<div class="countLine"><span>${name}</span><strong>${count}</strong></div>`).join('')}
    <h3>Чем завершились разговоры</h3>
    <p>Получено отказов — ${n[5]}. Завершено без ответа — ${d.byGoal.filter(j=>j.noReply&&!j.refused).length}. Ожидается ответ — ${d.waiting}.</p>
    ${s.stepsTaken?.length?`<h3>Мои шаги</h3>${s.stepsTaken.map(x=>`<div class="personalLine"><strong>${esc(x.text)}</strong><small>${fmt(x.finished||x.date)}${x.goal?' · '+esc(x.goal):''}</small><p class="pre">${esc(x.outcome)}</p></div>`).join('')}
    `:''}</section>
   <section class="box advice"><h2>${esc(recommend?d.barrier:'Ближайшее действие')}</h2>
   <p>${esc(recommend?d.summary:planFor(s).body)}</p>
   ${recommend?btn('Разобрать результат',d.action,'soft'):btn('Вернуться в план','go:today','soft')}
   <h3>К консультации</h3><p>Посмотрите, что вы уже пробовали, и сформулируйте один вопрос специалисту.</p>${btn('Показать сводку','brief','text','list')}</section></div>`;
}
function decideNext(j,i){
  if(!active(j))return '';
  if(j.status==='Принято'&&j.date<=today())return btn('Подтвердить выход','result:'+i+':8','soft');
  if(isWaiting(j))return btn('Отметить ответ','reply:'+i,'soft');
  if(isSaved(j))return btn('Взять в работу','begin:'+i,'soft');
  if(j.status==='Найдена')return btn('Отложить без срока','defer:'+i,'text');
  return '';
}
