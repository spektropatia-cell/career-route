'use strict';
// A search is exploratory. A profile changes only after an explicit choice.
const firstSteps = [
  ['Вспомните одну задачу с практики','Для первого резюме подойдёт и учебный проект, и работа, которую вы делали дома.','Что получилось на практике?','На практике, на учёбе или дома'],
  ['Выберите сильный пример для резюме','Сейчас вы ищете работу. Подготовьте один пример, который можно использовать в нескольких откликах по вашей профессии.','Какую задачу вы решили?','В своей работе'],
  ['Свяжите прошлый опыт с новой работой','Какая задача с прежнего места встречается и в новой профессии? Запишите, как вы её решали и где этот опыт пригодится.','Что с прошлой работы пригодится здесь?','В предыдущей работе'],
  ['Какой навык хотите освежить?','После перерыва можно начать с небольшой задачи, которую вы раньше решали на работе. Причину перерыва указывать не нужно.','Какой навык вы недавно использовали?','За последнее время'],
  ['Определите, ради чего стоит менять работу','Что должно измениться по сравнению с нынешним местом? Это может быть график, время в дороге или оплата.','Какой результат вашей работы стоит показать?','На нынешней работе']
];
const prompts=[
  [/слесар|электр|токар|ремонт|машинист|сварщ/,'Какую неисправность вы нашли или какую операцию выполнили? Как убедились, что всё работает?','По чертежу собрал узел и проверил размеры деталей.'],
  [/шве|портно|закрой/,'Какое изделие вы сшили или починили? Как проверили посадку и качество швов?','Подогнала выкройку по меркам и сшила форму без повторной примерки.'],
  [/рекрут|подбор персонала/,'Какую вакансию вы помогли закрыть? Что помогло найти кандидата?','Обсудила с руководителем требования и нашла кандидата внутри отдела.'],
  [/повар|кухн|пекар/,'Что вы готовили? Как организовали работу и успели к подаче?','Распределил заготовки по времени и подал горячие блюда к началу обеда.'],
  [/врач|медицин|медсестр/,'Как вы организовали работу на смене или помогли коллегам? Не указывайте данные пациентов.','Подготовила перечень расходных материалов для передачи смены.'],
  [/кадр|бухгалтер|делопроиз|экономист/,'Какие документы вы проверяли? Как заметили расхождение или помогли уложиться в срок?','Сверила табель с графиком и нашла расхождение до расчёта зарплаты.'],
  [/прода|админис|поддерж|клиент|кассир/,'С какой просьбой обратился человек? Как вы ему помогли?','Подобрала замену отсутствующему товару с учётом бюджета покупателя.'],
  [/учител|педагог|воспитат/,'Какую тему вы объясняли? Как ученик применил новое знание?','Разобрала задачу на наглядном примере, после чего ученик справился сам.'],
  [/водител|кладов|логист|диспетч/,'Как вы организовали маршрут или проверили груз? Что удалось сделать вовремя?','При приёмке сверил накладную и заметил недостачу до отправки груза.'],
  [/разработ|програм|дизайн|аналит/,'Кто будет пользоваться вашей работой? Что стало проще для этого человека?','Упростил форму записи, и пользователи смогли заполнить её с телефона.']
];
function promptFor(name) {
  return (prompts.find(([test])=>test.test(norm(name)))||[null,'Вспомните конкретную задачу. Что сделали именно вы и к чему это привело?','Организовал учёт заявок, и команда перестала терять обращения.']).slice(1);
}
function priorityQuestion(text) {
  const tests=[
    [/дистанц|удален|онлайн|из дома/,'Можно ли работать полностью удалённо? Когда нужно быть на связи?'],
    [/график|смен|выходн|вечер|ночь|ночн|вахт|часов|суток|дневн|5[\/ ]2|2[\/ ]2/,'Как устроен график? Во сколько начинаются и заканчиваются смены, бывают ли ночные?'],
    [/зарплат|рублей|оплат|тысяч|доход|₽|оклад/,'Сколько составляет гарантированная выплата на руки и какие надбавки в неё входят?'],
    [/дорог|пешком|дом|район|транспорт|автобус/,'Где находится рабочее место и как организован проезд к началу смены?'],
    [/обуч|стажир|наставн|без опыта/,'Как проходит обучение новичков и кто помогает в первые недели?']
  ];
  return tests.find(([test])=>test.test(norm(text)))?.[1]||'Какие условия работы можно согласовать до выхода?';
}
function conditionOf(person) {
  return typeof person.condition==='string'?person.condition.trim():'';
}
function careerBook(person,job=null){
  const key=norm(job?.routeGoal??person.goal);
  const slot=(Array.isArray(person.examples)?person.examples:[]).find(x=>x&&x.key===key&&typeof x.text==='string');
  if(!slot && key && person.skills20 && key===norm(person.skillsGoal)) return {key,text:person.skills20,allow:false};
  return slot;
}
function personalExample(person,job) {
  if(job.example) return job.example;
  const goal=job.routeGoal??person.goal;
  if(!goal || !matches(job.name,goal)) return '';
  const prepared=careerBook(person,job);
  if(prepared) return prepared.allow===true?prepared.text:'';
  return '';
}
function decision(person,j){
  if(!conditionOf(person)||norm(j.criterion)!==norm(conditionOf(person))) return 0;
  return [1,2].includes(j.fit)?j.fit:0;
}
function planFor(person,day=today()){
  const info=firstSteps[person.answers[0]]||firstSteps[1],goal=person.goal;
  const rows=queue(person),priority=conditionOf(person);
  const card=(title,body,label,action,reason='')=>({title,body,label,action,reason});
  if(person.paused) return card('Поиск на паузе','Договорённости остались в журнале. Возвращайтесь, когда будете готовы.','Продолжить поиск','pause');
  if(person.employed&&person.done.guide6) return card('Вы завершили маршрут','Вы вышли на работу и отметили первый этап адаптации. В журнале останутся ваши договорённости и примеры опыта.','Посмотреть итоги','go:stats','Первая неделя');
  if(person.employed) return card('Согласуйте задачи первой недели',plans['На работе'][2],'Составить план','topic:6');
  const special=['Встреча назначена','Принято','Предложение','Приглашение'];
  const appointment=rows.find(({j})=>special.includes(j.status)&&j.date<=plus(1,day));
  const contact=rows.find(({j})=>j.status!=='Найдена'&&j.date<=day);
  const personal=[person.nextStep,person.queuedStep].filter(x=>x&&(!x.goal||!goal||norm(x.goal)===norm(goal))).sort((a,b)=>a.date.localeCompare(b.date))[0];
  const openStep=personal&&personal===person.queuedStep?'myStep:second':'myStep';
  if(personal && !appointment && !contact && personal.date<=day)
    return card('Ваш шаг на сегодня',personal.text,'Отметить результат',openStep,personal.date<day?'Вы намечали это на '+fmt(personal.date)+'. Можно перенести.':'Вы выбрали этот шаг сами.');
  const work=rows.find(({j})=>j.status==='Найдена'&&j.date<=day&&belongs(person,j));
  const next=appointment||contact||work||rows.find(({j})=>special.includes(j.status));
  if(next) {
    const {j,i}=next, line=j.name+(j.company?' · '+j.company:'');
    const why=j.date<day?'План на '+fmt(j.date):'В вашем плане · '+fmt(j.date);
    if(j.status==='Приглашение')return card('Согласуйте время встречи',line+'. Уточните удобное время, адрес или ссылку. Когда определитесь, внесите дату в план.','Записать дату встречи','result:'+i+':4',why);
    if(isWaiting(j))return card(j.status==='Собеседование'?'Что решили после встречи?':j.status==='Уточнение'?'Удалось уточнить условия?':'Есть ли ответ работодателя?',line+'. Проверьте переписку и звонки. Если ответа пока нет, можно перенести срок.','Отметить результат','reply:'+i,why);
    if(j.status==='Найдена'){
      if(j.direct&&!j.drafts?.[0]?.trim())return card('Свяжитесь с работодателем',line+'. Уточните, есть ли подходящая работа и как договориться о встрече.','Открыть текст для разговора','enquire:'+i,why);
      if(priority&&decision(person,j)===2) return card('Стоит ли продолжать этот отклик?',line+'. Вы отметили, что условие «'+priority+'» не выполняется. Можно оставить запись для переговоров или убрать в архив.','Решить по вакансии','job:'+i,why);
      if(priority&&decision(person,j)===0) return card('Сначала уточните важное условие',line+'. Вам важно «'+priority+'». Уточните это у работодателя до отправки резюме.','Подготовить вопрос','enquire:'+i,why);
      if(j.drafts?.[0]?.trim())return card('Продолжите письмо',line+'. Ваш черновик сохранён. Проверьте его и отметьте отправку, когда действительно отправите письмо.','Открыть черновик','write:'+i,why);
      if(!j.example && !personalExample(person,j)&&careerBook(person,j)&&matches(j.name,j.routeGoal??person.goal))
        return card('Выберите пример для этого письма',line+'. В вашем плане уже есть пример. Его можно добавить только к этой вакансии или заменить другим.','Сверить пример','proof:'+i,why);
      if(!j.example && !personalExample(person,j)) return card('Подберите один пример для отклика',line+'. '+promptFor(j.name)[0],'Записать пример','proof:'+i,why);
      return card('Проверьте письмо перед отправкой',line+'. Пример опыта уже готов. Сверьте его с требованиями и отправьте письмо работодателю, если условия подходят.','Открыть письмо','write:'+i,why);
    }
    if(j.status==='Принято'&&j.date<=day)
      return card('Удалось выйти на работу?',line+'. Если вы уже приступили к работе, подтвердите выход. Если дата изменилась, укажите новый день.','Подтвердить выход','result:'+i+':8',why);
    if(j.status==='Встреча назначена' && j.date<day)
      return card('Как прошла встреча?',line+'. Если вы уже поговорили, запишите, когда ждать решения. Если встречу перенесли, измените дату в журнале.','Собеседование прошло','result:'+i+':5',why);
    if(j.status==='Встреча назначена' || j.status==='Предложение'){
      const meeting=j.status==='Встреча назначена';
      let text=meeting?'Подготовьте пример работы и вопрос о первых задачах. После разговора запишите, когда ждать решения.':plans[j.status][2];
      if(priority) {
        const fit=decision(person,j);
        text=fit===2?'Условие «'+priority+'» пока не выполняется. Обсудите, возможны ли изменения.':
             fit===1?'Вас устраивает условие «'+priority+'». '+(meeting?'Подготовьте пример работы и уточните задачи на первые дни.':'Сверьте остальные договорённости с предложением.'):
             'Вам важно «'+priority+'». '+(norm(j.criterion)===norm(priority)&&j.interviewQuestion||priorityQuestion(priority));
        if(j.answer && norm(j.criterion)===norm(priority)) text+=' Ваша запись — '+j.answer;
      }
      if(meeting&&j.note)text='Ваша заметка — '+String(j.note).slice(0,170)+(String(j.note).length>170?'…':'')+' '+text;
      if(meeting&&j.talk&&!text.includes(j.talk)) text+=' Ваш вопрос — '+j.talk;
      return card(meeting?'Подготовьтесь к встрече':'Сверьте условия предложения',line+'. '+text,'Открыть запись','job:'+i,why);
    }
    return card(plans[j.status][0],line+'. '+plans[j.status][2],'Открыть запись','job:'+i,why);
  }
  if(person.needsEntry??(person.answers[4]>0&&!person.jobs.some(j=>belongs(person,j)&&j.status!=='Найдена')))
    return card('О чём договорились с работодателем?','Запишите ближайшую дату. Можно обойтись без объявления, ссылки и резюме.','Записать договорённость','fast:'+(person.answers[4]||1),'Продолжим с разговора');
  const d=diagnose(person,day);
  if(d.action&&d.key!==person.reviewed&&(d.action!=='review'||!person.queuedStep))
    return card(d.barrier,d.summary,'Разобрать результат',d.action,'Завершённых попыток по цели «'+goal+'» — '+d.closed.length);
  if(personal) return card('Вы выбрали следующий шаг',personal.text,'Посмотреть или перенести',openStep,'Запланировано на '+fmt(personal.date));
  const waiting=rows.find(({j})=>isWaiting(j)&&j.date>day&&belongs(person,j));
  if(waiting) {
    const {j,i}=waiting;
    const message=j.status==='Собеседование'?'Вы уже прошли собеседование.':j.status==='Уточнение'?'Вы уже задали вопрос.':'Вы уже связались с работодателем.';
    return card('До '+fmt(j.date)+' можно подождать', jobLine(j)+'. '+message+' Вернитесь к переписке в выбранный день.'+(j.talk?' Ваш вопрос к встрече — '+j.talk:' Можно обсудить работу с другой компанией.'),'Выбрать другой контакт','contact','Ждём ответа');
  }
  if(!goal) return card('Что вам нравится делать?','Начните с занятия, в котором чувствуете себя уверенно. Посмотрите, в каких профессиях оно пригодится.','Выбрать занятие','topic:0','Профессию можно выбрать позже.');
  const saved=careerBook(person);
  if(person.answers[0]===4&&!priority&&!person.skipCriterion) return card(info[0],info[1],'Указать своё условие','condition','Вы рассматриваете смену места работы.');
  const review=person.answers[2]>0&&!person.done.resume;
  if(!saved && (review||[0,2,3].includes(person.answers[0]))) {
    if(person.answers[0]===3 && !person.stepsTaken?.some(x=>norm(x.goal)===norm(goal)))
      return card(info[0],info[1],'Запланировать практику','myStep:practice','Возвращение к работе · '+goal);
    if(person.answers[0]===2) return card(info[0],info[1],'Сопоставить задачи','experience','Новая профессия · '+goal);
    if(person.answers[0]===3) return card('Что получилось после практики?',promptFor(goal)[0],'Записать результат','experience','Возвращение к работе · '+goal);
    const v=person.answers[0]===4?['Вспомните результат на нынешней работе','Выберите задачу, которая пригодится и на новом месте.']:info;
    return card(v[0],v[1]+' '+promptFor(goal)[0],'Записать пример','experience','Для цели «'+goal+'»');
  }
  if(review)
    return card('Добавьте пример в резюме','Для должности «'+goal+'» уже есть пример. Поставьте его рядом с нужным навыком и проверьте, понятно ли, что сделали именно вы.','Проверить резюме','resumeReview','Вы хотели подготовить резюме.');
  if(!priority&&!person.skipCriterion) return card('Что важно выяснить до отклика?','Назовите одно условие, от которого зависит ваше решение. Если вы уже готовы поговорить с работодателем, можно сразу перейти к обращению.','Указать условие','condition','Моя цель · '+goal);
  if(person.jobs.some(j=>isSaved(j)&&belongs(person,j)))return card('Выберите один вариант для разговора','Откройте сохранённую запись. Вы сможете подготовить вопрос работодателю или оставить запись на потом.','Выбрать из сохранённых','contact','Моя цель · '+goal);
  return card('С кем вы хотите связаться?',
    (priority?'Вам важно «'+priority+'». ':'')+'Можно обратиться в знакомую компанию, даже если она не опубликовала вакансию. Подготовим текст для звонка или сообщения.',
    'Подготовить обращение','contact','Моя цель · '+goal);
}

