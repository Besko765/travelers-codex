"""Plansze style guide budowane z prawdziwego CSS i ikon prototypu (render: headless Chrome)."""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / 'prototyp' / 'src'
OUT = pathlib.Path(__file__).parent / 'sg'; OUT.mkdir(exist_ok=True)
css = (SRC / 'style.css').read_text(encoding='utf-8')
icons = (SRC / 'icons.js').read_text(encoding='utf-8')

HEAD = f'''<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap">
<style>{css}
html,body{{height:auto;overflow:visible;background:#0b1020}}
.app.sg{{display:block;height:auto;overflow:visible;padding:36px 40px}}
.sgt{{font:700 13px/1 var(--ff);letter-spacing:.12em;text-transform:uppercase;color:var(--ink3);margin:0 0 14px}}
.row2{{display:flex;flex-wrap:wrap;gap:14px;align-items:center}}
.sw{{width:150px;border-radius:12px;overflow:hidden;border:1px solid var(--line)}}
.sw i{{display:block;height:70px}} .sw div{{padding:8px 10px;background:var(--surf);font-size:12px;line-height:1.45}} .sw b{{display:block;font-size:13px;color:var(--ink)}}
.sw code{{color:var(--ink3);font-size:11.5px}}
.blk{{margin-bottom:28px}}
.ig{{display:grid;grid-template-columns:repeat(10,1fr);gap:10px}}
.ig div{{display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 4px;border:1px solid var(--line);border-radius:10px;background:var(--surf);font-size:11px;color:var(--ink3)}}
.ig svg{{width:26px;height:26px;color:var(--ink)}}
.eg svg{{width:34px;height:34px}}
.ty{{display:grid;grid-template-columns:220px 1fr;gap:10px 24px;align-items:baseline}}
.ty .l{{font-size:12.5px;color:var(--ink3)}}
</style></head><body><div class="app sg" data-theme="dark" id="a"></div>
<script>{icons}
const A=document.getElementById('a');
'''

def page(name, js):
    (OUT / f'{name}.html').write_text(HEAD + js + '\n</script></body></html>', encoding='utf-8')

page('sg_kolory', r'''
const G=[['Tła i powierzchnie (motyw ciemny)',[['Tło aplikacji','#0b1020','--bg'],['Tło menu','#0e1528','--bg2'],['Powierzchnia karty','#131b31','--surf'],['Powierzchnia 2','#19233f','--surf2'],['Powierzchnia 3','#22304f','--surf3'],['Linia','#243050','--line']]],
['Tekst i akcent',[['Tekst główny','#e9edf7','--ink'],['Tekst drugorzędny','#aab4cd','--ink2'],['Tekst pomocniczy','#7f8aa8','--ink3'],['Złoto – akcent','#d9b35f','--gold'],['Złoto jasne','#f2d48e','--gold2'],['Tekst na złocie','#1a1405','--on-gold']]],
['Statusy',[['Sukces','#5cc98b','--ok'],['Ostrzeżenie','#f0b44c','--warn'],['Błąd','#f2696b','--bad'],['Informacja','#6aa8ff','--info']]],
['Żywioły i rzadkość',[['Pyro','#ef7a35','--pyro'],['Hydro','#4cc2f1','--hydro'],['Anemo','#74d4b4','--anemo'],['Electro','#b98cf0','--electro'],['Dendro','#a5c83b','--dendro'],['Cryo','#9fd6e3','--cryo'],['Geo','#f0b232','--geo'],['Rzadkość 5★','#e3aa4c','--r5'],['Rzadkość 4★','#a383e6','--r4']]]];
A.innerHTML=G.map(([t,l])=>`<div class="blk"><p class="sgt">${t}</p><div class="row2">${l.map(([n,h,v])=>`<div class="sw"><i style="background:${h}"></i><div><b>${n}</b>${h.toUpperCase()}<br><code>${v}</code></div></div>`).join('')}</div></div>`).join('');
''')

page('sg_typografia', r'''
A.innerHTML=`<div class="ty">
<span class="l">Cinzel 600 · 30 px<br>nagłówek widoku (.h1)</span><span class="h1">Ascension planner</span>
<span class="l">Cinzel 600 · 26 px<br>duże liczby (.big)</span><span class="big">132 / 200 · 9:01:52</span>
<span class="l">Cinzel 600 · 19 px<br>nagłówek sekcji (.h2)</span><span class="h2">Wish history</span>
<span class="l">Inter 600 · 15 px<br>tytuł karty (.h3)</span><span class="h3">Original Resin</span>
<span class="l">Inter 400 · 15 px / 1,5<br>tekst podstawowy</span><span>Keep the app on a second monitor and have everything at hand without leaving the game.</span>
<span class="l">Inter 600 · 14 px<br>przyciski, etykiety</span><span style="font-weight:600;font-size:14px">Save build · Add goal · Mark all as read</span>
<span class="l">Inter 400 · 13 px<br>tekst pomocniczy (.faint)</span><span class="faint">Sample data – fictional player account, interactive prototype.</span>
<span class="l">Inter 600 · 12 px<br>znaczniki (.tag)</span><span class="row2"><span class="tag ok">Ready</span><span class="tag warn">50/50</span><span class="tag gold">4-piece</span><span class="tag bad">lost 50/50</span></span>
<span class="l">Rozmiar „Large” (17 px)<br>ustawienie dostępności</span><span style="font-size:17px">Larger text is easier to read from a distance.</span>
</div>`;
''')

