"""Generuje diagramy przepływu użytkownika i nawigacji jako strony SVG (render: headless Chrome)."""
import pathlib, html

OUT = pathlib.Path(__file__).parent / 'diagrams'
OUT.mkdir(exist_ok=True)

NAVY = '#16213e'; GOLD = '#c9a24a'; INK = '#1d2433'; MUTE = '#5b6478'
STY = {
    'start':  dict(w=240, h=58, fill='#16213e', stroke='#16213e', color='#ffffff', rx=29),
    'end':    dict(w=240, h=58, fill='#16213e', stroke='#16213e', color='#ffffff', rx=29),
    'screen': dict(w=250, h=72, fill='#fff8e6', stroke=GOLD, color=INK, rx=12, sw=2.5),
    'action': dict(w=250, h=66, fill='#ffffff', stroke='#8a93a8', color=INK, rx=8),
    'error':  dict(w=250, h=66, fill='#fdeeee', stroke='#c94c4c', color='#7a1f1f', rx=8),
    'group':  dict(w=270, h=46, fill='#e9edf5', stroke='#e9edf5', color=NAVY, rx=23, bold=True),
    'shell':  dict(w=560, h=70, fill='#16213e', stroke='#16213e', color='#ffffff', rx=12),
    'note':   dict(w=330, h=150, fill='#f6f7fa', stroke='#b7bfd0', color=INK, rx=10, dash=True, align='left'),
    'decision': dict(w=230, h=120, fill='#eef4ff', stroke='#3d6fc4', color='#173a73'),
}