function home(){
  const step=planFor(s),rows=queue(s),saved=careerBook(s),condition=conditionOf(s),activeRoute=!s.paused&&!s.employed;
  const focus=s.goal||'Пока выбираю профессию';
  const format=s.format===3&&norm(s.city)!=='норильск'?'С переездом · '+s.city:modes[s.format]||s.city;
  const pending=rows.find(({j})=>isWaiting(j)&&j.date>today()&&belongs(s,j));
  const appointment=step.action.match(/^job:(\d+)$/);
  const isMeeting=appointment&&s.jobs[+appointment[1]]?.status==='Встреча назначена';
  const offer=appointment&&s.jobs[+appointment[1]]?.status==='Предложение';
  const starting=step.action.match(/^result:(\d+):8$/);
  const extra=offer?btn('Предложение принято','result:'+appointment[1]+':7','text'):
    starting?btn('Дата изменилась','later:'+starting[1],'text'):
    isMeeting?btn('Встреча прошла','result:'+appointment[1]+':5','text'):
    step.action==='contact'&&pending?btn('Уже есть ответ','reply:'+pending.i,'text'):
    step.action==='condition'?btn('Сразу к обращению','contact','text'):
    step.action.startsWith('enquire:')&&condition?btn('Я знаю условия','fit:'+step.action.split(':')[1],'text'):'';
  return `${undoStrip()}<section class="hero personal"><img src="north.svg" alt=""><div>
    <div class="over">${icon('route')}${esc(step.reason||'Мой маршрут')}</div>
    <h2>${esc(step.title)}</h2><p>${esc(step.body)}</p>
    <div class="row">${btn(step.label,step.action,'primary')}${extra||(activeRoute?btn('Выбрать другой шаг','another','text'):'')}</div></div></section>
    ${activeRoute?`<div class="quickLine">${btn('Записать разговор','conversation','text','chat')}${btn('К консультации','brief','text','list')}${extra?btn('Выбрать другой шаг','another','text','route'):''}</div>`:''}
    <div class="columns notebook"><section class="box compass">
    <div class="row spread"><h2>Моя цель</h2>${btn('Изменить','profile','text','edit')}</div>
    <strong class="focusName">${esc(focus)}</strong><small>${esc(format)}</small>
    <div class="personalLine"><strong>Что мне важно</strong>
    ${condition?`<p>${esc(condition)}</p>${btn('Изменить условие','condition','text')}`:btn('Добавить условие','condition','text','plus')}</div>
    ${s.goal?`<div class="personalLine"><strong>Мой пример для отклика</strong>
    ${saved?`<p class="pre">${esc(saved.text)}</p><small>${saved.allow?'Добавляется в новые письма по этой профессии':'Только в моём плане'}</small>`:''}${btn(saved?'Изменить пример':'Подобрать пример','experience','text',saved?'edit':'plus')}</div>`:''}</section>
    <section class="box agenda"><div class="row spread"><h2>Ближайшие дела</h2>${btn('Журнал','go:journal','text','book')}</div>
    ${activeRoute?[s.nextStep,s.queuedStep].map((x,i)=>x?`<button class="task plain" data-a="myStep${i?':second':''}"><strong class="${x.date<today()?'late':''}">${when(x.date)}</strong><span>${esc(x.text)}<small>Мой шаг${x.goal?' · '+esc(x.goal):''}</small></span>${icon('next')}</button>`:'').join('')+(s.nextStep?'':btn('Запланировать свой шаг','myStep','text','plus')):''}
    ${!activeRoute?'<p>Напоминания приостановлены. Все даты есть в журнале.</p>':
     rows.length?rows.slice(0,4).map(({j,i})=>`<button class="task plain" data-a="job:${i}"><strong class="${j.date<today()?'late':''}">${when(j.date)}</strong><span>${esc(plans[j.status][0])}<small>${esc(j.name)}${j.company?' · '+esc(j.company):''}</small></span>${icon('next')}</button>`).join(''):
     `<p>Здесь появятся даты встреч и ответов. Сохранённые варианты без срока останутся в журнале.</p>`}
    ${rows.length>4?btn('Показать все дела ('+rows.length+')','go:journal','text'):''}
    ${s.jobs.some(isSaved)?btn('Отложено без срока · '+s.jobs.filter(isSaved).length,'saved','text','book'):''}
    ${activeRoute&&pending&&!pending.j.talk&&pending.j.status==='Отклик отправлен'?btn('Подготовить вопрос к встрече','interview:'+pending.i,'text','chat'):''}
    ${s.advice||s.help?`<div class="personalLine"><h3>К консультации</h3>${s.help?`<p>${esc(s.question)}</p>`:''}${s.advice?`<strong>Совет консультанта</strong><p class="pre">${esc(s.advice)}</p>${activeRoute&&!s.queuedStep&&s.advice!==s.adopted?btn('Добавить совет в план','adopt','text'):''}`:''}</div>`:''}
    </section></div>`;
}
function another(){
  modal('Чем заняться сейчас?',`<p>Выберите то, что сейчас полезнее. Назначенные встречи и сроки останутся в плане.</p><div class="stack">
    ${btn(s.nextStep?'Мой запланированный шаг':'Записать свой шаг','myStep','soft','calendar')}
    ${btn('Связаться с работодателем','contact','','chat')}
    ${btn('Определиться с профессией','topic:0','','compass')}
    ${s.goal?btn('Подобрать пример из опыта','experience','','edit'):''}
    ${btn('Уточнить условия работы','condition','','check')}
    ${btn('Подготовиться к встрече','topic:3','','chat')}
    ${btn('Разобрать отказ','topic:4','','mail')}
    ${btn('Посмотреть вакансии','target','','search')}
    ${btn('У меня другой вопрос','ask','soft')}</div>`);
}
function conditionModal(){
  modal('Что для вас особенно важно?',`<form id="criterionForm"><p>Выберите одно условие, без которого вы не примете предложение. Можно написать свой вариант.</p>
    <div class="row examples">${criteria.map((x,i)=>btn(x,'criterion:'+i,'soft')).join('')}</div>
    <label>Моё условие<input id="criterion" maxlength="120" value="${esc(conditionOf(s))}" placeholder="Например, успевать на автобус в 18 часов"></label>
    <small>Это ваша личная заметка. Сервис не передаёт её работодателям. Если изменить условие, его нужно будет проверить заново.</small>
    <div class="actions">${submit('Сохранить в плане')}${btn('Пока без условия','skipCriterion','text')}</div></form>`);
}
const criteria=['Только дневные смены','Обучение с наставником','Работа рядом с домом','Фиксированный оклад'];
function experienceModal(){
  if(!s.goal) return go('guide');
  const [hint,example]=promptFor(s.goal), info=firstSteps[s.answers[0]]||firstSteps[1], saved=careerBook(s);
  const switching=s.answers[0]===2||saved?.bridge;
  const bridgeExample=/слесар|электр|токар|ремонт|машинист|сварщ/.test(norm(s.goal))?
    'На складе сверял детали со списком перед отправкой. Этот навык поможет мне проверять комплектность деталей перед сборкой.':
    '«На прошлой работе я…» и «Этот навык поможет мне…». Назовите конкретную задачу из новой профессии.';
  const previous=s.stepsTaken?.find(x=>norm(x.goal)===norm(s.goal));
  modal(info[2],`<form id="experienceForm"><p>Для должности «${esc(s.goal)}». ${switching?'Вспомните задачу с прошлого места. Какие действия вы сможете повторить здесь?':esc(hint)}</p>
    ${previous?.outcome?`<p>Вы записали после своего шага — ${esc(previous.outcome)}</p>`:''}
    <div class="notice"><strong>Пример формулировки</strong><p>${switching?bridgeExample:esc(example)}</p>Напишите о своём опыте.</div>
    <label>${switching?'Что я делал на прошлой работе':'Один случай из моего опыта'}<textarea id="evidence" required rows="4" maxlength="1000" placeholder="Что я сделал и что получилось">${esc(saved?.source??saved?.text??(norm(s.skillsGoal||s.goal)===norm(s.goal)?s.skills20:''))}</textarea></label>
    ${switching?`<label>Как это поможет в новой профессии<textarea id="bridge" rows="2" maxlength="400" placeholder="Этот навык поможет мне…">${esc(saved?.bridge)}</textarea></label><small>Обе части составят один пример для отклика.</small>`:''}
    <label class="tick"><input type="checkbox" id="allowExample"  ${saved?.allow?'checked':''}>Добавлять в новые письма по этой профессии</label>
    <small>Уже написанные письма останутся без изменений.</small><div class="actions">${submit('Сохранить в плане')}</div></form>`);
}
function saveExperience(){
  const source=$('evidence').value.trim(),key=norm(s.goal);
  const bridge=$('bridge')?.value.trim()||'';
  const text=source && bridge?source+(/[.!?…]$/.test(source)?' ':'. ')+bridge:source;
  if(!text) return invalid('evidence','Напишите свой пример.');
  s.examples=(Array.isArray(s.examples)?s.examples:[]).filter(x=>x?.key!==key);
  s.examples.push({key,text,source,bridge,allow:$('allowExample').checked});
  save('Сохранён пример из опыта');go('today');toast('Пример сохранён в разделе «Моя цель»');
}
function reviewResume(){
  const txt=careerBook(s)?.text||(norm(s.skillsGoal)===norm(s.goal)?s.skills20:'');
  modal('Последняя проверка резюме',`<p class="pre">${esc(txt)}</p><p>Проверьте название должности «${esc(s.goal)}» в резюме. Добавьте пример и убедитесь, что все сведения верны.</p>
    <div class="actions">${btn('Резюме готово','resume','primary')+btn('Уточнить пример','experience')}</div>`);
}
function fitBlock(j) {
  const condition=conditionOf(s);
  if(!condition) return '';
  const same=norm(j?.criterion)===norm(condition);
  return `<details class="fit"><summary>Моё условие · ${esc(condition)}</summary><small>Проверьте объявление или спросите работодателя. Выберите результат сами.</small>
    <label>Что выяснилось?<select id="fitValue">${options(['Нужно уточнить','Условие подходит','Условие не подходит'],decision(s,j||{}))}</select></label>
    <label>Мой вопрос работодателю<textarea id="interviewQuestion" rows="2" maxlength="600">${esc((same&&j?.interviewQuestion)||priorityQuestion(condition))}</textarea></label>
    <label>Ответ работодателя<textarea rows="2" maxlength="1000" id="employerAnswer">${esc(same?j?.answer:'')}</textarea></label>
    ${!same&&j?.criterion?`<small>Ранее вы проверяли «${esc(j.criterion)}». ${esc(j.answer)}</small>`:''}</details>`;
}
function rememberFit(j){
  if(!$('fitValue')) return;
  if(j.criterion&&norm(j.criterion)!==norm(conditionOf(s))&&j.answer)
    j.note+='\n'+j.criterion+' — '+j.answer;
  j.criterion=conditionOf(s);j.fit=+$('fitValue').value;
  j.interviewQuestion=$('interviewQuestion').value.trim();j.answer=$('employerAnswer').value.trim();
}
function expandJob(i,kind){
  openJob(i);
  const panel=$('dialog').querySelector(kind==='fit'?'.fit':'.prep');
  if(panel){panel.open=true;panel.querySelector('select,textarea')?.focus();panel.scrollIntoView({block:'start'});}
}
function questionFor(i){
  const j=s.jobs[i];
  const defaultQuestion=decision(s,j)===1||!conditionOf(s)?'Какие задачи предстоит решить в первый месяц?':norm(j.criterion)===norm(conditionOf(s))&&j.interviewQuestion||priorityQuestion(conditionOf(s));
  modal('Вопрос к будущей встрече',`<form id="meeting" data-index="${i}"><p>${esc(j.name)} · ${esc(j.company)}</p>
    <label>О чём хотите спросить?<textarea id="talk" required maxlength="600">${esc(j.talk||defaultQuestion)}</textarea></label>
    <small>Вопрос останется в журнале. Повторно писать работодателю сейчас не нужно.</small>
    <div class="actions">${submit('Записать вопрос')}</div></form>`);
}
function useQuery(){
  if(!draft.q?.trim()||draft.dirty) return;
  if(norm(s.goal)!==norm(draft.q)) s.done.resume=s.answers[2]===0;
  s.goal=draft.q;s.terms=[...draft.terms];s.salary=draft.min;s.city=draft.city;
  s.format=norm(s.city)==='удаленно'?1:norm(s.city)!=='норильск'?3:[1,3].includes(s.format)?0:s.format;
  s.answers[3]=s.format;s.answers[1]=0;
  resetSearch();save('Изменена цель поиска');go('today');toast('Новая цель сохранена. Журнал остался на месте.');
}

