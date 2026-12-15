import pathlib
s=pathlib.Path(__file__).parent/'src'
h=(s/'index.html').read_text(encoding='utf-8')
js='\n'.join((s/f).read_text(encoding='utf-8') for f in ['data.js','icons.js','views.js','core.js'])
h=h.replace('/*CSS*/',(s/'style.css').read_text(encoding='utf-8')).replace('/*JS*/',js)
(s.parent/'traveler-codex.html').write_text(h,encoding='utf-8')
print(len(h))
