"""Produce a local preview using a dated copy of the public, anonymous catalogue."""
import base64, json, pathlib
root = pathlib.Path(__file__).parent
site = root / 'site'
def data(path, mime):
    return 'data:'+mime+';base64,'+base64.b64encode((site/path).read_bytes()).decode()
css=(site/'style.css').read_text(encoding="utf-8")
for f in (site/'fonts').glob('*.woff'):
    css=css.replace('fonts/'+f.name,data('fonts/'+f.name,'font/woff'))
js=(site/'app.js').read_text(encoding="utf-8").replace('north.svg',data('north.svg','image/svg+xml'))
js=js.replace('Пилотная версия 2.3.1 · Независимый проект','Локальная копия 2.3.1 · Без автообновления')
js=js.replace('Автоматическая проверка запланирована четыре раза в сутки.', 'Открыта локальная копия. Обновления доступны на сайте.')
js=js.replace('Проверить список','Перечитать копию')
license_text=(site/'fonts/OFL.txt').read_text(encoding="utf-8")
logic=(site/'logic.js').read_text(encoding="utf-8")
catalog=json.dumps(json.loads((site/'vacancies.json').read_text(encoding="utf-8")), ensure_ascii=False).replace('<',r'\u003c')
index=(site/'index.html').read_text(encoding="utf-8").replace('?v=231"', '"')
index=index.replace('<link rel="stylesheet" href="style.css">','<style>/* '+license_text+' */\n'+css+'</style>')
index=index.replace('<script src="logic.js"></script>', '<script>'+logic+'\nwindow.localCatalog='+catalog+';</script>')
index=index.replace('<script src="flow.js"></script>', '<script>'+(site/'flow.js').read_text(encoding="utf-8")+'</script>')
index=index.replace('<script src="personal.js"></script>', '<script>'+(site/'personal.js').read_text(encoding="utf-8").replace('north.svg',data('north.svg','image/svg+xml'))+'</script>')
index=index.replace('<script src="app.js"></script>', '<script>'+js+'</script>')
(root/'Career_Route_2.3.1.html').write_text(index,encoding='utf-8')