function myStep(practice=false,second=false) {
  const x=second?s.queuedStep:s.nextStep;
  const tip=practice?'Выберите небольшую задачу, чтобы попробовать свои силы после перерыва. '+promptFor(s.goal)[0]:
    'Выберите одно посильное дело. Например, попросить знакомого посмотреть резюме или договориться о пробном собеседовании.';
  modal(x?'Мой шаг':practice?'С чего начать практику?':'Что вы хотите сделать?',`<form id="stepForm" data-slot="${second?1:0}">
    <p>${x?'Дату можно изменить. Когда закончите, отметьте результат. Он сохранится в разделе «Прогресс».':esc(tip)}</p>
    <label>Мой шаг<input id="stepText" required maxlength="2000" value="${esc(x?.text)}" placeholder="${practice?'Повторить знакомую задачу':'Попросить отзыв о резюме'}"></label>
    <label>Когда вернуться к этому делу<input type="date" id="stepDue" required value="${esc(x?.date||today())}"></label>
    <small>Дело появится в разделе «Мой план». Уведомление на телефон не придёт.</small>
    ${x?`<label>Что получилось<textarea rows="3" maxlength="800" id="outcome" placeholder="Можно оставить пустым">${esc(x.outcome)}</textarea></label>`:''}
    <div class="actions">${x?btn('Шаг выполнен','finishStep','primary')+'<button type="submit">Сохранить изменения</button>'+btn('Удалить шаг','removeStep','text'):submit('Добавить в план')}</div>
  </form>`);
}
function saveMyStep(finished){
  if(!$('stepForm').reportValidity()) return;
  const text=$('stepText').value.trim(),date=$('stepDue').value;
  if(!text) return invalid('stepText','Опишите своё дело.');
  const key=$('stepForm').dataset.slot==='1'?'queuedStep':'nextStep';
  const item={goal:s[key]?.goal??s.goal,text,date,outcome:$('outcome')?.value.trim()||''};
  if(finished) {
    s.stepsTaken=[{...item,finished:today()},...(s.stepsTaken||[])];
    s[key]=null;
    if(!s.nextStep){s.nextStep=s.queuedStep;s.queuedStep=null;}
  } else s[key]=item;
  save(finished?'Выполнен свой шаг':'Обновлён личный план');go('today');
  toast(finished?'Результат сохранён в разделе «Прогресс»':'Ваш шаг сохранён в плане');
}

function setCriterion(text) {
  s.condition=text;
  s.skipCriterion=!text;
  save('Обновлено условие выбора');go('today');
  toast(text?'Условие сохранено':'Условие можно добавить позже в разделе «Моя цель»');
}
