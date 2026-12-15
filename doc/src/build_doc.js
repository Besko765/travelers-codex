/* Generator specyfikacji „Traveler's Codex” (docx). Uruchomienie: node build_doc.js <ścieżka wyjściowa> */
const fs = require('fs'), path = require('path');
const NM = process.env.DOCX_MODULES;
const D = require(NM ? path.join(NM, 'docx') : 'docx');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, ImageRun, Table, TableRow, TableCell, WidthType,
  BorderStyle, ShadingType, TableOfContents, SequentialIdentifier, Footer, PageNumber, LevelFormat, VerticalAlign } = D;

const IMG = path.join(__dirname, 'docimg');
const META = JSON.parse(fs.readFileSync(path.join(IMG, 'meta.json'), 'utf8'));
const FONT = 'Times New Roman', TW = 9070;   // szerokość tekstu A4 przy marginesach 2,5 cm (DXA)

/* ---------- kontrast WCAG ---------- */
const lum = h => { const c = [0, 2, 4].map(i => parseInt(h.slice(1 + i, 3 + i), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2] };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return ((x + .05) / (y + .05)).toFixed(1).replace('.', ',') + ' : 1' };

/* ---------- numeracja rysunków i tabel (dwa przebiegi) ---------- */
let FIG = {}, TAB = {}, fN = 0, tN = 0;
const R = k => 'rys. ' + (FIG[k] || '?');
const T = k => 'tab. ' + (TAB[k] || '?');

/* ---------- tekst z prostym formatowaniem **pogrubienie** i *kursywa* ---------- */
function runs(text, base = {}) {
  return String(text).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).filter(Boolean).map(s =>
    s.startsWith('**') ? new TextRun({ ...base, text: s.slice(2, -2), bold: true }) :
    s.startsWith('*') ? new TextRun({ ...base, text: s.slice(1, -1), italics: true }) : new TextRun({ ...base, text: s }));
}
const P = (t, o = {}) => new Paragraph({ children: runs(t), alignment: AlignmentType.JUSTIFIED, indent: { firstLine: 567 }, spacing: { line: 360, after: 120 }, ...o });
const PN = (t, o = {}) => P(t, { indent: { firstLine: 0 }, ...o });
const B = (t, lvl = 0) => new Paragraph({ children: runs(t), numbering: { reference: 'bul', level: lvl }, alignment: AlignmentType.JUSTIFIED, spacing: { line: 360, after: 60 } });
const NUM = (t, ref) => new Paragraph({ children: runs(t), numbering: { reference: ref, level: 0 }, alignment: AlignmentType.JUSTIFIED, spacing: { line: 360, after: 60 } });
const H1 = (t, brk = false) => new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: brk, spacing: brk ? undefined : { before: 480, after: 300 }, children: [new TextRun(t)] });
const H2 = t => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const H3 = t => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(t)] });

/* ---------- rysunki ---------- */
function img(key, w) {
  const mk = META[key] ? key : Object.keys(META).find(k => k.startsWith(key + "_")); if (!mk) throw new Error("brak obrazu " + key);
  const [f, iw, ih] = META[mk];
  return new ImageRun({ type: f.endsWith('.png') ? 'png' : 'jpg', data: fs.readFileSync(path.join(IMG, f)), transformation: { width: w, height: Math.round(w * ih / iw) }, altText: { title: key, description: key, name: key } });
}
function caption(keys, text) {
  fN++; keys.forEach(k => FIG[k] = FIG[k] || fN);
  return [new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 60, after: 0, line: 276 },
      children: [new TextRun({ text: 'Rys. ', bold: true, size: 22 }), new SequentialIdentifier('Rys'), new TextRun({ text: '. ', bold: true, size: 22 }), ...runs(text, { size: 22 })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240, line: 276 }, children: [new TextRun({ text: 'Źródło: opracowanie własne.', italics: true, size: 20 })] })];
}
function fig(key, text, w = 600) {
  return [new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 60, line: 240 }, children: [img(key, w)] }), ...caption([key], text)];
}
const NOB = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
function figRow(keys, text, w) {
  const cw = Math.floor(TW / keys.length);
  const t = new Table({ width: { size: cw * keys.length, type: WidthType.DXA }, columnWidths: keys.map(() => cw), alignment: AlignmentType.CENTER,
    borders: { top: NOB, bottom: NOB, left: NOB, right: NOB, insideHorizontal: NOB, insideVertical: NOB },
    rows: [new TableRow({ cantSplit: true, children: keys.map(k => new TableCell({ width: { size: cw, type: WidthType.DXA }, borders: { top: NOB, bottom: NOB, left: NOB, right: NOB },
      children: [new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { line: 240 }, children: [img(k, w)] })] })) })] });
  return [t, ...caption(keys, text)];
}

