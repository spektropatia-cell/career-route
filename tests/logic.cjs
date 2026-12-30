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