page('sg_ikony', r'''
const names=Object.keys(P);
A.innerHTML=`<p class="sgt">Ikony interfejsu – obrys 2 px, siatka 24 × 24 (${names.length} szt.)</p><div class="ig">${names.map(n=>`<div>${ic(n)}<span>${n}</span></div>`).join('')}</div>
<p class="sgt" style="margin-top:26px">Glify żywiołów (wypełnione, w kolorze żywiołu) i znak aplikacji</p>
<div class="ig eg">${Object.keys(EP).map(e=>`<div>${elIco(e)}<span>${e}</span></div>`).join('')}<div>${LOGO.replace('class="logo"','style="width:40px;height:40px"')}<span>logo</span></div></div>`;
''')

page('sg_komponenty', r'''
const ring=`<div class="ring" style="--c:var(--hydro)"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" fill="none" stroke="var(--surf3)" stroke-width="10"/><circle cx="60" cy="60" r="54" fill="none" stroke="var(--c)" stroke-width="10" stroke-linecap="round" stroke-dasharray="339.3" stroke-dashoffset="115"/></svg><div class="v"><b>132</b><small>of 200</small></div></div>`;
A.innerHTML=`
<div class="blk"><p class="sgt">Przyciski</p><div class="row2"><button class="btn pri">${ic('save')}Save build</button><button class="btn">${ic('refresh')}Sync</button><button class="btn ghost">Cancel</button><button class="btn danger">${ic('trash')}Clear data</button><button class="btn" disabled>Disabled</button><button class="btn sm">Small</button><button class="btn pri lg">Get started ${ic('chev')}</button><button class="ibtn" aria-label="x">${ic('bell')}</button></div></div>
<div class="blk"><p class="sgt">Filtry (chips) i znaczniki (tags)</p><div class="row2"><button class="chip" aria-pressed="true">${ic('check')}Owned only</button><button class="chip">Locked only</button><button class="chip el" style="--c:var(--pyro)" aria-pressed="true">${elIco('pyro')}Pyro</button><button class="chip el" style="--c:var(--hydro)">${elIco('hydro')}Hydro</button>
<span class="tag ok">${ic('check')}Ready</span><span class="tag warn">50/50</span><span class="tag bad">lost 50/50</span><span class="tag gold">Fate Points 1/1</span><span class="tag el" style="--c:var(--electro)">${elIco('electro')}Electro</span></div></div>
<div class="blk"><p class="sgt">Formularze i przełączniki</p><div class="row2" style="align-items:flex-start;gap:22px">
<div class="field" style="width:260px"><label>Player UID</label><input class="inp" value="712345678"><span class="hint ok">Server: Europe</span></div>
<div class="field" style="width:260px"><label>Player UID</label><input class="inp err" value="51234"><span class="hint err">UID should start with 6, 7, 8 or 9.</span></div>
<div class="field" style="width:220px"><label>Sort</label><select class="sel"><option>Sort: CV score</option></select></div>
<div class="col" style="gap:12px;padding-top:26px"><div class="row2"><button class="switch" role="switch" aria-checked="true"></button><span>On</span><button class="switch" role="switch" aria-checked="false"></button><span>Off</span></div>
<div class="row2"><button class="check" role="checkbox" aria-checked="true">${ic('check')}</button><span>Done</span><button class="check" role="checkbox" aria-checked="false">${ic('check')}</button><span>To do</span></div></div></div></div>
<div class="blk"><p class="sgt">Zakładki, postęp, awatary</p><div class="row2" style="gap:30px;align-items:center">
<div class="tabs" role="tablist" style="margin:0"><button role="tab" aria-selected="true">Overview</button><button role="tab">Talents</button><button role="tab">Materials</button></div>
<div style="width:220px"><div class="faint">Progress bar</div><div class="bar" style="margin-top:8px"><i style="width:64%"></i></div></div>
<div style="width:120px">${ring}</div>
<span class="ava r5" style="--c:var(--hydro);--s:56px"><span>F</span><i class="badge">${elIco('hydro')}</i></span>
<span class="ava r4" style="--c:var(--pyro);--s:56px"><span>B</span><i class="badge">${elIco('pyro')}</i></span>
<span class="stars">★★★★★</span><span class="stars r4">★★★★</span></div></div>
<div class="blk" style="margin:0"><p class="sgt">Karta i komunikat (toast)</p><div class="row2" style="align-items:flex-start;gap:22px">
<section class="card" style="width:340px"><div class="chead"><h2 class="h3">${ic('moon')}Original Resin</h2><span class="r tag ok">3 ready</span></div><p class="muted" style="margin:0">Card – base container of every widget: 14 px radius, 18 px padding, 1 px border.</p></section>
<div class="toast" style="position:static;animation:none">${ic('check')}<span>Build saved – later changes will be compared with it</span></div></div></div>`;
''')
print('ok')