/* ---------- tabele ---------- */
const cellP = (t, o = {}) => new Paragraph({ keepNext: !!o.keep, spacing: { line: 252, before: 0, after: 0 }, alignment: o.align || AlignmentType.LEFT, children: runs(t, { size: 21, bold: o.bold }) });
function tbl(key, title, head, rows, widths, opt = {}) {
  tN++; TAB[key] = tN;
  const sum = widths.reduce((a, b) => a + b, 0), ws = widths.map(w => Math.round(w * TW / sum)); ws[ws.length - 1] += TW - ws.reduce((a, b) => a + b, 0);
  const bd = { style: BorderStyle.SINGLE, size: 4, color: '8C93A3' };
  const mk = (cells, hdr, last) => new TableRow({ tableHeader: hdr, cantSplit: true, children: cells.map((c, i) => {
    const o = typeof c === 'object' && c !== null ? c : { t: c };
    return new TableCell({ width: { size: ws[i], type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, margins: { top: 50, bottom: 50, left: 90, right: 90 },
      borders: { top: bd, bottom: bd, left: bd, right: bd },
      shading: hdr ? { fill: '1E2A4A', type: ShadingType.CLEAR, color: 'auto' } : o.fill ? { fill: o.fill, type: ShadingType.CLEAR, color: 'auto' } : undefined,
      children: String(o.t).split('\n').map(l => hdr ? new Paragraph({ keepNext: true, spacing: { line: 252 }, children: [new TextRun({ text: l, bold: true, size: 21, color: 'FFFFFF' })] }) : cellP(l, { ...o, keep: last })) }) }) });
  return [new Paragraph({ keepNext: true, spacing: { before: 180, after: 80, line: 276 }, children: [new TextRun({ text: 'Tabela ', bold: true, size: 22 }), new SequentialIdentifier('Tabela'), new TextRun({ text: '. ', bold: true, size: 22 }), ...runs(title, { size: 22 })] }),
    new Table({ width: { size: TW, type: WidthType.DXA }, columnWidths: ws, rows: [mk(head, true), ...rows.map((r, i) => mk(r, false, i === rows.length - 1))] }),
    new Paragraph({ spacing: { before: 40, after: 220, line: 276 }, children: [new TextRun({ text: 'Źródło: opracowanie własne.', italics: true, size: 20 })] })];
}

/* =========================================================== TREŚĆ =========================================================== */
function content() {
  fN = 0; tN = 0;
  const c = [];
  const add = (...x) => x.flat().forEach(e => c.push(e));

  /* ---------- 1. WSTĘP ---------- */
  add(H1('1. Wstęp', true));
  add(H2('1.1. Temat i cel projektu'));
  add(P('Przedmiotem dokumentu jest specyfikacja i projekt graficzny aplikacji **Traveler’s Codex**. Jest to nieoficjalna aplikacja towarzysząca (ang. *companion app*) dla graczy gry Genshin Impact, przeznaczona do używania **na drugim monitorze, obok uruchomionej gry**. Aplikacja zbiera w jednym miejscu informacje, których gracz szuka zwykle w arkuszach i na stronach internetowych: stan żywicy (Original Resin) i resetów, plan rozwoju postaci, ocenę artefaktów, licznik „pity” na banerach i kalendarz wydarzeń.'));
  add(P(`Częścią projektu jest **interaktywny prototyp** (plik *traveler-codex.html*) z 16 widokami (W01–W16). Prototyp pozwala przechodzić między widokami, korzystać z formularzy, filtrów, okien dialogowych i wyszukiwarki oraz przełączać symulowaną rozdzielczość ekranu. Wszystkie ilustracje widoków w dokumencie są zrzutami z tego prototypu.`));
  add(P('Interfejs aplikacji jest w języku angielskim, ponieważ w tym języku społeczność graczy posługuje się nazwami postaci i mechanik. Dokumentacja jest po polsku, a nazwy elementów interfejsu podano w oryginale, w cudzysłowie (np. „Save build”).'));
  add(H2('1.2. Zastrzeżenia'));
  add(P('Projekt ma charakter edukacyjny i fanowski. Nie jest powiązany z firmą HoYoverse i nie wykorzystuje oficjalnych grafik ani logotypów gry. Awatary postaci zastąpiono inicjałami na tle w kolorze żywiołu, a mapę – schematycznymi kształtami regionów. Dane konta widoczne w prototypie są fikcyjne.'));

  /* ---------- 2. OPIS ---------- */
  add(H1('2. Opis aplikacji'));
  add(H2('2.1. Koncepcja i użytkownicy'));
  add(P('Grupę docelową stanowią aktywni gracze Genshin Impact grający na komputerze PC, którzy mają drugi monitor lub laptop obok stanowiska. Aplikacja ma im pozwolić sprawdzić potrzebne informacje bez minimalizowania gry. Z tego wynikają główne decyzje projektowe: ciemny motyw, który nie oślepia obok gry; duże, czytelne liczniki; trzy układy okna (pełny ekran, pół ekranu i kompaktowy **tryb mini**); skróty klawiszowe i szybkie wyszukiwanie. Dane gracza są importowane z publicznego profilu na podstawie numeru UID – aplikacja nigdy nie prosi o hasło.'));
  add(H2('2.2. Funkcje aplikacji'));
  add(P(`Funkcje pogrupowano w cztery obszary, odpowiadające grupom menu nawigacyjnego (${T('funkcje')}).`));
  add(tbl('funkcje', 'Funkcje aplikacji', ['Obszar', 'Funkcja', 'Widok'], [
    ['Ogólne', 'Panel z widżetami: żywica, zadania dzienne, ekspedycje, materiały dnia, banery, wydarzenia, pity', 'W02'],
    ['Ogólne', 'Kalendarz banerów, wydarzeń i resetów z przypomnieniami; centrum powiadomień', 'W10, W14'],
    ['Postacie i ekwipunek', 'Lista postaci z filtrami; karta postaci z zakładkami i kalkulatorem talentów', 'W03, W04'],
    ['Postacie i ekwipunek', 'Kreator buildu z przeliczaniem statystyk; menedżer artefaktów z oceną CV', 'W05, W06'],
    ['Postacie i ekwipunek', 'Planer ascensji: suma brakujących materiałów i plan na dziś', 'W07'],
    ['Walka', 'Kreator drużyny z analizą synergii; planowanie Spiral Abyss', 'W11, W12'],
    ['Eksploracja i postęp', 'Mapa z odhaczaniem obiektów; licznik pity i historia życzeń; osiągnięcia', 'W08, W09, W13'],
    ['Aplikacja', 'Onboarding, tryb mini, ustawienia wyglądu, okna i danych', 'W01, W15, W16']], [24, 62, 14]));
  add(P('Wymagania niefunkcjonalne:'));
  add(B('przełączenie widoku bez przeładowania strony (aplikacja jednostronicowa), reakcja interfejsu poniżej 100 ms,'),
    B('kontrast tekstu podstawowego co najmniej 4,5 : 1 (WCAG 2.1 AA) oraz pełna obsługa klawiaturą,'),
    B('dane i ustawienia przechowywane lokalnie i zachowywane między uruchomieniami, z możliwością eksportu i usunięcia,'),
    B('poprawne działanie w aktualnych wersjach przeglądarek Chrome, Edge, Firefox i Safari.'));

  /* ---------- 3. PLATFORMA ---------- */
  add(H1('3. Platforma, urządzenia i rozdzielczości'));
  add(P('Aplikacja jest **aplikacją internetową typu PWA** – działa w przeglądarce lub po zainstalowaniu jako osobne okno w systemach Windows i macOS. Głównym urządzeniem jest drugi monitor komputera PC; telefon jest urządzeniem uzupełniającym (' + T('urz') + ').'));
  add(tbl('urz', 'Urządzenia docelowe', ['Urządzenie', 'Rozdzielczość', 'Układ aplikacji'], [
    ['Drugi monitor PC (główne zastosowanie)', '1920 × 1080, 2560 × 1440', 'Pełny – menu boczne, 3 kolumny widżetów'],
    ['Okno na połowie ekranu', '960 × 1080', 'Menu zwinięte do ikon, 2 kolumny'],
    ['Laptop', '1366 × 768 – 1920 × 1080', 'Pełny lub pół ekranu'],
    ['Małe okno nad grą (tryb mini)', '360 × 640', 'Tylko liczniki, dolna nawigacja'],
    ['Smartfon (uzupełniająco)', '360–430 px szerokości', 'Dolna nawigacja, 1 kolumna']], [36, 26, 38]));
  add(P(`Układ zależy od **szerokości okna aplikacji**, a nie całego ekranu, ponieważ użytkownik drugiego monitora często zmienia rozmiar okna. Zastosowano cztery progi (${T('bp')}).`));
  add(tbl('bp', 'Progi układu interfejsu', ['Szerokość okna', 'Nawigacja', 'Układ treści'], [
    ['≥ 1500 px', 'Menu boczne z etykietami', '3 kolumny widżetów, panel boczny obok treści'],
    ['1280–1499 px', 'Menu boczne z etykietami', '2 kolumny widżetów'],
    ['720–1279 px', 'Menu zwinięte do ikon', '2 kolumny; panel boczny przechodzi pod treść'],
    ['< 720 px', 'Dolny pasek nawigacji + „More”', '1 kolumna; elementy dotykowe min. 44 px']], [20, 35, 45]));
  add(PN('**Minimalna rozdzielczość:** 1280 × 720 px dla pełnego układu z menu bocznym oraz 360 × 640 px dla trybu mini i telefonu. Wszystkie progi można sprawdzić w prototypie przełącznikiem rozdzielczości na pasku demonstracyjnym („Full 1920”, „Half 960”, „Mini 360”, „Phone 390”).'));
  add(figRow(['s19', 's20', 's17'], 'Panel główny na połowie ekranu (z lewej), na telefonie (w środku) i tryb mini (z prawej)', 190));

  /* ---------- 4. NAWIGACJA ---------- */
  add(H1('4. Architektura informacji i nawigacja'));
  add(H2('4.1. Lista widoków'));
  add(tbl('widoki', 'Widoki aplikacji', ['ID', 'Widok (nazwa w UI)', 'Przeznaczenie'], [
    ['W01', 'Onboarding', 'Powitanie, połączenie profilu UID, wybór układu okna'],
    ['W02', 'Dashboard', 'Panel główny z licznikami i informacjami dnia'],
    ['W03', 'Characters', 'Lista postaci z filtrami i sortowaniem'],
    ['W04', 'Character details', 'Karta postaci: statystyki, talenty, build, materiały'],
    ['W05', 'Build editor', 'Dobór broni i artefaktów, porównanie statystyk'],
    ['W06', 'Artifacts', 'Ocena i porządkowanie artefaktów'],
    ['W07', 'Ascension planner', 'Cele rozwoju i brakujące materiały'],
    ['W08', 'Interactive map', 'Postęp eksploracji, odhaczanie obiektów'],
    ['W09', 'Wish tracker', 'Licznik pity, kalkulator i historia losowań'],
    ['W10', 'Calendar', 'Oś czasu banerów, wydarzeń i resetów'],
    ['W11', 'Team builder', 'Skład drużyny i analiza synergii'],
    ['W12', 'Spiral Abyss', 'Drużyny na komnaty, zdobyte gwiazdki'],
    ['W13', 'Achievements', 'Kategorie i odhaczanie osiągnięć'],
    ['W14', 'Notifications', 'Lista powiadomień i ich ustawienia'],
    ['W15', 'Mini mode', 'Kompaktowe okno z licznikami nad grą'],
    ['W16', 'Settings', 'Konto, wygląd, okno, skróty, dane']], [9, 27, 64]));
  add(H2('4.2. Diagram nawigacji'));
  add(P(`Po uruchomieniu aplikacja sprawdza, czy profil jest połączony; jeśli nie, wyświetla onboarding (W01). Pozostałe widoki znajdują się w tzw. powłoce aplikacji – menu nawigacyjnym i górnym pasku. Menu podzielono na cztery grupy tematyczne i stopkę (${R('d2_nawigacja')}). Jedynym widokiem drugiego poziomu jest karta postaci (W04).`));
  add(fig('d2_nawigacja', 'Diagram nawigacji aplikacji'));
  add(P('Oprócz menu użytkownik może korzystać z następujących elementów:'));
  add(B('**dolny pasek nawigacji** na wąskich ekranach (< 720 px) z przyciskiem „More” otwierającym listę wszystkich widoków,'),
    B('**ścieżka nawigacyjna** (breadcrumbs) w górnym pasku, np. Dashboard › Characters › Furina,'),
    B('**paleta wyszukiwania** (Ctrl+K) – szybkie przejście do widoku, postaci lub akcji,'),
    B('**skróty klawiszowe**: Alt+1…9 – pozycje menu, M – tryb mini, T – motyw, ? – lista skrótów, Esc – zamknięcie okna,'),
    B('**odnośniki kontekstowe**, np. z karty postaci do kreatora buildu, planera i kreatora drużyny.'));

  /* ---------- 5. PRZEPŁYWY ---------- */
  add(H1('5. Diagramy przepływu użytkownika'));
  add(P('Diagramy opisują cztery najważniejsze scenariusze. Oznaczenia: owal – początek lub koniec, żółty prostokąt – widok aplikacji, biały prostokąt – akcja użytkownika lub systemu, romb – decyzja, czerwony prostokąt – komunikat błędu.'));
  add(P(`**Pierwsze uruchomienie** (${R('d1_onboarding')}). Pole UID jest sprawdzane podczas wpisywania, a przycisk „Connect profile” pozostaje nieaktywny, dopóki numer nie jest poprawny. Konfigurację można pominąć i korzystać z danych przykładowych.`));
  add(fig('d1_onboarding', 'Przepływ – pierwsze uruchomienie aplikacji'));
  add(P(`**Planowanie rozwoju postaci** (${R('d3_plan_rozwoju')}). Użytkownik znajduje postać przez wyszukiwarkę lub listę, ustawia docelowe poziomy talentów i dodaje cel do planera, który sumuje potrzebne materiały.`));
  add(fig('d3_plan_rozwoju', 'Przepływ – planowanie rozwoju postaci'));
  add(P(`**Optymalizacja buildu** (${R('d4_build')}). Każda zmiana broni lub artefaktu od razu przelicza statystyki i pokazuje różnicę względem zapisu; gorszy wynik można cofnąć jednym przyciskiem.`));
  add(fig('d4_build', 'Przepływ – optymalizacja buildu'));
  add(P(`**Praca na drugim monitorze** (${R('d5_drugi_monitor')}). Gdy brakuje miejsca, użytkownik przełącza aplikację w tryb mini; po przekroczeniu progu żywicy aplikacja wysyła powiadomienie.`));
  add(fig('d5_drugi_monitor', 'Przepływ – praca na drugim monitorze i tryb mini'));

  /* ---------- 6. WIREFRAMES ---------- */
  add(H1('6. Wireframes'));
  add(P('Wireframes pokazują układ widoków w skali szarości, bez kolorów i dekoracji, aby skupić uwagę na hierarchii informacji. Wspólne zasady: nagłówek widoku (tytuł, opis, akcje po prawej) zawsze w tym samym miejscu; filtry bezpośrednio nad listą, której dotyczą; w widokach dzielonych treść po lewej, a szczegóły po prawej; tylko jeden przycisk akcji głównej w widoku.'));
  add(figRow(['w01_panel', 'w02_postacie'], 'Wireframes: W02 – panel główny (z lewej) i W03 – lista postaci (z prawej)', 295));
  add(figRow(['w03_postac', 'w04_kreator'], 'Wireframes: W04 – karta postaci (z lewej) i W05 – kreator buildu (z prawej)', 295));
  add(figRow(['w05_mapa', 'w07_kalendarz'], 'Wireframes: W08 – mapa (z lewej) i W10 – kalendarz (z prawej)', 295));
  add(figRow(['w09_mini', 'w10_phone'], 'Wireframes: W15 – tryb mini (z lewej) i W02 na telefonie (z prawej)', 200));

  /* ---------- 7. STYLE GUIDE ---------- */
  add(H1('7. Style Guide'));
  add(H2('7.1. Koncepcja wizualna'));
  add(P('Motywem przewodnim jest **nocne niebo i złoty kompas podróżnika**. Granatowe tło pasuje do fantastycznego klimatu gry i nie oślepia użytkownika patrzącego na sąsiedni monitor. Kolor złoty jest zarezerwowany dla akcji głównych, stanu aktywnego i najważniejszych liczb, dzięki czemu wzrok od razu trafia na istotne elementy. Logo to złota róża wiatrów wpisana w okrąg.'));
  add(H2('7.2. Kolorystyka'));
  add(P(`Kolory zdefiniowano jako zmienne CSS (tokeny), co pozwala przełączać motyw ciemny i jasny bez zmian w komponentach (${R('sg_kolory')}, ${T('kolory')}). Kolory żywiołów pomagają rozpoznać żywioł postaci, ale zawsze towarzyszy im ikona lub nazwa – kolor nie jest jedynym nośnikiem informacji.`));
  add(fig('sg_kolory', 'Paleta kolorów aplikacji (motyw ciemny)'));
  const sw = h => ({ t: '', fill: h.slice(1) });
  add(tbl('kolory', 'Najważniejsze kolory interfejsu', ['Próbka', 'Token / HEX', 'Zastosowanie', 'Kontrast'], [
    [sw('#0B1020'), '--bg #0B1020', 'Tło aplikacji', '—'],
    [sw('#131B31'), '--surf #131B31', 'Tło kart i okien', '—'],
    [sw('#E9EDF7'), '--ink #E9EDF7', 'Tekst główny', cr('#e9edf7', '#0b1020')],
    [sw('#AAB4CD'), '--ink2 #AAB4CD', 'Tekst drugorzędny', cr('#aab4cd', '#131b31')],
    [sw('#D9B35F'), '--gold #D9B35F', 'Akcent: akcja główna, stan aktywny', cr('#d9b35f', '#0b1020')],
    [sw('#5CC98B'), '--ok #5CC98B', 'Sukces, gotowe', cr('#5cc98b', '#131b31')],
    [sw('#F0B44C'), '--warn #F0B44C', 'Ostrzeżenie', cr('#f0b44c', '#131b31')],
    [sw('#F2696B'), '--bad #F2696B', 'Błąd, operacje nieodwracalne', cr('#f2696b', '#131b31')]], [11, 27, 40, 22]));
  add(H2('7.3. Typografia'));
  add(P(`Zastosowano dwa kroje z Google Fonts (${R('sg_typografia')}, ${T('typo')}). **Cinzel** – szeryfowy krój o charakterze inskrypcji – w nagłówkach i dużych liczbach nadaje klimat fantasy. **Inter** – krój zaprojektowany do ekranów – zapewnia czytelność tekstu, etykiet i tabel.`));
  add(fig('sg_typografia', 'Skala typograficzna aplikacji'));
  add(tbl('typo', 'Skala typograficzna', ['Rola', 'Krój', 'Rozmiar'], [
    ['Nagłówek widoku', 'Cinzel 600', '30 px'], ['Duże liczby', 'Cinzel 600', '26 px'], ['Nagłówek sekcji', 'Cinzel 600', '19 px'],
    ['Tytuł karty', 'Inter 600', '15 px'], ['Tekst podstawowy', 'Inter 400', '15 px, interlinia 1,5'], ['Przyciski, etykiety', 'Inter 600', '14 px'],
    ['Tekst pomocniczy', 'Inter 400', '13 px'], ['Znaczniki (tagi)', 'Inter 600', '12 px']], [40, 30, 30]));
  add(H2('7.4. Ikonografia'));
  add(P(`Ikony (${R('sg_ikony')}) mają jednolity styl liniowy: siatka 24 × 24 px, obrys 2 px, zaokrąglone końce. Przyjmują kolor tekstu, więc dopasowują się do motywu i stanu. Wyjątkiem są wypełnione glify żywiołów w kolorze danego żywiołu. Ikona w menu zawsze ma etykietę, a samodzielne przyciski-ikony – podpowiedź i etykietę dla czytników ekranu.`));
  add(fig('sg_ikony', 'Ikony interfejsu, glify żywiołów i logo'));
  add(H2('7.5. Komponenty i inne elementy wizualne'));
  add(P(`Interfejs zbudowano z powtarzalnych komponentów (${R('sg_komponenty')}): przycisków (główny złoty, zwykły, „ghost”, niebezpieczny), filtrów (chips), znaczników, pól formularzy z podpowiedziami walidacji, przełączników, zakładek, pasków postępu, awatarów z obwódką rzadkości, kart i komunikatów (toast). Każdy komponent ma stany: domyślny, najechania, wybrany, fokus klawiatury (złota obwódka) i nieaktywny.`));
  add(fig('sg_komponenty', 'Biblioteka komponentów interfejsu'));
  add(P('Pozostałe zasady wizualne: odstępy są wielokrotnościami 4 px (między kartami 16 px); karty mają zaokrąglenie 14 px, a przyciski i pola 10 px; zamiast mocnych cieni karty oddziela cienka ramka; cień mają tylko elementy unoszące się (okna, menu); animacje trwają 150–200 ms i można je wyłączyć. Dostępny jest też motyw jasny oraz większy rozmiar tekstu.'));

  /* ---------- 8. DESIGN ---------- */
  add(H1('8. Design aplikacji'));
  add(P('Projekt graficzny wszystkich widoków jest dostępny w interaktywnym prototypie *traveler-codex.html*, który otwiera się w przeglądarce bez instalacji. Nad oknem aplikacji znajduje się pasek demonstracyjny (nie jest częścią aplikacji) z przełącznikiem rozdzielczości, listą wszystkich widoków („View map”) oraz przyciskiem „Restart”. W prototypie działają m.in.: nawigacja, filtry i wyszukiwarki, formularze z walidacją, okna dialogowe, przeliczanie statystyk i materiałów, liczniki czasu, przeciąganie mapy oraz ustawienia motywu. Poniżej przedstawiono widoki w układzie pełnym (1920 × 1080 px).'));
  add(figRow(['s02', 's04'], 'W01 – onboarding (z lewej) i W02 – panel główny (z prawej)', 295));
  add(figRow(['s05', 's06'], 'W03 – lista postaci (z lewej) i W04 – karta postaci (z prawej)', 295));
  add(figRow(['s07', 's08'], 'W05 – kreator buildu (z lewej) i W06 – artefakty (z prawej)', 295));
  add(figRow(['s09', 's10'], 'W07 – planer ascensji (z lewej) i W08 – mapa (z prawej)', 295));
  add(figRow(['s11', 's12'], 'W09 – tracker życzeń (z lewej) i W10 – kalendarz (z prawej)', 295));
  add(figRow(['s13', 's14'], 'W11 – kreator drużyny (z lewej) i W12 – Spiral Abyss (z prawej)', 295));
  add(figRow(['s15', 's16'], 'W13 – osiągnięcia (z lewej) i W14 – powiadomienia (z prawej)', 295));
  add(figRow(['s18', 's29'], `W16 – ustawienia (z lewej) i panel w motywie jasnym (z prawej); W15 – tryb mini – pokazano na ${R('s19')}`, 295));

  /* ---------- 9. ERGONOMIA ---------- */
  add(H1('9. Ergonomia i zasady UX'));
  add(P(`Projekt sprawdzono względem heurystyk użyteczności J. Nielsena (${T('nielsen')}).`));
  add(tbl('nielsen', 'Realizacja wybranych heurystyk Nielsena', ['Heurystyka', 'Realizacja'], [
    ['Widoczność stanu systemu', 'Liczniki na żywo, wyróżniona pozycja menu, breadcrumbs, komunikaty po akcjach'],
    ['Zgodność ze światem rzeczywistym', 'Słownictwo gry (Resin, Pity), znane graczom kolory i ikony żywiołów'],
    ['Kontrola i swoboda', '„Back” w onboardingu, cofanie oznaczeń, przywracanie buildu, Esc zamyka okna'],
    ['Spójność', 'Ten sam układ nagłówka i te same komponenty we wszystkich widokach'],
    ['Zapobieganie błędom', 'Walidacja UID na bieżąco, potwierdzenie operacji nieodwracalnych'],
    ['Elastyczność', 'Skróty klawiszowe, paleta Ctrl+K, automatyczny dobór artefaktów'],
    ['Minimalizm', 'Stonowane tło, akcent tylko na najważniejszych elementach, tryb mini']], [33, 67]));
  add(P('Uwzględniono też pracę z dwoma monitorami: najważniejsze informacje są w górnej części ekranu, liczby zapisano dużym kontrastowym krojem, a animacje są krótkie, aby nie odciągać uwagi od gry. Pola zadań w trybie mini mają 48 px, więc łatwo w nie trafić.'));

  /* ---------- 10. PODSUMOWANIE ---------- */
  add(H1('10. Podsumowanie'));
  add(P('Opracowano specyfikację i interaktywny projekt aplikacji Traveler’s Codex – towarzysza dla graczy Genshin Impact do pracy na drugim monitorze. Projekt obejmuje 16 widoków w klikalnym prototypie, układy od trybu mini (360 px) do pełnego ekranu, diagram nawigacji, cztery diagramy przepływu, wireframes oraz przewodnik stylu.'));

  /* ---------- SPISY ---------- */
  add(H1('Spis rysunków', true));
  add(new TableOfContents('Spis rysunków', { hyperlink: true, captionLabelIncludingNumbers: 'Rys' }));
  add(H1('Spis tabel'));
  add(new TableOfContents('Spis tabel', { hyperlink: true, captionLabelIncludingNumbers: 'Tabela' }));
  return c;
}

/* ---------- strona tytułowa ---------- */
const TP = (t, o = {}) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: o.after ?? 120, before: o.before ?? 0 }, children: [new TextRun({ text: t, size: o.size || 26, bold: o.bold, italics: o.it, allCaps: o.caps })] });
const title = [
  TP('[Nazwa uczelni]', { size: 30, bold: true, caps: true, after: 80 }), TP('[Wydział]', { after: 40 }), TP('Kierunek: [nazwa kierunku]', { after: 1400 }),
  TP('Przedmiot: [nazwa przedmiotu]', { after: 500, it: true }),
  TP('Traveler’s Codex', { size: 52, bold: true, after: 200 }),
  TP('Specyfikacja i projekt graficzny aplikacji towarzyszącej', { size: 32, after: 60 }), TP('dla graczy Genshin Impact', { size: 32, after: 1500 }),
  new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 80 }, children: [new TextRun({ text: 'Autor: ', bold: true }), new TextRun('[imię i nazwisko], nr albumu [numer]')] }),
  new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 80 }, children: [new TextRun({ text: 'Prowadząca: ', bold: true }), new TextRun('[tytuł, imię i nazwisko]')] }),
  new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 1700 }, children: [new TextRun({ text: 'Rok akademicki: ', bold: true }), new TextRun('2026/2027')] }),
  TP('[Miejscowość], grudzień 2026', { after: 0 }),
];
const tocPage = [new Paragraph({ spacing: { after: 240 }, children: [new TextRun({ text: 'Spis treści', bold: true, size: 32 })] }),
  new TableOfContents('Spis treści', { hyperlink: true, headingStyleRange: '1-2' })];

