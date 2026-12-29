import os,json,datetime,pathlib,urllib.request,urllib.parse
P=pathlib.Path('site/vacancies.json')
def now(): return datetime.datetime.now(datetime.timezone.utc).isoformat()
def get(url,headers):
    with urllib.request.urlopen(urllib.request.Request(url,headers=headers),timeout=15) as r: return json.load(r)
def hh(token):
    headers={'Authorization':'Bearer '+token,'HH-User-Agent':'CareerRouteDemo/1.6','User-Agent':'CareerRouteDemo/1.6'}
    # Resolve Norilsk by name, not a guessed area identifier.
    areas=get('https://api.hh.ru/areas',headers)
    def walk(xs):
        for x in xs:
            if x['name']=='Норильск': yield x['id']
            yield from walk(x.get('areas',[]))
    area=next(walk(areas)); out=[]
    for page in range(20):
        d=get('https://api.hh.ru/vacancies?'+urllib.parse.urlencode(dict(area=area,per_page=100,page=page)),headers)
        for x in d['items']:
            sal=x.get('salary') or {}; lo=sal.get('from'); hi=sal.get('to'); cur=sal.get('currency',''); link=x.get('alternate_url','')
            if not link.startswith('https://hh.ru/') and not link.startswith('https://norilsk.hh.ru/'): continue
            out.append(dict(id='hh:'+str(x['id']),source='HeadHunter',name=x['name'],company=(x.get('employer') or {}).get('name',''),address='Норильск',salary=' '.join(str(v) for v in [lo,'–' if lo and hi else '',hi,cur] if v),min=lo or 0 if cur=='RUR' else 0,url=link,date=x.get('published_at','')))
        if page+1>=d['pages']: return out
    raise RuntimeError('Pagination limit')
def main():
    try: old=json.loads(P.read_text())
    except Exception: old={}
    items=[x for x in old.get('items',[]) if x.get('source')=='HeadHunter']; updated=old.get('updated_at') if items else None
    token=os.getenv('HH_TOKEN',''); status='Не подключён: требуется разрешённый токен API'
    if token:
        try: items=list({x['id']:x for x in hh(token)}.values()); updated=now(); status='Данные получены'
        except Exception as e: status='Ошибка источника: '+type(e).__name__; print(status)
    data=dict(updated_at=updated,checked_at=now(),items=items,sources={'HeadHunter':status,'SuperJob':'Ссылка на поиск; API не подключён'})
    tmp=P.with_suffix('.tmp'); tmp.write_text(json.dumps(data,ensure_ascii=False),encoding='utf-8'); tmp.replace(P); print('Items:',len(items),status)
if __name__=='__main__': main()
