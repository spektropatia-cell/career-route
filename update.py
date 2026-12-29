import json, time, urllib.request, urllib.parse, datetime, pathlib
BASE='https://opendata.trudvsem.ru/api/v1/vacancies/region/24'
def collect():
    out={}; seen=set()
    for page in range(100):
        url=BASE+'?'+urllib.parse.urlencode({'limit':100,'offset':page})
        with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'CareerRouteDemo/1.5'}),timeout=45) as r: d=json.load(r)
        if str(d.get('status'))!='200': raise RuntimeError('API status '+str(d.get('status')))
        rows=d['results']['vacancies']; ids=tuple(str(v['vacancy'].get('id')) for v in rows)
        if rows and ids in seen: raise RuntimeError('Repeated page')
        seen.add(ids)
        for v in rows:
            x=v['vacancy']; addr='; '.join(str(a.get('location','')) for a in (x.get('addresses') or {}).get('address',[])); link=x.get('vacancy-url',''); i=str(x.get('id') or '')
            if not i or not x.get('job-name') or 'норильск' not in addr.lower() or urllib.parse.urlparse(link).scheme not in ('http','https'): continue
            out[i]=dict(id=i,name=x['job-name'],company=(x.get('company') or {}).get('name',''),address=addr,salary=x.get('salary',''),min=float(x.get('salary_min') or 0),url=link,date=x.get('creation-date',''))
        if len(rows)<100: break
        time.sleep(0.5)
    else: raise RuntimeError('Page limit reached; refusing partial update')
    if not out: raise RuntimeError('No matching vacancies; keeping previous catalog')
    return {'updated_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'items':list(out.values())}
if __name__=='__main__':
    data=collect(); path=pathlib.Path('site/vacancies.json'); tmp=path.with_suffix('.tmp'); tmp.write_text(json.dumps(data,ensure_ascii=False),encoding='utf-8'); tmp.replace(path); print('Vacancies:',len(data['items']))
