'use strict';
const assert=require('node:assert/strict');
const {norm,search,candidates,migrate,stats,change,ageClass,plus,safeURL}=require('../site/logic.js');
const list=['Слесарь-ремонтник 4–5 разряда (ТОФ)','Слесарь по ремонту вентиляции','Электрослесарь','Швея-портная','Электромонтёр'].map((name,i)=>({name,id:'n'+i,url:'https://example.org/'+i,address:'Норильск',min:i?0:100000}));
assert.equal(search(list,['слесарь']).length,2);
assert.equal(search(list,['слесарь ремонтник']).length,1);
assert.equal(search(list,['слесарь','швея'],90000).length,1);
assert.equal(search(list,['швея'],1).length,0);
assert.equal(search(list,['швея'],0,'Москва').length,0);
assert.equal(search([...list,...list],['электромонтер']).length,1);
assert(candidates('кадровик').includes('специалист по кадрам'));
assert.equal(safeURL('javascript:alert(1)'),'');
assert.equal(plus(7,'2026-12-29'),'2027-01-05');
const now=Date.parse('2026-12-29T10:00:00Z');
for(const [age,result] of [[0,'recent'],[25,'check'],[73,'expired']]) {
  assert.equal(ageClass({checked:new Date(now-age*36e5).toISOString()},now),result);
}
const old=migrate({jobs:[{name:'Диспетчер',status:'Найдена'}],answers:[],goal:'Швея',terms:['слесарь']});
assert.equal(old.terms.length,0);
for(const st of ['Отклик отправлен','Отклик отправлен','Приглашение','Собеседование','Отказ']) change(old.jobs[0],st,'2026-12-31');
assert.deepEqual(stats(old.jobs),[1,1,1,1,0,1]);
assert.equal(old.jobs[0].date,'');
console.log('OK · matching, dates, duplicates, safety, migration, history');

// Execute the same browser scripts together. No DOM access is needed for planning.
const fs=require('node:fs'),path=require('node:path');
const ctx={fmt:x=>x};
require('node:vm').runInNewContext(['logic','personal'].map(file=>
  fs.readFileSync(path.join(__dirname,'../site/'+file+'.js'),'utf8')).join('\n'),ctx);
const day='2026-12-30';
const applicant=(situation,condition='')=>ctx.migrate({
  goal:'Слесарь',jobs:[],answers:[situation,0,0,0,0],condition,ready:true
});
const plan=s=>ctx.planFor(s,day);
const shift='Только дневные смены';
assert.equal(plan(applicant(0)).label,'Записать пример');
assert.equal(plan(applicant(2)).label,'Сопоставить задачи');
assert.equal(plan(applicant(3)).action,'myStep:practice');
assert.equal(plan(applicant(4)).action,'condition');
assert.equal(plan(applicant(4,shift)).action,'target');
assert.equal(plan({...applicant(4),skipCriterion:true}).action,'target');
assert.match(ctx.priorityQuestion('Удалённо из дома'),/удалённо/);
assert.match(ctx.priorityQuestion(shift),/ночные/);
const person=applicant(0,shift);
const job={name:'Слесарь-ремонтник',routeGoal:'Слесарь',status:'Найдена',date:day};
person.jobs.push(job);
assert.equal(plan(person).action,'fit:0');
Object.assign(job,{fit:2,criterion:shift});
assert.match(plan(person).body,/не выполняется/);
person.condition='Нужен наставник';
assert.equal(ctx.decision(person,job),0);
person.condition=shift;
job.fit=1;
assert.equal(plan(person).action,'proof:0');
person.examples=[{key:'слесарь',text:'Мой опыт',allow:false}];
assert.equal(ctx.personalExample(person,job),'');
person.examples[0].allow=true;
assert.equal(ctx.personalExample(person,job),'Мой опыт');
assert.equal(ctx.personalExample(person,{name:'Швея'}),'');
assert.equal(ctx.personalExample(person,{...job,routeGoal:'Швея'}),'');
assert.equal(plan(person).action,'write:0');
person.nextStep={date:day,text:'Изучить чертёж'};
assert.equal(plan(person).action,'myStep');
person.jobs.push({...job,status:'Встреча назначена',date:plus(1,day),talk:'Покажете производство?'});
assert.equal(plan(person).action,'job:1');
assert.match(plan(person).body,/Покажете производство/);
assert.doesNotMatch(plan(person).body,/ночные/);
person.jobs[1].date=plus(-1,day);
assert.match(plan(person).title,/прошла встреча/);
person.paused=true;assert.equal(plan(person).action,'pause');
const oldProfile=ctx.migrate({jobs:[],answers:[3,0,0,0,0],skills20:'Из старой версии',goal:'Слесарь'});
assert.equal(ctx.personalExample(oldProfile,job),'');
assert.equal(ctx.careerBook(oldProfile).text,'Из старой версии');
const switched=applicant(2);
switched.jobs=Array.from({length:5},()=>({name:'Дизайнер',routeGoal:'Дизайнер',archived:true,refused:true}));
assert.equal(plan(switched).action,'experience');
console.log('OK · tailored paths, priority, personal criterion, manual review, consent, separate goals');