content(); FIG = { ...FIG }; TAB = { ...TAB };   // przebieg 1: numeracja
const body = content();                           // przebieg 2: treść z poprawnymi odwołaniami

const doc = new Document({
  creator: 'Autor', title: 'Traveler’s Codex – specyfikacja aplikacji', description: 'Specyfikacja i projekt graficzny aplikacji',
  styles: {
    default: { document: { run: { font: FONT, size: 26, language: { value: 'pl-PL' } }, paragraph: { spacing: { line: 360 } } },
      heading1: { run: { font: FONT, size: 32, bold: true, color: '000000' }, paragraph: { spacing: { before: 0, after: 300, line: 300 }, keepNext: true } },
      heading2: { run: { font: FONT, size: 28, bold: true, color: '000000' }, paragraph: { spacing: { before: 300, after: 160, line: 300 }, keepNext: true } },
      heading3: { run: { font: FONT, size: 26, bold: true, color: '000000' }, paragraph: { spacing: { before: 200, after: 120, line: 300 }, keepNext: true } } } },
  numbering: { config: [{ reference: 'bul', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 924, hanging: 357 } } } }] }] },
  sections: [
    { properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1418, bottom: 1418, left: 1418, right: 1418 } } }, children: title },
    { properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1418, bottom: 1418, left: 1418, right: 1418 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 22 })] })] }) },
      children: [...tocPage, ...body] }]
});
Packer.toBuffer(doc).then(b => { fs.writeFileSync(process.argv[2], b); console.log('written', process.argv[2], b.length, 'figs', Object.keys(FIG).length, 'tabs', Object.keys(TAB).length); });
