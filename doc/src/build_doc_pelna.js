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
const H1 = (t, brk = true) => new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: brk, children: [new TextRun(t)] });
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
  add(H1('1. Wstęp'));
  add(H2('1.1. Cel dokumentu'));
  add(P('Niniejszy dokument stanowi specyfikację oraz projekt graficzny aplikacji **Traveler’s Codex** – nieoficjalnej aplikacji towarzyszącej (ang. *companion app*) dla graczy gry Genshin Impact. Dokument opisuje koncepcję i funkcje aplikacji, docelową platformę, urządzenia i rozdzielczości, architekturę informacji, przepływy użytkownika, szkielety widoków (wireframes), przewodnik stylu (Style Guide) oraz projekt graficzny wszystkich widoków.'));
  add(P(`Integralną częścią projektu jest **interaktywny prototyp** obejmujący 16 widoków (W01–W16). Prototyp pozwala przechodzić między widokami, korzystać z formularzy, filtrów, okien dialogowych, wyszukiwarki i skrótów klawiszowych, a także przełączać symulowaną rozdzielczość ekranu. Wszystkie ilustracje widoków zamieszczone w dokumencie są zrzutami ekranu z tego prototypu.`));
  add(H2('1.2. Temat i zakres projektu'));
  add(P('Tematem projektu jest aplikacja przeznaczona do pracy **na drugim monitorze, obok uruchomionej gry**. Gracz może w niej na bieżąco śledzić zasoby czasowe (żywicę, ekspedycje, resety), planować rozwój postaci i drużyn, analizować artefakty oraz przeglądać kalendarz wydarzeń bez minimalizowania gry i bez przełączania okien.'));
  add(P('Zakres projektu obejmuje:'));
  add(B('specyfikację funkcjonalną i niefunkcjonalną aplikacji,'), B('określenie platformy, minimalnej rozdzielczości i urządzeń docelowych,'), B('diagram nawigacji oraz diagramy przepływu dla czterech kluczowych scenariuszy,'),
    B('wireframes widoków w wersji niskiej szczegółowości,'), B('przewodnik stylu: kolorystykę, typografię, ikonografię, komponenty i zasady rozmieszczenia,'), B('projekt graficzny 16 widoków w postaci klikalnego prototypu HTML.'));
  add(P('Interfejs aplikacji został zaprojektowany w języku angielskim, ponieważ jest to język, w którym większość społeczności graczy posługuje się nazwami postaci, przedmiotów i mechanik. Dokumentacja jest sporządzona w języku polskim. W tekście nazwy elementów interfejsu podawane są w oryginalnym brzmieniu, w cudzysłowie, np. „Save build”.'));
  add(H2('1.3. Zastrzeżenia'));
  add(P('Traveler’s Codex jest projektem edukacyjnym i fanowskim. Nie jest powiązany z firmą HoYoverse, nie wykorzystuje oficjalnych grafik, logotypów ani zasobów gry. Awatary postaci zastąpiono inicjałami na tle w kolorze żywiołu, a mapę świata – schematycznymi kształtami regionów. Dane konta gracza widoczne w prototypie są fikcyjne (oznaczone w interfejsie dopiskiem „Sample data”).'));

  /* ---------- 2. OPIS OGÓLNY ---------- */
  add(H1('2. Ogólny opis aplikacji'));
  add(H2('2.1. Problem i koncepcja rozwiązania'));
  add(P('Gracze gier z elementami „gacha” i RPG regularnie wykonują czynności wymagające wiedzy spoza samej gry: liczą, kiedy odnowi się żywica (Original Resin), sprawdzają, w które dni tygodnia dostępne są domeny materiałów, planują zbieranie zasobów na ulepszenia postaci, oceniają artefakty i śledzą licznik „pity” na banerach. Informacje te są rozproszone po arkuszach kalkulacyjnych, stronach internetowych i notatkach, a sprawdzanie ich wymaga przerywania rozgrywki.'));
  add(P('Traveler’s Codex gromadzi te funkcje w jednym miejscu i jest projektowany od początku z myślą o **drugim monitorze**. Interfejs ma ciemną kolorystykę ograniczającą odblask obok gry, czytelną typografię i trzy układy okna: pełny ekran, pół ekranu (okno obok innych aplikacji) oraz kompaktowy **tryb mini** zawsze na wierzchu. Dane gracza importowane są z publicznego profilu (UID) – aplikacja nigdy nie prosi o hasło do konta.'));
  add(H2('2.2. Grupa docelowa i persony'));
  add(P(`Grupę docelową stanowią aktywni gracze Genshin Impact (w wieku ok. 16–35 lat), grający na komputerze PC i posiadający drugi monitor lub laptop obok głównego stanowiska. Na potrzeby projektu przygotowano dwie persony (${T('persony')}).`));
  add(tbl('persony', 'Persony użytkowników', ['Cecha', 'Persona A – „Planista”', 'Persona B – „Gracz okazjonalny”'], [
    ['Opis', 'Ola, 24 lata, gra codziennie od 3 lat, ma dwa monitory.', 'Michał, 19 lat, gra kilka razy w tygodniu na laptopie podłączonym do monitora.'],
    ['Cele', 'Optymalizacja buildów, pełne 36★ w Spiral Abyss, planowanie losowań.', 'Nie przegapić wydarzeń i nie marnować żywicy.'],
    ['Problemy', 'Arkusze kalkulacyjne, liczenie materiałów ręcznie.', 'Zapomina o resetach, nie wie, co farmić danego dnia.'],
    ['Kluczowe widoki', 'W05, W06, W07, W09, W11, W12', 'W02, W10, W14, W15'],
    ['Oczekiwania wobec UI', 'Gęstość informacji, skróty klawiszowe, szybkie wyszukiwanie.', 'Prostota, czytelne liczniki, powiadomienia.']], [18, 41, 41]));
  add(H2('2.3. Najważniejsze funkcje'));
  add(P(`Funkcje aplikacji pogrupowano w cztery obszary odpowiadające grupom menu nawigacyjnego. Zestawienie funkcji wraz z widokami, w których są realizowane, przedstawia ${T('funkcje')}.`));
  add(tbl('funkcje', 'Zestawienie funkcji aplikacji', ['Obszar', 'Funkcja', 'Widok'], [
    ['Ogólne', 'Panel z konfigurowalnymi widżetami: żywica, zadania dzienne, ekspedycje, farmienie dnia, banery, wydarzenia, pity, przypomnienia', 'W02'],
    ['Ogólne', 'Oś czasu banerów, wydarzeń i resetów z przypomnieniami', 'W10'],
    ['Ogólne', 'Centrum powiadomień i ustawienia rodzajów przypomnień', 'W14'],
    ['Postacie i ekwipunek', 'Lista postaci z filtrami i sortowaniem; karta postaci z zakładkami', 'W03, W04'],
    ['Postacie i ekwipunek', 'Kreator buildu z przeliczaniem statystyk i porównaniem z zapisem', 'W05'],
    ['Postacie i ekwipunek', 'Menedżer artefaktów z oceną CV, blokadą i oznaczaniem do wyrzucenia', 'W06'],
    ['Postacie i ekwipunek', 'Planer ascensji: suma materiałów, brakująca żywica, plan na dziś', 'W07'],
    ['Walka', 'Kreator drużyny z analizą rezonansu, reakcji i ról', 'W11'],
    ['Walka', 'Planowanie drużyn i śledzenie gwiazdek Spiral Abyss', 'W12'],
    ['Eksploracja i postęp', 'Interaktywna mapa z odhaczaniem zebranych obiektów', 'W08'],
    ['Eksploracja i postęp', 'Licznik pity, kalkulator życzeń i historia losowań', 'W09'],
    ['Eksploracja i postęp', 'Lista osiągnięć z wyszukiwarką i podsumowaniem nagród', 'W13'],
    ['Aplikacja', 'Onboarding, tryb mini, ustawienia wyglądu, okna i danych', 'W01, W15, W16']], [24, 62, 14]));
  add(H2('2.4. Wymagania funkcjonalne'));
  add(tbl('fr', 'Wymagania funkcjonalne', ['ID', 'Wymaganie', 'Priorytet'], [
    ['FR-01', 'Połączenie profilu gracza na podstawie 9-cyfrowego UID z walidacją w czasie rzeczywistym.', 'Wysoki'],
    ['FR-02', 'Możliwość pominięcia konfiguracji i pracy na danych przykładowych.', 'Średni'],
    ['FR-03', 'Licznik żywicy (maks. 200, 1 punkt / 8 min) z czasem do pełna i ręczną korektą.', 'Wysoki'],
    ['FR-04', 'Personalizacja panelu: zmiana kolejności i ukrywanie widżetów.', 'Średni'],
    ['FR-05', 'Wyszukiwanie i filtrowanie postaci (żywioł, broń, rzadkość, posiadanie).', 'Wysoki'],
    ['FR-06', 'Wyznaczanie celów talentów z wyliczeniem kosztu i dodaniem do planera.', 'Wysoki'],
    ['FR-07', 'Dobór broni i artefaktów z natychmiastowym przeliczeniem statystyk.', 'Wysoki'],
    ['FR-08', 'Zapis buildu i porównanie zmian względem zapisu (+/−).', 'Średni'],
    ['FR-09', 'Ocena artefaktów wskaźnikiem CV, blokowanie i oznaczanie do wyrzucenia.', 'Średni'],
    ['FR-10', 'Agregacja materiałów z celów, szacowanie żywicy i dni, plan na bieżący dzień.', 'Wysoki'],
    ['FR-11', 'Mapa z przesuwaniem, przybliżaniem, filtrami kategorii i oznaczaniem obiektów.', 'Średni'],
    ['FR-12', 'Licznik pity dla trzech banerów, kalkulator życzeń, import historii przez link.', 'Wysoki'],
    ['FR-13', 'Kalendarz wydarzeń na osi czasu z przypomnieniami.', 'Wysoki'],
    ['FR-14', 'Analiza drużyny: rezonans, reakcje, pokrycie ról i ostrzeżenia; zapis drużyn.', 'Średni'],
    ['FR-15', 'Powiadomienia o progu żywicy, ekspedycjach, końcu wydarzeń i resetach.', 'Wysoki'],
    ['FR-16', 'Tryb mini zawsze na wierzchu z najważniejszymi licznikami.', 'Wysoki'],
    ['FR-17', 'Paleta szybkiego wyszukiwania (Ctrl+K) i skróty klawiszowe.', 'Średni'],
    ['FR-18', 'Motyw ciemny / jasny / systemowy, większy tekst, ograniczenie animacji.', 'Średni'],
    ['FR-19', 'Eksport danych do schowka (JSON) i czyszczenie danych lokalnych.', 'Niski']], [11, 74, 15]));
  add(H2('2.5. Wymagania niefunkcjonalne'));
  add(tbl('nfr', 'Wymagania niefunkcjonalne', ['ID', 'Kategoria', 'Wymaganie'], [
    ['NFR-01', 'Wydajność', 'Przełączenie widoku i przeliczenie statystyk poniżej 100 ms; brak przeładowania strony (SPA).'],
    ['NFR-02', 'Responsywność', 'Poprawne działanie od 360 × 640 px (tryb mini) do 2560 × 1440 px; cztery progi układu.'],
    ['NFR-03', 'Czytelność', 'Kontrast tekstu podstawowego ≥ 4,5 : 1 (WCAG 2.1 AA) w obu motywach.'],
    ['NFR-04', 'Dostępność', 'Pełna obsługa klawiaturą, widoczny fokus, etykiety ARIA dla przycisków-ikon, respektowanie „prefers-reduced-motion”.'],
    ['NFR-05', 'Prywatność', 'Brak logowania hasłem; dane przechowywane lokalnie (localStorage); eksport i usunięcie danych na żądanie.'],
    ['NFR-06', 'Trwałość danych', 'Ustawienia, cele, oznaczenia i buildy zachowywane między uruchomieniami.'],
    ['NFR-07', 'Ergonomia pracy obok gry', 'Ciemny motyw domyślny, brak migających animacji, tryb mini ≤ 360 px szerokości.'],
    ['NFR-08', 'Przenośność', 'Aplikacja webowa / PWA: Chrome, Edge, Firefox, Safari w aktualnych wersjach.']], [11, 22, 67]));

  /* ---------- 3. PLATFORMA ---------- */
  add(H1('3. Platforma, urządzenia i rozdzielczości'));
  add(H2('3.1. Platforma'));
  add(P('Aplikacja jest projektowana jako **aplikacja internetowa typu PWA** (Progressive Web App), uruchamiana w przeglądarce lub instalowana jako okno aplikacji na komputerze. Taki wybór pozwala jednym kodem obsłużyć komputery z systemami Windows i macOS, a w trybie podstawowym także urządzenia mobilne. W kolejnym etapie rozwoju aplikacja może zostać opakowana w natywne okno (np. Tauri lub pywebview), co umożliwi funkcję „zawsze na wierzchu” na poziomie systemu operacyjnego.'));
  add(H2('3.2. Urządzenia docelowe'));
  add(tbl('urz', 'Urządzenia docelowe', ['Urządzenie', 'Typowa rozdzielczość', 'Układ aplikacji', 'Rola'], [
    ['Drugi monitor PC (główne zastosowanie)', '1920 × 1080, 2560 × 1440', 'Pełny – menu boczne, 3 kolumny widżetów', 'Podstawowe'],
    ['Monitor dzielony z innym oknem', '960 × 1080 (połowa ekranu)', 'Pół ekranu – menu zwinięte do ikon', 'Podstawowe'],
    ['Laptop obok komputera stacjonarnego', '1366 × 768 – 1920 × 1080', 'Pełny lub pół ekranu', 'Podstawowe'],
    ['Małe okno nad grą', '360 × 640', 'Tryb mini – liczniki, dolna nawigacja', 'Podstawowe'],
    ['Smartfon', '360–430 × 640–932', 'Wąski – dolna nawigacja, 1 kolumna', 'Uzupełniające']], [30, 23, 30, 17]));
  add(H2('3.3. Progi układu (breakpoints)'));
  add(P(`Układ aplikacji dostosowuje się do **szerokości okna aplikacji**, a nie całego ekranu. Jest to istotne, ponieważ użytkownik drugiego monitora często zmienia rozmiar okna. Zastosowano cztery progi (${T('bp')}), zrealizowane w prototypie za pomocą zapytań kontenerowych CSS (container queries).`));
  add(tbl('bp', 'Progi układu interfejsu', ['Szerokość okna', 'Nawigacja', 'Układ treści'], [
    ['≥ 1500 px', 'Menu boczne 248 px z etykietami', 'Panel: 3 kolumny widżetów; widoki dzielone: treść + panel boczny'],
    ['1280–1499 px', 'Menu boczne 248 px z etykietami', 'Panel: 2 kolumny; pozostałe widoki bez zmian'],
    ['720–1279 px', 'Menu boczne zwinięte do ikon (76 px)', '2 kolumny; panel boczny widoków dzielonych przechodzi pod treść'],
    ['< 720 px', 'Dolny pasek nawigacji (5 pozycji) + arkusz „More”', '1 kolumna; elementy dotykowe min. 44 px']], [20, 35, 45]));
  add(P(`Działanie progów ilustrują ${R('s04')}–${R('s17')}: ten sam panel główny w układzie pełnym, w połowie ekranu oraz na telefonie, a także tryb mini.`));
  add(fig('s04', 'Układ pełny (1920 × 1080) – panel główny z trzema kolumnami widżetów'));
  add(figRow(['s19', 's20'], 'Układ „pół ekranu” (960 × 1080, z lewej) i układ wąski na telefonie (390 × 844, z prawej)', 250));
  add(figRow(['s17', 's28'], 'Tryb mini 360 × 640 (z lewej) oraz arkusz „All views” otwierany z dolnej nawigacji (z prawej)', 230));
  add(H2('3.4. Minimalna rozdzielczość'));
  add(P('Przyjęto następujące wartości minimalne:'));
  add(B('**1280 × 720 px** – minimalna rozdzielczość okna dla pełnego układu z menu bocznym i etykietami (przy mniejszej szerokości menu zwija się do ikon),'),
    B('**360 × 640 px** – absolutne minimum dla trybu mini i telefonu; poniżej tej szerokości nie gwarantuje się poprawnego wyświetlania.'));
  add(P('Prototyp wyposażono w pasek demonstracyjny z przełącznikiem rozdzielczości („Fit”, „Full 1920”, „Half 960”, „Mini 360”, „Phone 390”), który skaluje okno aplikacji do wybranego rozmiaru, co pozwala zweryfikować wszystkie progi na jednym ekranie.'));

  /* ---------- 4. ARCHITEKTURA INFORMACJI ---------- */
  add(H1('4. Architektura informacji i nawigacja'));
  add(H2('4.1. Struktura widoków'));
  add(P(`Aplikacja składa się z 16 widoków. Każdy otrzymał identyfikator W01–W16 używany w diagramach, wireframes i opisach. Pełną listę zawiera ${T('widoki')}.`));
  add(tbl('widoki', 'Lista widoków aplikacji', ['ID', 'Nazwa w UI', 'Nazwa polska', 'Cel widoku'], [
    ['W01', 'Onboarding', 'Wprowadzenie (3 kroki)', 'Powitanie, połączenie profilu UID, wybór układu i widżetów'],
    ['W02', 'Dashboard', 'Panel główny', 'Podgląd liczników i informacji dnia w widżetach'],
    ['W03', 'Characters', 'Lista postaci', 'Przegląd, filtrowanie i sortowanie 29 postaci'],
    ['W04', 'Character details', 'Karta postaci', 'Statystyki, talenty, konstelacje, polecany build, materiały'],
    ['W05', 'Build editor', 'Kreator buildu', 'Dobór broni i artefaktów, porównanie statystyk'],
    ['W06', 'Artifacts', 'Menedżer artefaktów', 'Ocena, filtrowanie i porządkowanie artefaktów'],
    ['W07', 'Ascension planner', 'Planer ascensji', 'Cele rozwoju i suma brakujących materiałów'],
    ['W08', 'Interactive map', 'Mapa interaktywna', 'Postęp eksploracji regionów, odhaczanie obiektów'],
    ['W09', 'Wish tracker', 'Tracker życzeń', 'Licznik pity, kalkulator i historia losowań'],
    ['W10', 'Calendar', 'Kalendarz wydarzeń', 'Oś czasu banerów, wydarzeń i resetów'],
    ['W11', 'Team builder', 'Kreator drużyny', 'Skład 4 postaci i analiza synergii'],
    ['W12', 'Spiral Abyss', 'Spiral Abyss', 'Plan drużyn na komnaty, zdobyte gwiazdki, historia cykli'],
    ['W13', 'Achievements', 'Osiągnięcia', 'Kategorie, wyszukiwanie i odhaczanie osiągnięć'],
    ['W14', 'Notifications', 'Powiadomienia', 'Lista powiadomień i ich ustawienia'],
    ['W15', 'Mini mode', 'Tryb mini', 'Kompaktowe okno z licznikami nad grą'],
    ['W16', 'Settings', 'Ustawienia', 'Konto, wygląd, okno, skróty, dane i informacje']], [8, 20, 22, 50]));
  add(H2('4.2. Diagram nawigacji'));
  add(P(`Diagram nawigacji (${R('d2_nawigacja')}) przedstawia hierarchię widoków. Po uruchomieniu aplikacja sprawdza, czy profil został połączony – jeśli nie, wyświetla onboarding (W01). Pozostałe widoki są osadzone w tzw. powłoce aplikacji (app shell), złożonej z menu nawigacyjnego i górnego paska. Menu podzielono na cztery grupy tematyczne oraz stopkę z ustawieniami i trybem mini. Jedynym widokiem drugiego poziomu jest karta postaci (W04), otwierana z listy postaci, wyszukiwarki lub odnośników w innych widokach.`));
  add(fig('d2_nawigacja', 'Diagram nawigacji aplikacji Traveler’s Codex'));
  add(H2('4.3. Mechanizmy nawigacji'));
  add(P('Aby zapewnić szybki dostęp do informacji w trakcie gry, zastosowano kilka uzupełniających się mechanizmów nawigacji:'));
  add(B('**menu boczne** z czterema grupami i licznikiem nieprzeczytanych powiadomień; na węższych oknach zwija się do ikon z podpowiedziami,'),
    B('**dolny pasek nawigacji** (< 720 px) z czterema najczęściej używanymi widokami i przyciskiem „More”, który otwiera arkusz ze wszystkimi widokami,'),
    B('**ścieżka nawigacyjna** (breadcrumbs) w górnym pasku, np. Dashboard › Characters › Furina,'),
    B('**paleta szybkiego wyszukiwania** (Ctrl+K lub „/”), przeszukująca widoki, postacie, materiały i akcje (' + R('s22') + '),'),
    B('**rozwijana lista powiadomień** pod ikoną dzwonka, z odnośnikami do właściwych widoków (' + R('s24') + '),'),
    B('**skróty klawiszowe** opisane w ' + T('skroty') + ', dostępne również w oknie wywoływanym klawiszem „?”.'));
  add(figRow(['s22', 's24'], 'Paleta szybkiego wyszukiwania (z lewej) i lista powiadomień (z prawej)', 295));
  add(tbl('skroty', 'Skróty klawiszowe', ['Skrót', 'Działanie'], [
    ['Ctrl + K lub /', 'Otwarcie palety szybkiego wyszukiwania'], ['↑ / ↓, Enter', 'Wybór i otwarcie wyniku w palecie'],
    ['Alt + 1 … 9', 'Przejście do kolejnych pozycji menu bocznego'], ['M', 'Przełączenie trybu mini / pełnej wersji'],
    ['T', 'Przełączenie motywu jasnego / ciemnego'], ['?', 'Okno z listą skrótów'], ['Esc', 'Zamknięcie okna dialogowego, menu, palety lub dymka mapy']], [30, 70]));
  add(H2('4.4. Powiązania między widokami'));
  add(P(`Oprócz nawigacji hierarchicznej widoki są połączone odnośnikami kontekstowymi, które skracają typowe ścieżki użytkownika (${T('powiazania')}).`));
  add(tbl('powiazania', 'Odnośniki kontekstowe między widokami', ['Z widoku', 'Element', 'Do widoku'], [
    ['W02 Dashboard', 'Widżet „Active banners” – „Calendar”; widżet „Pity counter” – „Details”', 'W10, W09'],
    ['W02 Dashboard', 'Kliknięcie wydarzenia w widżecie „Events”', 'okno szczegółów (W10)'],
    ['W03 Characters', 'Karta postaci', 'W04'],
    ['W04 Character details', '„Edit build”, „Planner goal”, „Add to team”', 'W05, W07, W11'],
    ['W04 Character details', 'Strzałki poprzednia / następna postać', 'W04'],
    ['W05 Build editor', '„Character profile”', 'W04'],
    ['W14 Notifications', 'Przycisk w powiadomieniu', 'W02, W10, W12, W09, W03'],
    ['W16 Settings', '„Notifications – Open”; „Sign out”', 'W14; W01'],
    ['Górny pasek', 'Licznik żywicy', 'W02']], [27, 53, 20]));

  /* ---------- 5. PRZEPŁYWY ---------- */
  add(H1('5. Diagramy przepływu użytkownika'));
  add(P(`Diagramy przepływu (user flow) opisują kroki, decyzje i reakcje systemu w czterech najważniejszych scenariuszach. Zastosowano jednolitą notację: owal – początek lub koniec scenariusza, żółty prostokąt – widok aplikacji, biały prostokąt – akcja użytkownika lub systemu, romb – decyzja, czerwony prostokąt – komunikat błędu.`));
  add(H2('5.1. Pierwsze uruchomienie (onboarding)'));
  add(P(`Scenariusz (${R('d1_onboarding')}) prowadzi nowego użytkownika przez trzy kroki. W kroku 2 pole UID jest walidowane podczas wpisywania: podpowiedź pod polem informuje o liczbie wpisanych cyfr, o niedozwolonych znakach lub o błędnej pierwszej cyfrze, a po poprawnym wpisaniu – o rozpoznanym serwerze. Przycisk „Connect profile” pozostaje nieaktywny, dopóki UID nie jest poprawny, co zapobiega błędom zamiast je zgłaszać. Użytkownik może w każdej chwili wrócić do poprzedniego kroku lub pominąć konfigurację.`));
  add(fig('d1_onboarding', 'Diagram przepływu – pierwsze uruchomienie aplikacji'));
  add(H2('5.2. Planowanie rozwoju postaci'));
  add(P(`Scenariusz (${R('d3_plan_rozwoju')}) pokazuje dwie drogi do karty postaci: przez paletę wyszukiwania lub przez listę z filtrami. W zakładce „Talents” użytkownik ustawia poziomy docelowe przyciskami − / +, a koszt ulepszeń przelicza się na bieżąco. Po dodaniu celu do planera pojawia się komunikat potwierdzający, a planer sumuje materiały ze wszystkich celów i wskazuje, co można zdobyć danego dnia.`));
  add(fig('d3_plan_rozwoju', 'Diagram przepływu – planowanie rozwoju postaci'));
  add(H2('5.3. Optymalizacja buildu'));
  add(P(`W kreatorze buildu (${R('d4_build')}) każda zmiana broni lub artefaktu natychmiast przelicza statystyki końcowe i pokazuje różnicę względem zapisanego buildu. Dzięki temu użytkownik może eksperymentować bez ryzyka: w razie gorszego wyniku przywraca zapis jednym przyciskiem lub korzysta z automatycznego doboru.`));
  add(fig('d4_build', 'Diagram przepływu – optymalizacja buildu postaci'));
  add(H2('5.4. Praca na drugim monitorze i tryb mini'));
  add(P(`Ostatni scenariusz (${R('d5_drugi_monitor')}) opisuje podstawowy kontekst użycia: aplikacja działa obok gry, a gdy brakuje miejsca na ekranie, użytkownik przełącza ją klawiszem M w tryb mini. Licznik żywicy odlicza czas na żywo, a po przekroczeniu progu ustawionego w W14 aplikacja wysyła powiadomienie prowadzące do właściwego widoku.`));
  add(fig('d5_drugi_monitor', 'Diagram przepływu – praca na drugim monitorze i tryb mini'));

  /* ---------- 6. WIREFRAMES ---------- */
  add(H1('6. Wireframes'));
  add(H2('6.1. Założenia'));
  add(P('Wireframes przedstawiają układ widoków w niskiej szczegółowości: w skali szarości, bez kolorów żywiołów, gradientów i dekoracji, z kartami zaznaczonymi przerywaną linią. Ich zadaniem jest pokazanie hierarchii informacji, siatki i rozmieszczenia elementów sterujących niezależnie od warstwy wizualnej. Wireframes przygotowano na tej samej siatce co projekt graficzny: menu boczne o stałej szerokości, pasek górny o wysokości 64 px oraz obszar treści o maksymalnej szerokości z kartami o jednolitych odstępach (16 px).'));
  add(P('Wspólne zasady rozmieszczenia, widoczne na wszystkich szkieletach:'));
  add(B('nagłówek widoku (tytuł, jednozdaniowy opis, główne akcje po prawej) zawsze w tym samym miejscu,'),
    B('filtry umieszczone bezpośrednio nad listą, której dotyczą, z licznikiem wyników po prawej,'),
    B('w widokach dzielonych lista lub obszar roboczy po lewej, panel szczegółów lub podsumowania po prawej,'),
    B('akcja główna widoku wyróżniona jako jedyny przycisk w kolorze akcentu.'));
  add(H2('6.2. Wireframes wybranych widoków'));
  add(fig('w11_onb', 'Wireframe W01 – onboarding, krok 1', 520));
  add(fig('w01_panel', 'Wireframe W02 – panel główny'));
  add(fig('w02_postacie', 'Wireframe W03 – lista postaci'));
  add(fig('w03_postac', 'Wireframe W04 – karta postaci'));
  add(fig('w04_kreator', 'Wireframe W05 – kreator buildu'));
  add(fig('w12_planer', 'Wireframe W07 – planer ascensji'));
  add(fig('w05_mapa', 'Wireframe W08 – mapa interaktywna'));
  add(fig('w06_wisze', 'Wireframe W09 – tracker życzeń'));
  add(fig('w07_kalendarz', 'Wireframe W10 – kalendarz wydarzeń'));
  add(fig('w08_druzyna', 'Wireframe W11 – kreator drużyny'));
  add(figRow(['w09_mini', 'w10_phone'], 'Wireframe W15 – tryb mini (z lewej) i W02 na telefonie (z prawej)', 230));

  /* ---------- 7. STYLE GUIDE ---------- */
  add(H1('7. Style Guide'));
  add(H2('7.1. Koncepcja wizualna'));
  add(P('Motywem przewodnim identyfikacji wizualnej jest **nocne niebo i złoty kompas podróżnika**. Głęboki granat tła nawiązuje do nocnego nieba, a złoto – do kompasu i kart wyróżnionych przedmiotów. Taki dobór kolorów spełnia dwa cele: wpisuje się w fantastyczny klimat gry, a jednocześnie ciemne tło nie oślepia użytkownika, który patrzy na grę na sąsiednim monitorze. Kolor złoty jest zarezerwowany dla akcji głównych, stanu aktywnego i najważniejszych liczb, dzięki czemu wzrok od razu trafia na istotne elementy.'));
  add(P('Znak aplikacji (logo) to stylizowana róża wiatrów wpisana w okrąg, wykonana w gradiencie złota. W menu towarzyszy jej nazwa „Traveler’s Codex” zapisana krojem Cinzel i podtytuł „travel companion”.'));
  add(H2('7.2. Kolorystyka'));
  add(P(`Paleta (${R('sg_kolory')}) składa się z kolorów neutralnych tła i powierzchni, trzech poziomów tekstu, koloru akcentu, kolorów statusów oraz kolorów żywiołów i rzadkości. Wszystkie kolory zdefiniowano jako zmienne CSS (tokeny), co umożliwia przełączanie motywów bez zmian w komponentach. Wartości, zastosowanie i zmierzony kontrast względem tła przedstawia ${T('kolory')}.`));
  add(fig('sg_kolory', 'Paleta kolorów aplikacji (motyw ciemny)'));
  const sw = h => ({ t: '', fill: h.slice(1) });
  add(tbl('kolory', 'Kolory interfejsu i ich zastosowanie', ['Próbka', 'Token / HEX', 'Zastosowanie', 'Kontrast'], [
    [sw('#0B1020'), '--bg #0B1020', 'Tło aplikacji', '—'],
    [sw('#131B31'), '--surf #131B31', 'Tło kart i okien', '—'],
    [sw('#243050'), '--line #243050', 'Obramowania, separatory', '—'],
    [sw('#E9EDF7'), '--ink #E9EDF7', 'Tekst główny', cr('#e9edf7', '#0b1020') + ' (na --bg)'],
    [sw('#AAB4CD'), '--ink2 #AAB4CD', 'Tekst drugorzędny', cr('#aab4cd', '#131b31') + ' (na --surf)'],
    [sw('#7F8AA8'), '--ink3 #7F8AA8', 'Tekst pomocniczy, opisy', cr('#7f8aa8', '#131b31') + ' (na --surf)'],
    [sw('#D9B35F'), '--gold #D9B35F', 'Akcent: akcja główna, stan aktywny', cr('#d9b35f', '#0b1020') + ' (na --bg)'],
    [sw('#1A1405'), '--on-gold #1A1405', 'Tekst na złotym przycisku', cr('#1a1405', '#d9b35f')],
    [sw('#5CC98B'), '--ok #5CC98B', 'Sukces, gotowe, zebrane', cr('#5cc98b', '#131b31')],
    [sw('#F0B44C'), '--warn #F0B44C', 'Ostrzeżenie, soft pity', cr('#f0b44c', '#131b31')],
    [sw('#F2696B'), '--bad #F2696B', 'Błąd, operacje nieodwracalne', cr('#f2696b', '#131b31')],
    [sw('#6AA8FF'), '--info #6AA8FF', 'Informacja', cr('#6aa8ff', '#131b31')]], [11, 27, 37, 25]));
  add(P(`Kolory żywiołów pełnią funkcję informacyjną – pozwalają rozpoznać żywioł postaci, reakcji czy wydarzenia bez czytania etykiety. Ponieważ kolor nigdy nie może być jedynym nośnikiem informacji, każdemu żywiołowi towarzyszy także glif (ikona) i nazwa (${T('zywioly')}).`));
  add(tbl('zywioly', 'Kolory żywiołów i rzadkości', ['Próbka', 'Token / HEX', 'Znaczenie'], [
    [sw('#EF7A35'), '--pyro #EF7A35', 'Pyro (ogień)'], [sw('#4CC2F1'), '--hydro #4CC2F1', 'Hydro (woda)'], [sw('#74D4B4'), '--anemo #74D4B4', 'Anemo (wiatr)'],
    [sw('#B98CF0'), '--electro #B98CF0', 'Electro (elektryczność)'], [sw('#A5C83B'), '--dendro #A5C83B', 'Dendro (natura)'], [sw('#9FD6E3'), '--cryo #9FD6E3', 'Cryo (lód)'],
    [sw('#F0B232'), '--geo #F0B232', 'Geo (ziemia)'], [sw('#E3AA4C'), '--r5 #E3AA4C', 'Rzadkość 5★ – obwódka awatara, gwiazdki'], [sw('#A383E6'), '--r4 #A383E6', 'Rzadkość 4★']], [11, 30, 59]));
  add(P(`Motyw jasny wykorzystuje te same tokeny z innymi wartościami (tło #EEF1F7, powierzchnie #FFFFFF, tekst #121829, akcent przyciemniony do #8A6516 w celu zachowania kontrastu ${cr('#8a6516', '#ffffff')} na białym tle). Tekst główny w motywie jasnym osiąga kontrast ${cr('#121829', '#ffffff')}.`));
  add(H2('7.3. Typografia'));
  add(P(`W aplikacji zastosowano dwa kroje pisma z biblioteki Google Fonts (${R('sg_typografia')}, ${T('typo')}). **Cinzel** – szeryfowy krój o charakterze inskrypcji – nadaje nagłówkom i dużym liczbom klimat fantasy. **Inter** – bezszeryfowy krój zaprojektowany do interfejsów ekranowych – zapewnia czytelność tekstu podstawowego, etykiet i tabel, także w małych rozmiarach. Liczby w licznikach i tabelach składane są cyframi o stałej szerokości (tabular numbers), dzięki czemu nie „skaczą” przy odliczaniu.`));
  add(fig('sg_typografia', 'Skala typograficzna aplikacji'));
  add(tbl('typo', 'Skala typograficzna', ['Rola', 'Krój i grubość', 'Rozmiar / interlinia', 'Przykład użycia'], [
    ['Nagłówek widoku (h1)', 'Cinzel 600', '30 px / 1,15', 'Tytuły widoków, powitanie'],
    ['Duże liczby', 'Cinzel 600', '26 px / 1,1', 'Żywica, pity, statystyki'],
    ['Nagłówek sekcji (h2)', 'Cinzel 600', '19 px / 1,25', 'Nagłówki okien i sekcji'],
    ['Tytuł karty (h3)', 'Inter 600', '15 px', 'Nazwy widżetów i kart'],
    ['Tekst podstawowy', 'Inter 400', '15 px / 1,5', 'Opisy, treść'],
    ['Przyciski, etykiety', 'Inter 600', '14 px', 'Przyciski, menu'],
    ['Tekst pomocniczy', 'Inter 400', '13 px', 'Podpisy, czasy, liczniki wyników'],
    ['Znaczniki', 'Inter 600', '12 px', 'Statusy, tagi'],
    ['Tryb „Large”', 'Inter', '17 px (bazowy)', 'Ustawienie dostępności – cała skala rośnie proporcjonalnie']], [25, 20, 22, 33]));
  add(H2('7.4. Ikonografia'));
  add(P(`Ikony interfejsu (${R('sg_ikony')}) zaprojektowano w jednolitym stylu liniowym: siatka 24 × 24 px, obrys 2 px, zaokrąglone zakończenia i narożniki. Ikony dziedziczą kolor tekstu, dzięki czemu automatycznie dopasowują się do motywu i stanu (np. złote w aktywnej pozycji menu). Wyjątek stanowią **glify żywiołów** – wypełnione kształty w kolorze danego żywiołu, odróżniające się od ikon funkcyjnych. Zasady stosowania ikon:`));
  add(B('ikona w menu i na przyciskach zawsze towarzyszy etykiecie; samodzielne przyciski-ikony mają etykietę ARIA i podpowiedź (tooltip),'),
    B('jedna ikona ma jedno znaczenie w całej aplikacji (np. dzwonek – powiadomienia i przypomnienia),'),
    B('rozmiary: 16 px w tekście i znacznikach, 18–20 px w przyciskach i menu, 26–34 px w pustych stanach.'));
  add(fig('sg_ikony', 'Zestaw ikon interfejsu, glify żywiołów i znak aplikacji'));
  add(H2('7.5. Komponenty interfejsu'));
  add(P(`Interfejs zbudowano z ograniczonego zestawu powtarzalnych komponentów (${R('sg_komponenty')}). Każdy komponent ma zdefiniowane stany: domyślny, najechania (hover), aktywny / wybrany, fokus klawiatury (złota obwódka 2 px) oraz nieaktywny (obniżona przezroczystość, brak reakcji). Opis komponentów zawiera ${T('komponenty')}.`));
  add(fig('sg_komponenty', 'Biblioteka komponentów interfejsu'));
  add(tbl('komponenty', 'Komponenty interfejsu', ['Komponent', 'Warianty', 'Zasady użycia'], [
    ['Przycisk', 'główny (złoty), domyślny, „ghost”, niebezpieczny; rozmiary 32 / 40 / 48 px', 'Jeden przycisk główny na widok lub okno; operacje nieodwracalne – wariant niebezpieczny i okno potwierdzenia'],
    ['Przycisk-ikona', '40 × 40 px', 'Zawsze z etykietą ARIA i podpowiedzią'],
    ['Chip (filtr)', 'zwykły, żywiołu; stan wybrany', 'Filtry wielokrotnego wyboru; wybrany ma znacznik ✓ i obwódkę'],
    ['Znacznik (tag)', 'neutralny, sukces, ostrzeżenie, błąd, złoty, żywiołu', 'Krótkie statusy (1–3 słowa), nie są klikalne'],
    ['Pole tekstowe, lista', 'domyślne, fokus, błąd; podpowiedź pod polem', 'Etykieta zawsze nad polem; walidacja na bieżąco'],
    ['Przełącznik, pole wyboru', 'włączony / wyłączony', 'Przełącznik – ustawienia z natychmiastowym skutkiem; pole wyboru – listy zadań'],
    ['Zakładki', 'z podkreśleniem aktywnej', 'Podział treści jednego obiektu (np. karta postaci)'],
    ['Pasek postępu, pierścień', 'liniowy, z progiem (soft pity), kołowy', 'Wartości względne: postęp, żywica, eksploracja'],
    ['Awatar', 'rozmiary 28–96 px; obwódka rzadkości; glif żywiołu', 'Inicjały postaci zamiast oficjalnych grafik'],
    ['Karta', 'zwykła, widżet, karta z nagłówkiem', 'Podstawowy kontener; promień 14 px, odstęp 18 px'],
    ['Okno dialogowe / arkusz', 'modal na środku; arkusz od dołu na wąskich ekranach', 'Zamykane przyciskiem ×, klawiszem Esc i kliknięciem tła'],
    ['Komunikat (toast)', 'z ikoną', 'Potwierdzenie akcji, znika po ok. 3 s, nie blokuje pracy']], [20, 37, 43]));
  add(H2('7.6. Siatka, odstępy i inne elementy wizualne'));
  add(tbl('tokeny', 'Tokeny rozmieszczenia i elementy wizualne', ['Element', 'Wartość', 'Uwagi'], [
    ['Jednostka bazowa odstępów', '4 px', 'Stosowane wielokrotności: 4, 8, 12, 16, 22, 28 px'],
    ['Odstęp między kartami', '16 px', 'W siatce widżetów i widokach dzielonych'],
    ['Margines obszaru treści', '28 px (pełny), 16 px (wąski)', 'Maksymalna szerokość treści ograniczona dla czytelności'],
    ['Szerokość menu bocznego', '248 px / 76 px', 'Pełne / zwinięte do ikon'],
    ['Wysokość paska górnego', '64 px', 'Ścieżka, wyszukiwarka, żywica, powiadomienia'],
    ['Promień zaokrąglenia', '14 px karty, 10 px przyciski i pola, 999 px chipy', 'Spójny, „miękki” charakter'],
    ['Cień', '0 12 px 32 px, 35% czerni', 'Tylko elementy unoszące się: okna, menu, komunikaty'],
    ['Obramowanie', '1 px, kolor --line', 'Oddziela karty od tła zamiast silnych cieni'],
    ['Minimalny cel dotykowy', '40 px (mysz), 44–48 px (dotyk)', 'Przyciski zadań w trybie mini mają 48 px'],
    ['Animacje', '150–200 ms, łagodne przejścia', 'Wyłączane w ustawieniach lub przez „prefers-reduced-motion”']], [30, 32, 38]));
  add(P('Elementem dekoracyjnym, stosowanym oszczędnie, jest **tło gwieździstego nieba** z koncentrycznymi okręgami w kolorze złota – pojawia się wyłącznie w nagłówku panelu głównego i na ekranie powitalnym. Karta postaci wykorzystuje delikatny gradient w kolorze żywiołu oraz duży, półprzezroczysty glif żywiołu jako tło nagłówka.'));
  add(H2('7.7. Motyw jasny'));
  add(P(`Choć domyślnym motywem jest ciemny, użytkownik może wybrać motyw jasny lub systemowy (${R('s29')}). Motyw jasny przydaje się przy pracy w jasnym pomieszczeniu lub na laptopie w ciągu dnia. Przełączenie odbywa się w ustawieniach, klawiszem T lub z palety wyszukiwania.`));
  add(figRow(['s29', 's21'], 'Motyw jasny – panel główny (z lewej) i lista postaci (z prawej)', 295));
  add(H2('7.8. Dostępność'));
  add(B(`kontrast tekstu głównego ${cr('#e9edf7', '#0b1020')}, drugorzędnego ${cr('#aab4cd', '#131b31')} – powyżej wymogu WCAG 2.1 AA (4,5 : 1),`),
    B('pełna obsługa klawiaturą: logiczna kolejność fokusu, widoczna złota obwódka, Esc zamyka nakładki, Enter zatwierdza,'),
    B('przyciski-ikony i przełączniki mają etykiety i role ARIA; liczniki wyników i podpowiedzi formularzy są ogłaszane przez czytniki ekranu (aria-live),'),
    B('ustawienia „Text size: Large” (powiększenie skali o ok. 13%) i „Reduce motion”,'),
    B('kolor nigdy nie jest jedynym nośnikiem informacji – statusy mają tekst lub ikonę.'));

  /* ---------- 8. PROJEKT WIDOKÓW ---------- */
  add(H1('8. Projekt graficzny widoków'));
  add(P('Rozdział przedstawia projekt graficzny wszystkich 16 widoków w układzie pełnym (1920 × 1080 px), w motywie ciemnym. Dla każdego widoku opisano jego zawartość oraz elementy interaktywne dostępne w prototypie.'));
  const view = (id, title, key, desc, inter, more) => {
    add(H2(`8.${parseInt(id.slice(1))}. ${id} – ${title}`));
    add(P(desc)); if (inter) { add(PN('**Elementy interaktywne:**', { spacing: { line: 360, after: 40 } })); inter.forEach(i => add(B(i))); }
    if (Array.isArray(key)) add(...key); else add(fig(key, `Widok ${id} – ${title}`));
    if (more) add(more);
  };
  view('W01', 'Onboarding', [...figRow(['s01', 's02'], 'Widok W01 – krok 1 „Welcome” (z lewej) i krok 2 „Player profile” z poprawnym UID (z prawej)', 295), ...figRow(['s27', 's03'], 'Widok W01 – walidacja błędnego UID (z lewej) i krok 3: wybór układu okna i widżetów (z prawej)', 295)],
    'Trzyetapowe wprowadzenie wyświetlane w karcie na tle gwieździstego nieba. Pasek postępu u góry karty informuje o bieżącym kroku. Krok 1 przedstawia sześć głównych funkcji aplikacji. Krok 2 służy do połączenia profilu przez UID i jasno komunikuje, że aplikacja nie potrzebuje hasła. W kroku 3 użytkownik wybiera układ okna (z miniaturami podglądu), widżety panelu i zgodę na powiadomienia.',
    ['„Get started” / „Skip, use sample data”,', 'pole UID z walidacją na bieżąco i podpowiedzią (liczba cyfr, serwer, błąd),', 'symulowane łączenie ze wskaźnikiem ładowania i kartą znalezionego profilu,', 'wybór układu (radio), chipy widżetów, przełącznik powiadomień, „Back” na każdym kroku.']);
  view('W02', 'Dashboard (panel główny)', 's04',
    'Ekran startowy aplikacji. Nagłówek zawiera datę, czas do resetu dziennego, powitanie zależne od pory dnia i cztery kluczowe liczby konta. Poniżej znajduje się siatka widżetów: licznik żywicy z pierścieniem postępu, zadania dzienne, ekspedycje z paskami czasu, materiały do farmienia w bieżącym dniu tygodnia, aktywne banery, wydarzenia, licznik pity i przypomnienia. Widżety można przestawiać i ukrywać w trybie „Customise dashboard”.',
    ['licznik żywicy odliczający czas na żywo, przyciski −20 / −40 i okno „Adjust”,', 'odhaczanie zadań dziennych i odbiór nagrody po wykonaniu wszystkich,', 'odbiór i ponowne wysłanie ekspedycji,', 'tryb edycji panelu (strzałki kolejności, ukrywanie widżetów), odnośniki do W09 i W10.']);
  view('W03', 'Characters (lista postaci)', 's05',
    'Siatka kart wszystkich postaci. Karta zawiera awatar z obwódką rzadkości i glifem żywiołu, liczbę gwiazdek, typ broni, poziom i konstelację oraz rolę w drużynie. Postacie nieposiadane są wyszarzone. Nad listą znajdują się wyszukiwarka, chipy żywiołów, listy filtrów i sortowania oraz licznik wyników.',
    ['wyszukiwanie po nazwie (bez znaczenia wielkości liter i znaków diakrytycznych),', 'filtry żywiołu (wielokrotny wybór), broni, rzadkości i „Owned only”, przycisk „Clear filters”,', 'sortowanie po nazwie, poziomie, rzadkości i żywiole,', 'pusty stan z podpowiedzią przy braku wyników, „Sync with game”.']);
  view('W04', 'Character details (karta postaci)', 's06',
    'Nagłówek w kolorze żywiołu przedstawia postać, jej tagi oraz poziom, konstelację i przyjaźń. Akcje „Edit build”, „Planner goal” i „Add to team” prowadzą do powiązanych widoków. Treść podzielono na pięć zakładek: przegląd statystyk i ekwipunku, talenty z kalkulatorem kosztu, konstelacje, polecany build oraz materiały potrzebne do pełnego rozwoju.',
    ['zakładki treści,', 'ustawianie poziomów docelowych talentów (− / +) z kosztem przeliczanym na bieżąco i „Add to planner”,', 'przejście do poprzedniej / następnej postaci.']);
  view('W05', 'Build editor (kreator buildu)', [...fig('s07', 'Widok W05 – Build editor'), ...fig('s30', 'Widok W05 – okno wyboru artefaktu dla slotu „Flower of Life”')],
    'Widok podzielony: po lewej wybór postaci i broni, pięć slotów artefaktów oraz aktywne premie zestawów; po prawej tabela statystyk końcowych z kolumną zmian względem zapisanego buildu i wskaźnik CV z oceną słowną.',
    ['listy wyboru postaci i broni,', 'kliknięcie slotu otwiera okno z artefaktami posortowanymi wg CV i przyciskiem „Equip”,', '„Auto-select”, „Save build”, „Restore saved build”,', 'kolorowe różnice +/− w tabeli statystyk.']);
  view('W06', 'Artifacts (menedżer artefaktów)', 's08',
    'Nad listą cztery karty podsumowania (liczba artefaktów, średnie CV, liczba wybitnych i oznaczonych do wyrzucenia). Siatka artefaktów pokazuje statystykę główną, zestaw, podstatystyki (krytyczne wyróżnione złotem) i ocenę CV w kolorze jakości. Panel szczegółów po prawej prezentuje wartości podstatystyk na paskach, ocenę słowną, postać, która nosi artefakt, oraz opis zestawu.',
    ['filtry slotu, zestawu i statystyki głównej, sortowanie, „Locked only”,', 'wybór artefaktu (zaznaczenie i panel szczegółów),', '„Lock / Unlock”, „Mark to discard” (zablokowanego artefaktu nie da się oznaczyć – zapobieganie błędom).']);
  view('W07', 'Ascension planner (planer ascensji)', [...fig('s09', 'Widok W07 – Ascension planner'), ...fig('s23', 'Widok W07 – okno dodawania nowego celu rozwoju z walidacją poziomów')],
    'Planer sumuje materiały ze wszystkich aktywnych celów. Trzy karty podsumowania pokazują liczbę celów, brakującą żywicę oraz szacowany czas przy 180 żywicy dziennie. Lista materiałów jest posortowana od najmniej skompletowanych, a każdy wiersz ma źródło materiału i pasek postępu. Panel boczny zawiera listę celów i plan na bieżący dzień z informacją, czy domena jest dziś otwarta.',
    ['„Add goal” – okno z wyborem postaci, rodzaju ulepszenia i zakresu poziomów (walidacja: poziom docelowy > obecny),', 'usuwanie celów, pusty stan z przyciskiem „Add your first goal”.']);
  view('W08', 'Interactive map (mapa interaktywna)', [...fig('s10', 'Widok W08 – Interactive map'), ...fig('s25', 'Widok W08 w układzie „pół ekranu” (960 px)', 360)],
    'Schematyczna mapa sześciu regionów z naniesionymi znacznikami skrzyń, okulusów, specjałów, punktów teleportacji i bossów. Panel po lewej pokazuje procent eksploracji każdego regionu, filtry kategorii i przełącznik ukrywania zebranych obiektów. Kliknięcie znacznika otwiera dymek z nazwą, regionem i przyciskiem oznaczenia jako zebrane.',
    ['przeciąganie mapy, przybliżanie kółkiem myszy i przyciskami, wyśrodkowanie,', 'wybór regionu (mapa przybliża się do regionu), filtry kategorii,', 'oznaczanie / cofanie oznaczenia obiektu, zamykanie dymka klawiszem Esc.']);
  view('W09', 'Wish tracker (tracker życzeń)', 's11',
    'Trzy karty licznika pity (baner postaci, broni i standardowy) z paskiem postępu i znacznikiem początku „soft pity”. Kalkulator życzeń przelicza posiadane zasoby na liczbę losowań i porównuje ją ze średnim i najgorszym scenariuszem dla wybranej liczby kopii postaci. Wykres słupkowy pokazuje pity przy zdobyciu każdej postaci 5★ (przegrane 50/50 na czerwono), a tabela – historię życzeń.',
    ['suwak liczby kopii postaci z natychmiastowym przeliczeniem,', 'filtr historii (All / 5★ / 4★),', '„Import history” – okno z instrukcją i walidacją linku (parametr authkey).']);
  view('W10', 'Calendar (kalendarz wydarzeń)', 's12',
    'Wykres Gantta obejmujący dwa tygodnie wstecz i sześć tygodni naprzód, z pionową linią „today”. Paski banerów i wydarzeń mają kolory żywiołów, a resety oznaczono ikonami. Pod wykresem znajduje się lista trwających i nadchodzących elementów z odliczaniem i przyciskiem przypomnienia.',
    ['filtry Banners / Events / Resets,', 'kliknięcie paska otwiera okno szczegółów z datami i przyciskiem „Remind me”,', 'włączanie i wyłączanie przypomnień (ikona dzwonka).']);
  view('W11', 'Team builder (kreator drużyny)', 's13',
    'Cztery sloty drużyny i siatka posiadanych postaci do wyboru. Panel analizy po prawej wylicza ocenę synergii (0–100), aktywny rezonans żywiołów, możliwe reakcje, pokrycie ról (obrażenia, wsparcie, przetrwanie) i ostrzeżenia, np. o braku leczenia. Poniżej znajduje się lista zapisanych i polecanych drużyn.',
    ['dodawanie i usuwanie postaci (komunikat przy pełnej drużynie),', 'filtr żywiołu listy postaci,', '„Save team”, „Clear”, wczytywanie drużyn z listy.']);
  view('W12', 'Spiral Abyss', 's14',
    'Widok cyklu Spiral Abyss z czasem do resetu. Karty podsumowania pokazują zdobyte gwiazdki, komnaty do poprawy i dostępne primogemy. Każda komnata ma dwie połowy z listą przeciwników, zalecanymi żywiołami i przypisaną drużyną. Zakładka „Cycle history” przedstawia wykres gwiazdek w poprzednich cyklach.',
    ['zakładki Floor 12 / Floor 11 / Cycle history,', 'zaznaczanie zdobytych gwiazdek (1–3) dla każdej komnaty,', '„Change” – okno wyboru drużyny dla połowy komnaty.']);
  view('W13', 'Achievements (osiągnięcia)', 's15',
    'Podsumowanie postępu (liczba zdobytych osiągnięć, primogemy do zdobycia, kategoria najbliższa ukończenia), lista kategorii z paskami postępu oraz lista osiągnięć wybranej kategorii z nagrodą.',
    ['wybór kategorii, wyszukiwarka, filtr All / To do / Earned,', 'odhaczanie osiągnięć z komunikatem o zdobytej nagrodzie.']);
  view('W14', 'Notifications (powiadomienia)', 's16',
    'Lista powiadomień z ikoną w kolorze kategorii, treścią, czasem i wyróżnieniem nieprzeczytanych. Każde powiadomienie ma przycisk prowadzący do właściwego widoku. Panel boczny zawiera przełączniki rodzajów powiadomień i suwak progu powiadomienia o żywicy.',
    ['filtr All / Unread, „Mark all as read”,', 'przełączniki kategorii i suwak progu (nieaktywny, gdy powiadomienia o żywicy są wyłączone).']);
  view('W15', 'Mini mode (tryb mini)', [...figRow(['s17', 's26'], 'Widok W15 – tryb mini 360 × 640 (z lewej) oraz W05 na telefonie (z prawej)', 230)],
    'Kompaktowy widok przeznaczony do małego okna wyświetlanego nad grą. Zawiera wyłącznie najczęściej sprawdzane informacje: pierścień żywicy z czasem do pełna, cztery duże pola zadań dziennych (48 px – łatwe do trafienia), stan ekspedycji i pity oraz odliczanie do resetu dziennego i Spiral Abyss.',
    ['−20 / −40 żywicy, odhaczanie zadań,', '„Expand to full version” lub klawisz M – powrót do pełnego widoku i poprzedniego rozmiaru okna.']);
  view('W16', 'Settings (ustawienia)', 's18',
    'Ustawienia pogrupowane w sześć kart: konto (synchronizacja, wylogowanie), wygląd (motyw, rozmiar tekstu, animacje), okno i układ (domyślny układ, „zawsze na wierzchu”, uruchamianie z systemem, język), skróty klawiszowe, dane i prywatność oraz informacje o aplikacji z zastrzeżeniem prawnym. Zmiany zapisują się automatycznie, co potwierdza komunikat.',
    ['przełączniki segmentowe i przełączniki on/off,', '„Copy” – eksport danych do schowka,', '„Sign out” i „Clear” z oknami potwierdzenia operacji nieodwracalnych.']);

  /* ---------- 9. PROTOTYP ---------- */
  add(H1('9. Prototyp interaktywny'));
  add(H2('9.1. Technologia i uruchomienie'));
  add(P('Prototyp wykonano jako pojedynczy plik **traveler-codex.html** (HTML5, CSS3, JavaScript bez zewnętrznych bibliotek). Plik otwiera się w dowolnej współczesnej przeglądarce bez instalacji i bez serwera. Nawigacja odbywa się bez przeładowywania strony (routing oparty na adresie URL), a stan prototypu – ustawienia, cele, oznaczenia, buildy i drużyny – jest zapisywany w pamięci przeglądarki (localStorage), więc zmiany pozostają po odświeżeniu.'));
  add(P('Nad oknem aplikacji znajduje się pasek demonstracyjny, który nie jest częścią projektowanej aplikacji. Zawiera on przełącznik symulowanej rozdzielczości, przycisk „View map” z listą wszystkich widoków W01–W16 do bezpośredniego przejścia oraz przycisk „Restart”, który przywraca prototyp do ekranu powitalnego.'));
  add(H2('9.2. Elementy interaktywne'));
  add(tbl('interakcje', 'Elementy interaktywne prototypu', ['Rodzaj', 'Przykłady w prototypie'], [
    ['Nawigacja', 'menu boczne, dolny pasek, breadcrumbs, odnośniki kontekstowe, strzałki poprzednia / następna postać'],
    ['Formularze z walidacją', 'UID (W01), korekta żywicy (W02), nowy cel (W07), link historii życzeń (W09)'],
    ['Filtry i wyszukiwanie', 'chipy, listy wyboru, wyszukiwarki w W03 i W13, paleta Ctrl+K'],
    ['Okna dialogowe', 'szczegóły wydarzenia, wybór artefaktu, wybór drużyny, skróty, potwierdzenia wylogowania i czyszczenia danych'],
    ['Obliczenia na żywo', 'statystyki buildu, koszt talentów, suma materiałów, kalkulator życzeń, analiza drużyny'],
    ['Liczniki czasu', 'żywica, ekspedycje, reset dzienny, końce wydarzeń i banerów, reset Spiral Abyss'],
    ['Manipulacja bezpośrednia', 'przeciąganie i przybliżanie mapy, suwaki, przełączniki, odhaczanie'],
    ['Informacja zwrotna', 'komunikaty (toast), stany puste, wskaźnik ładowania, stany nieaktywne przycisków'],
    ['Personalizacja', 'kolejność i widoczność widżetów, motyw, rozmiar tekstu, układ okna']], [27, 73]));

  /* ---------- 10. ERGONOMIA ---------- */
  add(H1('10. Ergonomia i zgodność z zasadami UX/HCI'));
  add(P(`Projekt weryfikowano względem dziesięciu heurystyk użyteczności J. Nielsena. ${T('nielsen').charAt(0).toUpperCase() + T('nielsen').slice(1)} przedstawia sposób realizacji każdej z nich.`));
  add(tbl('nielsen', 'Realizacja heurystyk użyteczności Nielsena', ['Heurystyka', 'Realizacja w Traveler’s Codex'], [
    ['1. Widoczność stanu systemu', 'Liczniki na żywo, aktywna pozycja menu, breadcrumbs, wskaźnik ładowania, komunikaty po każdej akcji'],
    ['2. Zgodność ze światem rzeczywistym', 'Terminologia gry (Resin, Pity, Ascension), ikony i kolory żywiołów znane graczom'],
    ['3. Kontrola i swoboda użytkownika', '„Back” w onboardingu, „Undo” na mapie, „Restore saved build”, cofanie oznaczeń, Esc zamyka nakładki'],
    ['4. Spójność i standardy', 'Jednolity nagłówek widoku, jedna akcja główna w kolorze akcentu, te same komponenty we wszystkich widokach'],
    ['5. Zapobieganie błędom', 'Nieaktywny „Connect profile” przy błędnym UID, blokada oznaczania zablokowanych artefaktów, potwierdzenia operacji nieodwracalnych'],
    ['6. Rozpoznawanie zamiast przypominania', 'Paleta z podpowiedziami, etykiety przy ikonach, dni dostępności domen przy materiałach'],
    ['7. Elastyczność i efektywność', 'Skróty klawiszowe, Ctrl+K, Alt+1…9, automatyczny dobór artefaktów, zapisane drużyny'],
    ['8. Estetyka i minimalizm', 'Ciemne, stonowane tło, akcent tylko na najważniejszych elementach, tryb mini z minimum informacji'],
    ['9. Pomoc w rozpoznaniu błędów', 'Komunikaty walidacji pod polem, opisujące przyczynę i sposób naprawy'],
    ['10. Pomoc i dokumentacja', 'Opisy pod tytułami widoków, okno skrótów, instrukcja importu historii krok po kroku']], [33, 67]));
  add(P('Dodatkowo uwzględniono zasady ergonomii specyficzne dla pracy z dwoma monitorami: najważniejsze informacje umieszczono w górnej części ekranu (w polu widzenia przy szybkim spojrzeniu w bok), duże liczby zapisano kontrastowym krojem Cinzel, a animacje ograniczono do krótkich przejść, aby nie odciągać uwagi od gry. Zgodnie z prawem Fittsa najczęściej używane elementy trybu mini mają powiększone pola trafienia, a zgodnie z prawem Hicka menu podzielono na niewielkie grupy tematyczne.'));

  /* ---------- 11. PODSUMOWANIE ---------- */
  add(H1('11. Podsumowanie'));
  add(P('W ramach projektu opracowano specyfikację oraz interaktywny projekt graficzny aplikacji Traveler’s Codex – towarzysza dla graczy Genshin Impact, przeznaczonego do pracy na drugim monitorze. Projekt obejmuje 16 widoków dostępnych w klikalnym prototypie, cztery progi układu (od trybu mini 360 px do pełnego ekranu 1920 px i większych), diagram nawigacji, cztery diagramy przepływu użytkownika, wireframes oraz kompletny przewodnik stylu z kolorystyką, typografią, ikonografią i biblioteką komponentów.'));
  add(P('Rozwiązania projektowe – ciemny motyw domyślny, tryb mini, liczniki działające na żywo, paleta wyszukiwania i skróty klawiszowe – wynikają bezpośrednio z kontekstu użycia, czyli korzystania z aplikacji równolegle z grą. Kolejnymi krokami rozwoju mogłyby być: testy użyteczności z udziałem graczy, integracja z rzeczywistym API profilu gracza oraz wydanie aplikacji jako natywnego okna z funkcją „zawsze na wierzchu” na poziomie systemu operacyjnego.'));

  /* ---------- SPISY ---------- */
  add(H1('Spis rysunków'));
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
