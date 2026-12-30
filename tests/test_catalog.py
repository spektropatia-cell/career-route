import datetime as dt
import unittest
from unittest.mock import patch
import update as u

now = dt.datetime(2026,12,29,tzinfo=u.UTC)
item = dict(id='test-1', name='Инженер', url='https://example.org/a')
example = [dict(A='Вакансии, Норильск на ноябрь 2026 года'),
           dict(E='Наименование профессии',Q='Расположение'), {},
           dict(A='1',C='Отдел',E='Слесарь',Q='г. Норильск, п. Валек'),
           dict(A='2',C='Отдел',E='Водитель',Q='г. Дудинка, аэропорт Норильск')]


class Catalog(unittest.TestCase):
    def test_city_and_anchor(self):
        html='<a href="#x">job</a><a name="x"></a><h2>Токарь (Норильск)</h2><h2>Швея (Москва)</h2>'
        jobs=u.srs_from_page(html.encode())
        self.assertEqual(len(jobs),1)
        self.assertEqual(jobs[0]['url'],u.SRS+'#x')

    def test_changed_layout(self):
        with self.assertRaises(ValueError):
            u.srs_from_page('<h2>Врач (Норильск)</h2>'.encode())
        self.assertRaises(ValueError,u.workbook_link,b'<a href="https://example.org/a.xlsx">x</a>')

    def test_airport(self):
        air=u.airport_rows(example,'https://example.org/file')
        self.assertEqual([(x['row'],x['period']) for x in air],[('1','2026-11')])
        self.assertEqual(u.collect({},dict(a=lambda:air),now)['sources']['a']['state'],'previous_month')
        self.assertEqual(u.collect({},dict(a=lambda:air),now+dt.timedelta(days=4))['items'],[])

    def test_cache(self):
        ok=u.collect({},dict(a=lambda:[item,item]),now)
        self.assertEqual(len(ok['items']),1)
        old=u.collect(ok,dict(a=lambda:[]),now+dt.timedelta(days=2))
        self.assertEqual(old['updated_at'],ok['updated_at'])
        self.assertTrue(old['items'][0]['cached'])
        self.assertEqual(u.collect(old,dict(a=lambda:[]),now+dt.timedelta(days=4))['items'],[])

    def test_independent(self):
        def error():raise TimeoutError()
        new=u.collect({},dict(a=error,b=lambda:[item],c=None),now)
        self.assertEqual(new['sources']['a']['state'],'unavailable')
        self.assertEqual(new['sources']['c']['state'],'external')
        self.assertEqual(new['items'][0]['name'],'Инженер')

    def test_hh(self):
        data={'pages':1,'items':[{'area':{'id':246},'id':12,'name':'Врач','salary':{'currency':'RUR','from':100000}},
                                 {'area':{'id':1},'id':13,'name':'Врач'}]}
        with patch.dict(u.os.environ,HH_TOKEN='test'),patch.object(u,'read',return_value=u.json.dumps(data)):
            jobs=u.hh()
            self.assertEqual(len(jobs),1)
            self.assertEqual(jobs[0]['min'],100000)


if __name__=='__main__':unittest.main()
