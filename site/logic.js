'use strict';
const professions = [
  {"name": "Швея", "terms": ["швея", "швея-портная", "оператор швейного оборудования"], "keys": "шитье пошив"},
  {"name": "Портной", "terms": ["портной", "закройщик", "мастер по ремонту одежды"], "keys": "ателье"},
  {"name": "Бухгалтер", "terms": ["бухгалтер", "бухгалтер по первичной документации", "бухгалтер по расчету зарплаты"], "keys": "учет"},
  {"name": "Кадровый специалист", "terms": ["специалист по кадрам", "инспектор по кадрам", "специалист по кадровому делопроизводству"], "keys": "кадровик кдп hr"},
  {"name": "Рекрутер", "terms": ["рекрутер", "специалист по подбору персонала", "менеджер по подбору персонала"], "keys": "hr"},
  {"name": "Электромонтер", "terms": ["электромонтер", "электрик", "техник-электрик", "электромеханик", "электромонтажник"], "keys": "электромонтёр"},
  {"name": "Сварщик", "terms": ["сварщик", "электрогазосварщик", "электросварщик"], "keys": "сварка"},
  {"name": "Слесарь", "terms": ["слесарь", "слесарь-ремонтник", "слесарь механосборочных работ", "слесарь-электрик", "слесарь по ремонту автомобилей", "слесарь-сантехник"], "keys": "ремонт"},
  {"name": "Водитель", "terms": ["водитель автомобиля", "водитель-экспедитор", "водитель", "водитель погрузчика", "водитель автобуса"], "keys": "шофер"},
  {"name": "Машинист", "terms": ["машинист", "машинист крана", "машинист экскаватора"], "keys": "спецтехника"},
  {"name": "Горнорабочий", "terms": ["горнорабочий", "проходчик", "бурильщик"], "keys": "шахта рудник"},
  {"name": "Металлург", "terms": ["металлург", "плавильщик", "аппаратчик"], "keys": "металлургия"},
  {"name": "Инженер", "terms": ["инженер", "инженер-технолог", "инженер ПТО", "ведущий инженер", "инженер по наладке и испытаниям"], "keys": "техника"},
  {"name": "Продавец", "terms": ["продавец", "продавец-консультант", "продавец-кассир"], "keys": "торговля"},
  {"name": "Повар", "terms": ["повар", "повар-универсал", "помощник повара"], "keys": "кухня"},
  {"name": "Кладовщик", "terms": ["кладовщик", "комплектовщик", "работник склада", "грузчик"], "keys": "склад"},
  {"name": "Уборщик", "terms": ["уборщик помещений", "уборщица", "клинер"], "keys": "уборка"},
  {"name": "Администратор", "terms": ["администратор", "администратор ресепшен"], "keys": "ресепшн"},
  {"name": "Учитель", "terms": ["учитель", "педагог", "преподаватель"], "keys": "школа"},
  {"name": "Воспитатель", "terms": ["воспитатель", "помощник воспитателя"], "keys": "детский сад"},
  {"name": "Медицинская сестра", "terms": ["медицинская сестра", "медицинский брат", "медсестра"], "keys": "медицина"},
  {"name": "Врач", "terms": ["врач", "врач-терапевт"], "keys": "медицина"},
  {"name": "Разработчик", "terms": ["разработчик", "программист", "инженер-программист"], "keys": "it айти"},
  {"name": "Дизайнер", "terms": ["дизайнер", "графический дизайнер", "веб-дизайнер"], "keys": "дизайн"},
  {"name": "Звукорежиссер", "terms": ["звукорежиссер", "звукооператор", "звуковой дизайнер"], "keys": "звук"},
  {"name": "Экономист", "terms": ["экономист", "финансовый аналитик"], "keys": "финансы"},
  {"name": "Охранник", "terms": ["охранник", "сотрудник охраны"], "keys": "охрана"},
  {"name": "Парикмахер", "terms": ["парикмахер", "барбер"], "keys": "стрижка"},
  {"name": "Курьер", "terms": ["курьер", "пеший курьер", "водитель-курьер"], "keys": "доставка"},
  {"name": "Делопроизводитель", "terms": ["делопроизводитель", "секретарь", "офис-менеджер"], "keys": "документы"},
  {"name": "токарь", "terms": ["токарь", "фрезеровщик", "токарь-расточник"], "keys": "станки чпу"},
  {"name": "диспетчер", "terms": ["диспетчер", "оператор по наземному обслуживанию воздушного судна", "авиационный техник"], "keys": "авиация аэропорт"},
  {"name": "менеджер по продажам", "terms": ["менеджер по продажам", "специалист по работе с клиентами"], "keys": "клиенты"},
  {"name": "мастер", "terms": ["мастер", "начальник смены", "начальник участка"], "keys": "производство"},
  {"name": "специалист по охране труда", "terms": ["специалист по охране труда", "инженер по охране труда"], "keys": "безопасность"},
  {"name": "юрист", "terms": ["юрист", "юрисконсульт"], "keys": "право"},
  {"name": "оператор контактного центра", "terms": ["оператор контактного центра", "специалист поддержки", "оператор колл-центра"], "keys": "удаленно"}
];