class D:
    def __init__(s, w, h, title):
        s.w, s.h, s.title, s.n, s.parts = w, h, title, {}, []
    def node(s, id, kind, x, y, text, **kw):
        st = dict(STY[kind]); st.update(kw); s.n[id] = dict(kind=kind, x=x, y=y, text=text, **st)
    def P(s, id, side):
        n = s.n[id]; x, y, w, h = n['x'], n['y'], n['w'], n['h']
        return {'t': (x, y - h / 2), 'b': (x, y + h / 2), 'l': (x - w / 2, y), 'r': (x + w / 2, y)}[side]
    def edge(s, pts, label=None, lp=None, dash=False, color='#4a5368'):
        pts = [s.P(*p.split('.')) if isinstance(p, str) else p for p in pts]
        d = 'M' + ' L'.join(f'{x:.0f} {y:.0f}' for x, y in pts)
        s.parts.append(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="2.2" {"stroke-dasharray=\"7 6\"" if dash else ""} marker-end="url(#ar)"/>')
        if label:
            if lp is None:
                (x1, y1), (x2, y2) = pts[0], pts[1]; lp = ((x1 + x2) / 2, (y1 + y2) / 2 - 10)
            tw = 8.2 * len(label) + 14
            s.parts.append(f'<rect x="{lp[0]-tw/2:.0f}" y="{lp[1]-13:.0f}" width="{tw:.0f}" height="24" rx="12" fill="#ffffff" stroke="#c7cddb"/>'
                           f'<text x="{lp[0]:.0f}" y="{lp[1]+4:.0f}" text-anchor="middle" font-size="14" font-weight="600" fill="#3a4357">{html.escape(label)}</text>')
    def render(s, name):
        body = []
        for id, n in s.n.items():
            x, y, w, h = n['x'], n['y'], n['w'], n['h']
            if n['kind'] == 'decision':
                body.append(f'<polygon points="{x},{y-h/2} {x+w/2},{y} {x},{y+h/2} {x-w/2},{y}" fill="{n["fill"]}" stroke="{n["stroke"]}" stroke-width="2.2"/>')
            else:
                dash = 'stroke-dasharray="6 5"' if n.get('dash') else ''
                body.append(f'<rect x="{x-w/2}" y="{y-h/2}" width="{w}" height="{h}" rx="{n["rx"]}" fill="{n["fill"]}" stroke="{n["stroke"]}" stroke-width="{n.get("sw",1.8)}" {dash}/>')
            lines = n['text'].split('\n'); lh = 19
            left = n.get('align') == 'left'
            y0 = y - (len(lines) - 1) * lh / 2 + 5
            for i, l in enumerate(lines):
                bold = n.get('bold') or (i == 0 and n['kind'] in ('screen', 'shell', 'note') and len(lines) > 1) or n['kind'] in ('start', 'end')
                tx = x - w / 2 + 16 if left else x
                body.append(f'<text x="{tx}" y="{y0+i*lh:.0f}" text-anchor="{"start" if left else "middle"}" font-size="{15 if n["kind"]!="decision" else 14.5}" font-weight="{700 if bold else 400}" fill="{n["color"]}">{html.escape(l)}</text>')
        svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{s.w}" height="{s.h}" viewBox="0 0 {s.w} {s.h}" font-family="Segoe UI, Arial, sans-serif">
<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#4a5368"/></marker></defs>
<rect width="100%" height="100%" fill="#ffffff"/>{''.join(s.parts)}{''.join(body)}</svg>'''
        (OUT / f'{name}.html').write_text(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{{margin:0;background:#fff}}</style></head><body>{svg}</body></html>', encoding='utf-8')
        return (name, s.w, s.h)

def legend(d, x, y):
    items = [('start', 'Początek / koniec'), ('screen', 'Widok aplikacji'), ('action', 'Akcja użytkownika / systemu'), ('decision', 'Decyzja'), ('error', 'Komunikat błędu')]
    for i, (k, t) in enumerate(items):
        st = STY[k]; cx = x + i * 250
        if k == 'decision':
            d.parts.append(f'<polygon points="{cx+20},{y-14} {cx+40},{y} {cx+20},{y+14} {cx},{y}" fill="{st["fill"]}" stroke="{st["stroke"]}" stroke-width="2"/>')
        else:
            d.parts.append(f'<rect x="{cx}" y="{y-12}" width="40" height="24" rx="{min(12, st["rx"])}" fill="{st["fill"]}" stroke="{st["stroke"]}" stroke-width="2"/>')
        d.parts.append(f'<text x="{cx+50}" y="{y+5}" font-size="14" fill="{MUTE}">{t}</text>')

made = []
C = [140, 430, 720, 1010, 1300, 1590]

# ---------- D1: onboarding ----------
d = D(1740, 800, 'onboarding')
d.node('st', 'start', C[0], 80, 'Pierwsze uruchomienie')
d.node('s1', 'screen', C[1], 80, 'W01 · Krok 1\nPowitanie')
d.node('d1', 'decision', C[2], 80, 'Pominąć\nkonfigurację?')
d.node('s2', 'screen', C[3], 80, 'W01 · Krok 2\nProfil gracza')
d.node('a1', 'action', C[4], 80, 'Wpisanie UID\n(walidacja na bieżąco)')
d.node('sm', 'action', C[1], 290, 'Załadowanie\ndanych przykładowych')
d.node('d2', 'decision', C[4], 290, 'UID poprawny?\n9 cyfr, start 6–9')
d.node('e1', 'error', C[5], 290, 'Podpowiedź błędu\npod polem UID')
d.node('a2', 'action', C[4], 500, '„Connect profile”\npobranie wizytówki')
d.node('s3', 'screen', C[3], 500, 'W01 · Krok 3\nUkład okna i widżety')
d.node('d3', 'decision', C[2], 500, 'Wybrany\nukład okna?')
d.node('v2', 'screen', C[1], 690, 'W02 · Dashboard\n(panel główny)')
d.node('v15', 'screen', C[2], 690, 'W15 · Mini mode\n(zawsze na wierzchu)')
d.edge(['st.r', 's1.l']); d.edge(['s1.r', 'd1.l']); d.edge(['d1.r', 's2.l'], 'Nie'); d.edge(['s2.r', 'a1.l'])
d.edge(['d1.b', (C[2], 290), 'sm.r'], 'Tak', (C[2] + 40, 230))
d.edge(['sm.l', (250, 290), (250, 690), 'v2.l'])
d.edge(['a1.b', 'd2.t']); d.edge(['d2.r', 'e1.l'], 'Nie')
d.edge(['e1.t', (C[5], 80), 'a1.r'], 'popraw', (C[5], 150))
d.edge(['d2.b', 'a2.t'], 'Tak', (C[4] + 34, 395))
d.edge(['a2.l', 's3.r']); d.edge(['s3.l', 'd3.r'])
d.edge(['d3.l', (C[1], 500), 'v2.t'], 'Pełny / Pół', (C[1] + 70, 470))
d.edge(['d3.b', 'v15.t'], 'Mini', (C[2] + 36, 600))
legend(d, 420, 760)
made.append(d.render('d1_onboarding'))

# ---------- D2: nawigacja ----------
d = D(1740, 980, 'nav')
d.node('st', 'start', 870, 50, 'Uruchomienie aplikacji')
d.node('q', 'decision', 870, 165, 'Profil\npołączony?')
d.node('w01', 'screen', 470, 165, 'W01 · Onboarding\n(3 kroki)')
d.node('sh', 'shell', 870, 310, 'Powłoka aplikacji (app shell)\nmenu boczne ≥ 720 px · dolna nawigacja < 720 px · pasek górny')
d.node('gl', 'note', 1450, 165, 'Elementy globalne (każdy widok)\n• paleta wyszukiwania – Ctrl+K lub /\n• powiadomienia – ikona dzwonka\n• skróty klawiszowe – ?\n• licznik żywicy → W02\n• ścieżka (breadcrumbs) → W02', h=170)
d.edge(['st.b', 'q.t']); d.edge(['q.l', 'w01.r'], 'Nie'); d.edge(['q.b', 'sh.t'], 'Tak', (905, 240))
d.edge(['w01.b', (470, 310), 'sh.l'])
d.edge(['gl.b', (1450, 310), 'sh.r'], dash=True)
cols = [(170, 'Ogólne', [('W02 · Dashboard', 0), ('W10 · Calendar', 0), ('W14 · Notifications', 0)]),
        (510, 'Postacie i ekwipunek', [('W03 · Characters', 0), ('W04 · Character details', 1), ('W05 · Build editor', 0), ('W06 · Artifacts', 0), ('W07 · Ascension planner', 0)]),
        (850, 'Walka', [('W11 · Team builder', 0), ('W12 · Spiral Abyss', 0)]),
        (1190, 'Eksploracja i postęp', [('W08 · Interactive map', 0), ('W09 · Wish tracker', 0), ('W13 · Achievements', 0)]),
        (1530, 'Stopka menu', [('W16 · Settings', 0), ('W15 · Mini mode (klawisz M)', 0)])]
d.parts.append(f'<path d="M870 345 L870 385 M170 385 L1530 385" stroke="#4a5368" stroke-width="2.2" fill="none"/>')
for i, (x, g, vs) in enumerate(cols):
    d.node(f'g{i}', 'group', x, 440, g)
    d.edge([(x, 385), f'g{i}.t'])
    trunk = x - 120
    last = 0
    for j, (v, ind) in enumerate(vs):
        y = 530 + j * 92; vx = x + 15 + ind * 40
        d.node(f'v{i}{j}', 'screen', vx, y, v, w=240 - ind * 20, h=62)
        if ind:
            d.edge([(x - 80, y - 61), (x - 80, y), f'v{i}{j}.l'])
        else:
            d.edge([(trunk, y), f'v{i}{j}.l']); last = y
    d.parts.append(f'<path d="M{trunk} 463 L{trunk} {last}" stroke="#4a5368" stroke-width="2.2" fill="none"/>')
d.node('tabs', 'note', 885, 800, 'Zakładki widoku W04\nOverview · Talents · Constellations\nRecommended build · Materials', w=300, h=90)
d.edge(['v11.r', (705, 622), (705, 800), 'tabs.l'], dash=True)
d.parts.append('<text x="40" y="960" font-size="14" fill="#5b6478">Linia ciągła – nawigacja hierarchiczna; linia przerywana – elementy dostępne globalnie. Skróty Alt+1…9 otwierają kolejne pozycje menu.</text>')
made.append(d.render('d2_nawigacja'))

# ---------- D3: plan rozwoju postaci ----------
d = D(1740, 700, 'plan')
d.node('st', 'start', C[0], 90, 'Cel: ulepszyć talenty\nwybranej postaci')
d.node('w02', 'screen', C[1], 90, 'W02 · Dashboard')
d.node('d1', 'decision', C[2], 90, 'Jak odnaleźć\npostać?')
d.node('pal', 'action', C[3], 90, 'Paleta Ctrl+K\nwpisanie nazwy')
d.node('w03', 'screen', C[2], 300, 'W03 · Characters\nfiltry: żywioł, broń, rzadkość')
d.node('w04', 'screen', C[4], 195, 'W04 · Character details\nzakładka Talents')
d.node('tg', 'action', C[5], 195, 'Ustawienie poziomów\ndocelowych (− / +)')
d.node('cost', 'action', C[5], 400, 'Podgląd kosztu: Mora,\nksiążki, materiały bossa')
d.node('d2', 'decision', C[4], 400, 'Koszt\nakceptowalny?')
d.node('no', 'end', C[4], 600, 'Zmiana celu\nlub rezygnacja')
d.node('add', 'action', C[3], 400, '„Add to planner”\n+ komunikat (toast)')
d.node('w07', 'screen', C[2], 500, 'W07 · Ascension planner')
d.node('chk', 'action', C[1], 500, 'Analiza braków\ni „Today’s plan”')
d.node('end', 'end', C[0], 500, 'Farmienie w grze\nwedług planu')
d.edge(['st.r', 'w02.l']); d.edge(['w02.r', 'd1.l'])
d.edge(['d1.r', 'pal.l'], 'Szukaj')
d.edge(['d1.b', 'w03.t'], 'Menu', (C[2] + 40, 200))
d.edge(['pal.r', (C[4], 90), 'w04.t'])
d.edge(['w03.r', (C[4], 300), 'w04.b'])
d.edge(['w04.r', 'tg.l']); d.edge(['tg.b', 'cost.t']); d.edge(['cost.l', 'd2.r'])
d.edge(['d2.b', 'no.t'], 'Nie', (C[4] + 30, 490))
d.edge(['d2.l', 'add.r'], 'Tak')
d.edge(['add.b', (C[3], 500), 'w07.r'])
d.edge(['w07.l', 'chk.r']); d.edge(['chk.l', 'end.r'])
legend(d, 300, 670)
made.append(d.render('d3_plan_rozwoju'))

# ---------- D4: build ----------
d = D(1740, 780, 'build')
d.node('st', 'start', C[0], 90, 'Cel: poprawić\nstatystyki postaci')
d.node('w04', 'screen', C[1], 90, 'W04 · Character details')
d.node('w05', 'screen', C[2], 90, 'W05 · Build editor\n(przycisk „Edit build”)')
d.node('d1', 'decision', C[3], 90, 'Co zmienić?')
d.node('wp', 'action', C[4], 90, 'Wybór broni\nz listy rozwijanej')
d.node('sl', 'action', C[3], 290, 'Klik slotu → okno\nz artefaktami (wg CV)')
d.node('eq', 'action', C[4], 290, '„Equip” – założenie\nartefaktu')
d.node('rc', 'action', C[5], 290, 'Przeliczenie statystyk\ni różnica vs zapis (+/−)')
d.node('d2', 'decision', C[5], 490, 'Wynik\nlepszy?')
d.node('sv', 'action', C[4], 490, '„Save build”\n+ komunikat')
d.node('end', 'end', C[3], 490, 'Build zapisany –\nbaza do porównań')
d.node('rs', 'action', C[5], 680, '„Restore saved build”\nlub „Auto-select”')
d.edge(['st.r', 'w04.l']); d.edge(['w04.r', 'w05.l']); d.edge(['w05.r', 'd1.l'])
d.edge(['d1.r', 'wp.l'], 'Broń'); d.edge(['d1.b', 'sl.t'], 'Artefakt', (C[3] + 48, 190))
d.edge(['wp.r', (C[5], 90), 'rc.t']); d.edge(['sl.r', 'eq.l']); d.edge(['eq.r', 'rc.l'])
d.edge(['rc.b', 'd2.t']); d.edge(['d2.l', 'sv.r'], 'Tak'); d.edge(['sv.l', 'end.r'])
d.edge(['d2.b', 'rs.t'], 'Nie', (C[5] + 30, 588))
d.edge(['rs.l', (C[2], 680), 'w05.b'], 'kolejna próba', (C[2] + 300, 680))
legend(d, 40, 745)
made.append(d.render('d4_build'))

# ---------- D5: drugi monitor / tryb mini ----------
d = D(1740, 660, 'mini')
d.node('st', 'start', C[0], 90, 'Gra uruchomiona\nna monitorze głównym')
d.node('w02', 'screen', C[1], 90, 'W02 · Dashboard\nna drugim monitorze')
d.node('d1', 'decision', C[2], 90, 'Wolne miejsce\nna ekranie?')
d.node('fl', 'action', C[3], 90, 'Układ pełny\nlub pół ekranu')
d.node('mn', 'screen', C[2], 300, 'W15 · Mini mode\n(klawisz M)')
d.node('rs', 'action', C[3], 300, 'Licznik żywicy\nodlicza czas na żywo')
d.node('d2', 'decision', C[4], 300, 'Żywica\n≥ próg?')
d.node('nt', 'action', C[5], 300, 'Powiadomienie +\nlicznik na dzwonku')
d.node('op', 'action', C[5], 500, 'Klik → właściwy widok\n(W02, W10, W12, W09)')
d.node('end', 'end', C[4], 500, 'Powrót do gry,\nkorekta −20 / −40')
d.edge(['st.r', 'w02.l']); d.edge(['w02.r', 'd1.l']); d.edge(['d1.r', 'fl.l'], 'Tak')
d.edge(['d1.b', 'mn.t'], 'Nie', (C[2] + 30, 200))
d.edge(['fl.b', 'rs.t']); d.edge(['mn.r', 'rs.l']); d.edge(['rs.r', 'd2.l'])
d.edge(['d2.r', 'nt.l'], 'Tak'); d.edge(['d2.b', (C[4], 430), (C[3], 430), 'rs.b'], 'Nie – czekaj', (C[3] + 145, 430))
d.edge(['nt.b', 'op.t']); d.edge(['op.l', 'end.r'])
legend(d, 40, 630)
made.append(d.render('d5_drugi_monitor'))

print('\n'.join(f'{n} {w} {h}' for n, w, h in made))
