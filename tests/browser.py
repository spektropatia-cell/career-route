"""Run with Playwright and local Chromium. Test data stay in a temporary browser profile."""
import os, json, pathlib, sys, tempfile
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1]
url = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8210/'
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("BROWSER") or None,headless=True)
    pg=browser.new_page(locale='ru-RU', timezone_id='Asia/Krasnoyarsk')
    pg.set_default_timeout(6000)
    pg.on("pageerror",lambda e: errors.append(str(e)))
    def el(s):return pg.locator(s).first
    def click(a):el('[data-a="'+a+'"]').click()
    def fill(id,v):el('#'+id).fill(v)
    def submit(form):el('#'+form+' [type=submit]').click()
    def read():return pg.evaluate("JSON.parse(localStorage.getItem('career-route-14'))")
    def fresh():
        pg.goto(url)
        pg.evaluate('localStorage.clear()')
        pg.reload()
    def start(stage,job,cv='0',situ='0'):
        el('input[name=stage][value="'+str(stage)+'"]').check()
        submit('wizard')
        if job:fill('goal',job)
        else:el('#unsure').check()
        submit('wizard')
        el('#situation').select_option(situ)
        el('#cv').select_option(cv)
        submit('wizard')
        el('.hero').wait_for()
    def check_width():
        assert pg.evaluate("document.body.scrollWidth <= innerWidth+1"),pg.url
    fresh()
    for w in [320,375,390,768,1024,1440]:
        pg.set_viewport_size(dict(width=w,height=850))
        check_width()
    start(0,'Слесарь')
    pg.wait_for_function("document.querySelector('.hero img').naturalWidth>0")
    assert 'практики' in el('.hero').inner_text()
    el('.hero [data-a="experience"]').click()
    fill('evidence','Пример стажировки.');el('#allowExample').check();submit('experienceForm')
    el('.hero [data-a="condition"]').click(); fill('criterion','Только дневные смены');submit('criterionForm')
    click('contact'); click('target')
    el('.result').wait_for()
    assert 'Слесарь-ремонтник' in el('.result').inner_text()
    assert 'area=246' in el('a[href*="hh.ru"]').get_attribute('href')
    el('.result button').click()
    assert read()['jobs'][0]['date']==''
    pg.reload();assert pg.evaluate('queue(s).length')==0
    click('saved');click('begin:0');click('fit:0')
    assert 'смен' in el('#interviewQuestion').input_value()
    el('#fitValue').select_option('2');fill('employerAnswer','Есть ночные смены.');submit('jobForm')
    assert 'не выполняется' in el('.hero').inner_text()
    click('job:0');el('.fit summary').click();el('#fitValue').select_option('1');fill('employerAnswer','Уточнили график. Только утро.');submit('jobForm')
    assert 'Пример стажировки.' in pg.evaluate("template(s.jobs[0],0)")
    click('job:0')
    el('.prep summary').click()
    click('reuse:0')
    assert el('#example').input_value()=='Пример стажировки.'
    fill('example','Пример для слесаря')
    click('saveWrite')
    assert 'Пример для слесаря' in el('#letter').input_value()
    assert 'Слесарь-ремонтник' in el('#letter').input_value()
    fill('letter','Мой черновик')
    el('#letterType').select_option('1')
    el('#letterType').select_option('0')
    assert el('#letter').input_value()=='Мой черновик'
    submit('sentForm')
    assert read()['jobs'][0]['status']=='Отклик отправлен'
    click('undoMark')
    assert read()['jobs'][0]['status']=='Найдена' and not read()['jobs'][0].get('applied')
    assert 'Продолжите письмо' in el('.hero').inner_text()
    click('job:0')
    el('#status').select_option('1')
    assert el('#due').input_value()==pg.evaluate('plus(7)')
    fill('notes','Позвонить в четверг')
    submit('jobForm')
    click('go:today')
    assert 'Проверить ответ' in el('.task').inner_text()
    click('interview:0');fill('talk','Кто покажет оборудование?');submit('meeting')
    assert 'Кто покажет оборудование?' in el('.hero').inner_text()
    click('job:0')
    el('#status').select_option('4')
    click('date:3')
    submit('jobForm')
    click('go:today')
    assert 'встрече' in el('.hero').inner_text() and 'Кто покажет оборудование?' in el('.hero').inner_text()
    click('job:0')
    el('#status').select_option('9')
    submit('jobForm')
    assert 'Получен отказ' in el('.result').inner_text()
    click('job:0');click('restore:0')
    assert read()['jobs'][0]['note']=='Позвонить в четверг'
    pg.reload()
    assert read()['jobs'][0]['drafts']['0']=='Мой черновик'
    print('OK · profile, search, draft, follow-up, interview, refusal, archive, reload',flush=True)
    click('go:jobs')
    el('.result').wait_for()
    fill('query','Швея')
    assert not pg.locator('.result').count() and not pg.locator('#results a').count()
    click('go:journal');click('go:jobs')
    assert el('#query').input_value()=='Швея' and not pg.locator('.result').count()
    submit('searchForm');el('#results .box a[href*="hh.ru"]').wait_for()
    assert 'Слесарь' not in el('#results').inner_text()
    assert read()['goal']=='Слесарь' and read()['city']=='Норильск'
    assert 'нет совпадений' in el('#results').inner_text()
    fill('query','Кадровик')
    assert 'специалист по кадрам' in el('#variants').inner_text()
    fill('query','Слесарь')
    fill('min','50000');submit('searchForm')
    click('noMin');el('.result').wait_for()
    fill('city','Удалённо');submit('searchForm')
    assert not pg.locator('.result').count() and 'REMOTE' in el('a[href*="hh.ru"]').get_attribute('href')
    click('all');el('.result').wait_for()
    count=pg.evaluate('results.length')
    assert pg.locator('.result').count()==min(8,count)
    if count>8:
        click('more')
        assert pg.locator('.result').count()==min(18,count)
    else:
        assert not pg.locator('[data-a="more"]').count()
    for w in [320,390,768,1024,1440]:
        pg.set_viewport_size(dict(width=w,height=800))
        check_width()
    print('OK · clearing stale data, title suggestions, min salary, remote, mobile',flush=True)
    pg.set_viewport_size(dict(width=390,height=844))
    click('sections');el('dialog [data-a="go:stats"]').click();check_width()
    click('sections');el('dialog [data-a="go:guide"]').click();check_width()
    pg.set_viewport_size(dict(width=1280,height=820))
    click('ask');fill('question','Как начать?');submit('ask')
    click('settings');click('role:coach');fill('advice','Попробуйте начать с примера из практики.');fill('minutes','15');submit('consult')
    assert read()['minutes']==15
    click('home')
    assert 'Попробуйте начать' in el('#main').inner_text()
    click('myStep');fill('stepText','Собрать портфолио');submit('stepForm')
    click('adopt');submit('adopt')
    assert read()['nextStep']['text']=='Собрать портфолио' and 'Попробуйте' in read()['queuedStep']['text']
    click('brief');assert 'Собрать портфолио' in el('#brief').inner_text();click('close')
    click('myStep:second');click('finishStep')
    assert not read()['queuedStep'] and read()['nextStep']['text']=='Собрать портфолио'
    click('settings');click('role:lead')
    assert '15 мин' in el('.staff').inner_text()
    click('home');click('about')
    with tempfile.TemporaryDirectory() as td:
        with pg.expect_download() as dl:click('export')
        path=pathlib.Path(td)/'sample.json'
        dl.value.save_as(path)
        pg.on('dialog',lambda d:d.accept())
        click('reset')
        assert len(read()['jobs'])==0
        click('about');el('#backup').set_input_files(path)
        el('.hero').wait_for()
        assert len(read()['jobs'])==1
    print('OK · local consultation, stats, backup and restore',flush=True)
    fresh();start(0,'','2')
    el('.hero button').click()
    click('try:0:0')
    el('.hero [data-a="experience"]').click()
    fill('evidence','Пример из практики.');submit('experienceForm')
    click('resumeReview');click('resume')
    assert read()['done']['resume']
    fresh();start(0,'Слесарь',situ='2')
    assert 'Сопоставить задачи' in el('.hero').inner_text()
    el('.hero button').click()
    fill('evidence','Проверял чертежи');fill('bridge','Это поможет при сборке.')
    submit('experienceForm')
    assert 'Проверял чертежи. Это поможет при сборке.' in el('.compass').inner_text()
    assert pg.evaluate("personalExample(s,{name:'Слесарь'})")==''  # explicit opt-in only
    click('go:jobs'); fill('query','Швея');submit('searchForm');click('useQuery')
    assert read()['goal']=='Швея' and 'Проверял чертежи' not in el('.compass').inner_text()
    fresh();start(0,'Слесарь',situ='3')
    assert 'практику' in el('.hero').inner_text()
    el('.hero button').click();fill('stepText','Разобрать учебный чертёж');submit('stepForm')
    pg.reload()
    assert 'Разобрать учебный чертёж' in el('.hero').inner_text()
    el('.hero button').click();fill('outcome','Вспомнил условные обозначения');click('finishStep')
    assert not read()['nextStep'] and 'практики' in el('.hero').inner_text()
    click('go:stats');assert 'Вспомнил условные обозначения' in el('#main').inner_text()
    fresh();start(0,'Слесарь',situ='4')
    assert 'ради чего' in el('.hero').inner_text()
    el('.hero button').click();click('criterion:0');submit('criterionForm')
    assert 'Только дневные смены' in el('.hero').inner_text() and 'Подготовить обращение' in el('.hero').inner_text()
    for w in [320,375,390,768,1024,1440]:
        pg.set_viewport_size(dict(width=w,height=850))
        check_width()
    print('OK · tailored paths, goal isolation, self-selected steps, reflection and opt-in',flush=True)
    click('settings'); el('dialog [data-a=profile]').click();submit('wizard')
    el('#format').select_option('3');fill('toCity','Красноярск');submit('wizard');submit('wizard')
    assert read()['city']=='Красноярск' and 'Красноярск' in el('.compass').inner_text()
    click('go:jobs')
    assert 'area=54' in el('a[href*="hh.ru"]').get_attribute('href')
    click('go:today');click('condition');click('skipCriterion')
    assert read()['skipCriterion'] and not read()['condition']
    assert el('.hero button').get_attribute('data-a')=='contact'
    def fast(t,job='Слесарь'):
        fresh();el('input[name=stage][value="'+str(t)+'"]').check();submit('wizard')
        assert not pg.locator('#cv,#goal').count()
        fill('roleName',job);fill('org','Мастерская')
    fast(2,'Швея')
    fill('termsNote','<img src=x onerror=alert(1)>')
    el('#knownTime').check();fill('meetWhen',pg.evaluate('plus(1)'));submit('fastStart')
    assert read()['jobs'][0]['status']=='Встреча назначена'
    click('job:0');assert not pg.locator('dialog img').count();click('close')
    fast(3)
    fill('checkWhen',pg.evaluate('plus(9)'));submit('fastStart')
    pg.reload();assert 'подождать' in el('.hero').inner_text()
    click('reply:0');click('result:0:6');submit('outcomeForm')
    assert read()['jobs'][0]['status']=='Предложение'
    click('result:0:7')
    fill('newDate',pg.evaluate('today()'));submit('outcomeForm')
    assert not read()['employed'] and read()['jobs'][0]['status']=='Принято'
    click('later:0');fill('newDate',pg.evaluate('plus(1)'));submit('outcomeForm')
    assert not pg.locator('[data-a="result:0:8"]').count() and not read()['employed']
    click('job:0');click('date:0');submit('jobForm')
    click('result:0:8');submit('outcomeForm');pg.reload()
    assert read()['employed'] and read()['jobs'][0]['started']
    click('topic:6');click('done:6');pg.reload()
    assert 'завершили маршрут' in el('.hero').inner_text()
    print('OK · agreement, rescheduled date, confirmed first day, completed first week',flush=True)
    print('OK · short entry, appointment, interview wait, employer decision and escaping',flush=True)
    for w in [320,390,1440]:
        pg.set_viewport_size(dict(width=w,height=850))
        fast(5);check_width();submit('fastStart');check_width()
        assert 'набор' in el('#letter').input_value()
        assert read()['jobs'][0]['status']=='Найдена'
        submit('sentForm')
        assert read()['jobs'][0]['status']=='Уточнение' and not read()['jobs'][0].get('applied')
        click('reply:0');click('result:0:0');fill('comment','Можно прислать резюме');submit('outcomeForm')
        assert 'Можно прислать' in read()['jobs'][0]['note']
        check_width()
    fast(1);fill('checkWhen',pg.evaluate('today()'));submit('fastStart')
    click('reply:0');click('silent:0');click('write:0')
    assert el('#letterType').input_value()=='1'
    fill('replyBy',pg.evaluate('today()'));submit('sentForm')
    click('reply:0');click('silent:0')
    assert not pg.locator('dialog [data-a="write:0"]').count()
    click('result:0:10');submit('outcomeForm')
    assert read()['jobs'][0]['noReply'] and not read()['jobs'][0].get('refused')
    pg.reload();assert 'fast:' not in el('.hero button').get_attribute('data-a')
    print('OK · enquiry, follow-up, silence distinct from rejection, reload',flush=True)
    sample=dict(ready=True,answers=[2,0,0,0,0],goal='Слесарь',
                jobs=[dict(name='Слесарь',status='Закрыта',noReply=True,applied=True,archived=True,company='Пример '+str(i)) for i in range(3)])
    pg.evaluate("v=>localStorage.setItem('career-route-14',JSON.stringify(v))",sample)
    pg.reload();click('review');fill('changeOne','Показать навык чтения чертежей');submit('reviewForm')
    pg.reload();assert 'чтения чертежей' in el('.hero').inner_text()
    click('myStep');click('finishStep')
    assert el('.hero button').get_attribute('data-a')!='review'
    fast(2);submit('fastStart');click('result:0:4')
    fill('comment','Встреча в переговорной');submit('outcomeForm')
    assert 'в переговорной' in el('.hero').inner_text()
    click('result:0:5');submit('outcomeForm')
    assert 'подождать' in el('.hero').inner_text()
    click('reply:0');click('result:0:9');submit('outcomeForm')
    assert read()['jobs'][0]['refused'] and read()['jobs'][0]['interviewed']
    print('OK · no invitation review, agreed time and interview feedback',flush=True)
    old=dict(ready=True,answers=[1,0,0,0,1],goal='Слесарь',jobs=[dict(status='Отклик отправлен',name='Старая запись',note='Опыт',date='2026-10-10')],terms=['швея'])
    pg.evaluate("v=>localStorage.setItem('career-route-14',JSON.stringify(v))",old)
    pg.reload()
    assert 'Старая запись' in el('.hero').inner_text()
    click('job:0');assert el('#notes').input_value()=='Опыт';click('close')
    if not url.startswith('file:'):
        pg.evaluate("""() => {
          window.calls=[];
          window.fetch=()=>new Promise(resolve=>calls.push(resolve));
          window.reply=(i,x)=>calls[i]({ok:true,json:async()=>({items:[{id:i+1,name:x,company:'Test',address:'Норильск',url:'https://example.org/',checked:new Date().toISOString()}]})});
        }""")
        click('go:jobs')
        fill('query','Швея');submit('searchForm')
        pg.evaluate("reply(1,'Швея')")
        el('.result').wait_for()
        pg.evaluate("reply(0,'Слесарь')")
        assert 'Швея' in el('.result').inner_text() and 'Слесарь' not in el('#results').inner_text()
        pg.evaluate("window.fetch=async()=>({ok:false})")
        click('refresh')
        assert 'Не удалось' in el('#results').inner_text() and not pg.locator('.result').count()
    print('OK · migration, request isolation and network error',flush=True)
    fresh()
    el('input[name=stage][value="5"]').check();submit('wizard')
    fill('roleName','Слесарь');submit('fastStart');click('reply:0')
    click('result:0:1');submit('outcomeForm')
    assert read()['jobs'][0]['applied'] and not read()['jobs'][0]['direct']
    print('OK · direct enquiry advanced to a confirmed application',flush=True)
    assert not errors, errors
    browser.close()