const norm = v => String(v ?? '').toLocaleLowerCase('ru').replace(/ё/g,'е')
  .replace(/[‐‑‒–—−]/g,'-').replace(/[\s\u00a0]+/g,' ').trim();
const tokens = v => norm(v).split(/[^a-zа-я0-9+#]+/u).filter(Boolean);
const safeURL = v => {
  try {
    const u = new URL(v);
    return /^https?:$/.test(u.protocol) && !u.username && !u.password ? u.href : '';
  } catch { return ''; }
};
function candidates(q,list=[]) {
  const match=norm(q);
  if(!match) return [];
  const found=professions.filter(p=>norm([p.name,p.keys,...p.terms].join(' ')).includes(match));
  const names=[...found.flatMap(p=>p.terms), ...list.map(x=>x.name).filter(n=>norm(n).includes(match))];
  return [...new Map(names.map(name=>[norm(name),name])).values()].filter(n=>norm(n)!==match).slice(0,8);
}
// Words must be adjacent and complete. Keep grades and divisions in the displayed title.
function matches(name,term) {
  const n=tokens(name), q=tokens(term);
  if (!q.length) return false;
  return n.some((_,i)=>q.every((item,k)=>item===n[i+k]));
}
function search(list,terms,salary=0,city='Норильск') {
  const seen=new Set(), results=[];
  for(const item of list) {
    if(!item || typeof item.name!=='string' || !item.name.trim() || !safeURL(item.url) || !item.id) continue;
    if(!/^(?:г\.?\s*)?норильск(?:,|$)/.test(norm(item.address)) || norm(city)!=='норильск') continue;
    if(terms.length && !terms.some(t=>matches(item.name,t))) continue;
    if(Number(salary)>0 && !(Number(item.min)>=Number(salary))) continue;
    if(seen.has(item.id)) continue;
    seen.add(item.id);
    results.push(item);
  }
  return results;
}
const localDate = (d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const today=()=>localDate();
const plus=(n,from=today())=>{
  const d=new Date(from+'T12:00:00');
  d.setDate(d.getDate()+n);
  return localDate(d);
};
function ageClass(x,now=Date.now()) {
  const hours=(now-Date.parse(x.checked))/36e5;
  if(!Number.isFinite(hours) || hours>72 || hours< -1) return 'expired';
  let prior=false;
  if(x.period) {
    const d=new Date(now+7*36e5), [y,m]=x.period.split('-').map(Number);
    const months=(d.getUTCFullYear()-y)*12 + d.getUTCMonth()+1-m;
    if(!Number.isFinite(months)||months>1||months<0) return 'expired';
    prior=months===1;
  }
  return (prior||x.cached||hours>24)?'check':'recent';
}
const plans={
  'Найдена':['Проверить условия и подготовить отклик',0,'Сравните требования с опытом. Если условия подходят, отправьте отклик на сайте работодателя.'],
  'Отклик отправлен':['Проверить ответ работодателя',7,'Если ответа нет, можно один раз вежливо напомнить о себе. Если вам назвали срок, дождитесь его.'],
  'Напомнил о себе':['Проверить переписку',7,'Если ответа по-прежнему нет, перенесите запись в архив и продолжайте поиск.'],
  'Приглашение':['Согласовать время встречи',0,'Уточните дату, время, адрес или ссылку. Затем выберите «Встреча назначена».'],
  'Встреча назначена':['Подготовиться к встрече',1,'Запишите время в заметках. Подготовьте пример работы и два вопроса об условиях. После встречи отметьте её в журнале.'],
  'Собеседование':['Уточнить решение после встречи',3,'Проверьте почту и сообщения. Если обещанный срок прошёл, уточните результат.'],
  'Предложение':['Сверить условия предложения',1,'Уточните оплату на руки, график, обязанности, дату выхода и срок для ответа.'],
  'Принято':['Подготовиться к первому дню',1,'Уточните место встречи, время и что взять с собой. После первой смены отметьте выход на работу.'],
  'На работе':['Обсудить первые задачи',null,'Уточните, как руководитель оценит первую неделю работы.'],
  'Отказ':['Разобрать обратную связь',null,'Запись останется в архиве. Если работодатель назвал причину, сохраните её в заметках.'],
  'Закрыта':['Завершить работу с вакансией',null,'Запись останется в архиве. Её можно будет вернуть в журнал.'],
  'Уточнение':['Проверить ответ на вопрос',3,'Вы уточнили условия. Когда придёт ответ, решите, стоит ли отправлять резюме.']
};
const labels=['Вакансия сохранена','Отклик отправлен','Повторное письмо отправлено','Получено приглашение','Встреча назначена','Собеседование прошло','Есть предложение','Предложение принято','Вышел на работу','Получен отказ','Больше не рассматриваю','Вопрос задан, жду ответа'];
const statuses=Object.keys(plans);
const labelFor=st=>labels[statuses.indexOf(st)] || st;
const due=st=>plans[st][1]===null?'':plus(plans[st][1]);
const active=j=>!j.archived && !['Отказ','Закрыта'].includes(j.status);
const isWaiting=j=>active(j)&&['Отклик отправлен','Напомнил о себе','Собеседование','Уточнение'].includes(j.status);
const isSaved=j=>active(j)&&j.status==='Найдена'&&!j.date;
const belongs=(s,j)=>!s.goal||norm(j.routeGoal??s.goal)===norm(s.goal)||matches(j.name,s.goal);
const jobLine=j=>j.name+(j.company?' · '+j.company:'');
function flags(j,st) {
  if(st==='На работе')j.started=true;
  if(st==='Уточнение')j.contacted=true;
  if(['Отклик отправлен','Напомнил о себе'].includes(st)) j.applied=true;
  if(['Приглашение','Встреча назначена'].includes(st)) j.responded=true;
  if(st==='Собеседование') j.interviewed=true;
  if(['Предложение','Принято','На работе'].includes(st)) j.offered=true;
  if(st==='Отказ') j.refused=true;
}
const startsNewAttempt=(j,status)=>j.status!==status&&!['Закрыта','Отказ'].includes(status);
function change(j,status,date) {
  if(startsNewAttempt(j,status))j.noReply=false;
  j.history??=[];
  if(j.status!==status || j.date!==date || !j.history.length)
    j.history.push({status,date:today(),next:date});
  flags(j,status);
  j.status=status;
  j.date=plans[status][1]===null?'':date;
  j.archived=['Отказ','Закрыта'].includes(status);
}
function fresh() {
  return {ready:false,answers:[],goal:'',city:'Норильск',terms:[],salary:'',jobs:[],done:{},events:[],
    examples:[],condition:'',stepsTaken:[],nextStep:null,help:false,minutes:0,advice:'',paused:false,employed:false,skills20:'',resume:'',question:'',format:0};
}
function migrate(old) {
  if(!old||!Array.isArray(old.jobs)||!Array.isArray(old.answers)) throw Error('bad backup');
  const s={...fresh(),...old};
  if(typeof s.goal!=='string'||typeof s.city!=='string'||typeof s.skills20!=='string'||s.events?.some(e=>!e||typeof e.t!=='string')) throw Error('bad profile');
  s.city=s.city||'Норильск';
  if(old.answers[3]===1 && !old.format && s.city==='Норильск') s.city='Удалённо';
  s.format=s.answers[3]??0;
  s.skillsGoal=typeof old.skillsGoal==='string'?old.skillsGoal:s.goal;
  s.examples=Array.isArray(old.examples)?old.examples.filter(x=>x&&typeof x.key==='string'&&typeof x.text==='string'):[];
  s.condition=typeof old.condition==='string'?old.condition:'';

  const validStep=x=>x&&typeof x.text==='string'&&x.text.trim()&&typeof x.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&Number.isFinite(Date.parse(x.date));
  s.nextStep=validStep(s.nextStep)?s.nextStep:null;
  s.queuedStep=validStep(s.queuedStep)?s.queuedStep:null;
  if(!s.nextStep&&s.queuedStep){s.nextStep=s.queuedStep;s.queuedStep=null;}
  s.stepsTaken=Array.isArray(s.stepsTaken)?s.stepsTaken.filter(validStep):[];
  if(s.skills20&&s.skillsGoal&&!s.examples.some(x=>x.key===norm(s.skillsGoal)))
    s.examples.push({key:norm(s.skillsGoal),text:s.skills20,allow:false});
  if(!s.done || typeof s.done!=='object') s.done={};
  if(!Array.isArray(s.events)) s.events=[];
  if(!Array.isArray(s.terms)) s.terms=[];
  s.terms=s.terms.filter(t=>norm(t)===norm(s.goal)||candidates(s.goal).some(c=>norm(t)===norm(c)));
  s.jobs=s.jobs.map((j,i)=>{
    if(!j||typeof j.name!=='string') throw Error('bad job');
    const x={...j,id:String(j.id||'legacy-'+i),url:safeURL(j.url),document:safeURL(j.document)};
    if(typeof x.routeGoal!=='string') x.routeGoal=s.goal;
    if(!statuses.includes(x.status)) x.status='Найдена';
    if(!Array.isArray(x.history)) x.history=[];
    x.history=x.history.filter(h=>h && typeof h.status==='string');
    if(typeof x.example!=='string') x.example='';
    for(const entry of x.history) if(entry) flags(x,entry.status);
    flags(x,x.status);
    if(!/^\d{4}-\d\d-\d\d$/.test(x.date)) x.date=x.status==='Найдена'?'':due(x.status);
    if(!x.drafts || typeof x.drafts!=='object') x.drafts={};
    return x;
  });
  if(typeof s.needsEntry!=='boolean')s.needsEntry=s.answers[4]>0&&!s.jobs.some(j=>belongs(s,j)&&j.status!=='Найдена');
  return s;
}
function stats(jobs) {
  return [jobs.length,...['applied','responded','interviewed','offered','refused'].map(k=>jobs.filter(j=>j[k]).length)];
}
function queue(s) {
  return s.jobs.map((j,i)=>({j,i})).filter(({j})=>active(j)&&j.date)
    .sort((a,b)=>a.j.date.localeCompare(b.j.date)||statuses.indexOf(b.j.status)-statuses.indexOf(a.j.status));
}
if(typeof module!=='undefined') module.exports={norm,search,migrate,fresh,candidates,plus,queue,stats,change,ageClass,safeURL};
