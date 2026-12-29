// Překlady aplikace. Klíčem je původní český text, hodnoty jsou [en, sk, de, pl].
// Když překlad chybí, zobrazí se český text.

import { ES, IT, FR } from './i18n-extra';
import { JOBS, JOBS_ORDER } from './i18n-jobs';

export const LANGUAGES = [
  { code: 'cs', short: 'CZ', name: 'Čeština' },
  { code: 'en', short: 'GB', name: 'English (UK)' },
  { code: 'us', short: 'US', name: 'English (US)' },
  { code: 'sk', short: 'SK', name: 'Slovenčina' },
  { code: 'de', short: 'DE', name: 'Deutsch' },
  { code: 'pl', short: 'PL', name: 'Polski' },
  { code: 'es', short: 'ES', name: 'Español' },
  { code: 'it', short: 'IT', name: 'Italiano' },
  { code: 'fr', short: 'FR', name: 'Français' },
];

const ORDER = ['en', 'sk', 'de', 'pl'];
const EXTRA = { es: ES, it: IT, fr: FR };

// Americká angličtina: britský překlad + jiný pravopis a „resume“ místo „CV“
const US_WORDS = [
  [/\bColours\b/g, 'Colors'], [/\bColour\b/g, 'Color'],
  [/\brecognise/g, 'recognize'], [/\bOrganisational\b/g, 'Organizational'], [/\blicence\b/g, 'license'], [/\bCV Generator\b/g, 'Resume Builder'],
  [/(^|[.!?–] )CV\b/g, '$1Resume'], [/\bCVs\b/g, 'resumes'], [/\bCV\b/g, 'resume'],
];
export const toUS = (text) => US_WORDS.reduce((out, [re, to]) => out.replace(re, to), text);

const DICT = {
  // ---------- Hlavička ----------
  'CV Generátor': ['CV Generator', 'CV Generátor', 'Lebenslauf-Generator', 'Kreator CV'],
  'Vodítka stránek': ['Page guides', 'Vodiace čiary strán', 'Seitenhilfslinien', 'Linie stron'],
  'Moderní (Sloupcový)': ['Modern (Columns)', 'Moderný (Stĺpcový)', 'Modern (Spalten)', 'Nowoczesny (Kolumny)'],
  'Klasický': ['Classic', 'Klasický', 'Klassisch', 'Klasyczny'],
  'Minimalistický': ['Minimalist', 'Minimalistický', 'Minimalistisch', 'Minimalistyczny'],
  'Elegantní (Dvousloupcový detail)': ['Elegant (Two-column detail)', 'Elegantný (Dvojstĺpcový detail)', 'Elegant (Zweispaltig)', 'Elegancki (Dwie kolumny)'],
  'Kreativní (Hlavička)': ['Creative (Header)', 'Kreatívny (Hlavička)', 'Kreativ (Kopfzeile)', 'Kreatywny (Nagłówek)'],
  'S ikonami (Iconic)': ['With icons (Iconic)', 'S ikonami (Iconic)', 'Mit Symbolen (Iconic)', 'Z ikonami (Iconic)'],
  'Technický (Dvousloupcový)': ['Technical (Two-column)', 'Technický (Dvojstĺpcový)', 'Technisch (Zweispaltig)', 'Techniczny (Dwie kolumny)'],
  'Kreativní s ikonami (Hybrid)': ['Creative with icons (Hybrid)', 'Kreatívny s ikonami (Hybrid)', 'Kreativ mit Symbolen (Hybrid)', 'Kreatywny z ikonami (Hybrid)'],
  'Nový': ['New', 'Nový', 'Neu', 'Nowy'],
  'Importovat': ['Import', 'Importovať', 'Importieren', 'Importuj'],
  'Uložit JSON': ['Save JSON', 'Uložiť JSON', 'JSON speichern', 'Zapisz JSON'],
  'Generuji PDF...': ['Generating PDF...', 'Generujem PDF...', 'PDF wird erstellt...', 'Generuję PDF...'],
  'Stáhnout PDF': ['Download PDF', 'Stiahnuť PDF', 'PDF herunterladen', 'Pobierz PDF'],
  'Začít nový prázdný životopis': ['Start a new blank CV', 'Začať nový prázdny životopis', 'Neuen leeren Lebenslauf beginnen', 'Zacznij nowe puste CV'],
  'Importovat hotový životopis (PDF, Word, TXT) nebo uložená data (JSON)': ['Import an existing CV (PDF, Word, TXT) or saved data (JSON)', 'Importovať hotový životopis (PDF, Word, TXT) alebo uložené dáta (JSON)', 'Vorhandenen Lebenslauf (PDF, Word, TXT) oder gespeicherte Daten (JSON) importieren', 'Importuj gotowe CV (PDF, Word, TXT) lub zapisane dane (JSON)'],
  'Uložit data pro pozdější úpravy': ['Save data for later editing', 'Uložiť dáta na neskoršie úpravy', 'Daten für spätere Bearbeitung speichern', 'Zapisz dane do późniejszej edycji'],
  'Jazyk aplikace': ['App language', 'Jazyk aplikácie', 'App-Sprache', 'Język aplikacji'],
  'Automatické uložení se nepovedlo – úložiště je plné (nejspíš kvůli velké fotce). Zmenšete fotku, nebo si data ukládejte tlačítkem „Uložit JSON“.': [
    'Autosave failed – storage is full (probably because of a large photo). Use a smaller photo, or save your data with the “Save JSON” button.',
    'Automatické uloženie zlyhalo – úložisko je plné (asi kvôli veľkej fotke). Zmenšite fotku alebo si dáta ukladajte tlačidlom „Uložiť JSON“.',
    'Automatisches Speichern fehlgeschlagen – der Speicher ist voll (vermutlich wegen eines großen Fotos). Verkleinern Sie das Foto oder speichern Sie die Daten mit „JSON speichern“.',
    'Automatyczny zapis nie powiódł się – pamięć jest pełna (prawdopodobnie przez duże zdjęcie). Zmniejsz zdjęcie lub zapisuj dane przyciskiem „Zapisz JSON”.',
  ],
  'Opravdu začít nový prázdný životopis? Aktuální údaje se smažou (vzhled zůstane). Pokud je chcete zachovat, nejdřív je uložte tlačítkem „Uložit JSON“.': [
    'Really start a new blank CV? Current data will be deleted (the design stays). To keep it, save it first with the “Save JSON” button.',
    'Naozaj začať nový prázdny životopis? Aktuálne údaje sa zmažú (vzhľad zostane). Ak ich chcete zachovať, najprv ich uložte tlačidlom „Uložiť JSON“.',
    'Wirklich einen neuen leeren Lebenslauf beginnen? Die aktuellen Daten werden gelöscht (das Design bleibt). Um sie zu behalten, speichern Sie sie zuerst mit „JSON speichern“.',
    'Na pewno zacząć nowe puste CV? Obecne dane zostaną usunięte (wygląd zostanie). Aby je zachować, najpierw zapisz je przyciskiem „Zapisz JSON”.',
  ],
  'Došlo k chybě při generování PDF souboru. Zkuste to prosím znovu.': ['An error occurred while generating the PDF. Please try again.', 'Pri generovaní PDF nastala chyba. Skúste to prosím znova.', 'Beim Erstellen der PDF ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut.', 'Podczas generowania PDF wystąpił błąd. Spróbuj ponownie.'],

  // ---------- Záložky ----------
  'Vzhled': ['Design', 'Vzhľad', 'Design', 'Wygląd'],
  'Osobní': ['Personal', 'Osobné', 'Persönlich', 'Osobiste'],
  'Zkušenosti': ['Experience', 'Skúsenosti', 'Erfahrung', 'Doświadczenie'],
  'Vzdělání': ['Education', 'Vzdelanie', 'Ausbildung', 'Wykształcenie'],
  'Kurzy': ['Courses', 'Kurzy', 'Kurse', 'Kursy'],
  'Dovednosti': ['Skills', 'Zručnosti', 'Fähigkeiten', 'Umiejętności'],

  // ---------- Vzhled ----------
  'Vzhled a Formátování': ['Design and Formatting', 'Vzhľad a formátovanie', 'Design und Formatierung', 'Wygląd i formatowanie'],
  'Typ písma (Font)': ['Typeface (Font)', 'Typ písma (Font)', 'Schriftart (Font)', 'Krój pisma (Font)'],
  'Moderní bezpatkové (Arial, Inter)': ['Modern sans-serif (Arial, Inter)', 'Moderné bezpätkové (Arial, Inter)', 'Moderne serifenlose (Arial, Inter)', 'Nowoczesny bezszeryfowy (Arial, Inter)'],
  'Klasické patkové (Times New Roman)': ['Classic serif (Times New Roman)', 'Klasické pätkové (Times New Roman)', 'Klassische Serifenschrift (Times New Roman)', 'Klasyczny szeryfowy (Times New Roman)'],
  'Strojopis (Courier New)': ['Typewriter (Courier New)', 'Strojopis (Courier New)', 'Schreibmaschine (Courier New)', 'Maszynowy (Courier New)'],
  'Technické (Tahoma)': ['Technical (Tahoma)', 'Technické (Tahoma)', 'Technisch (Tahoma)', 'Techniczny (Tahoma)'],
  'Velikost písma': ['Font size', 'Veľkosť písma', 'Schriftgröße', 'Rozmiar czcionki'],
  'Barvy': ['Colours', 'Farby', 'Farben', 'Kolory'],
  'Běžný text': ['Body text', 'Bežný text', 'Fließtext', 'Zwykły tekst'],
  'Nadpisy sekcí': ['Section headings', 'Nadpisy sekcií', 'Abschnittsüberschriften', 'Nagłówki sekcji'],
  'Akcenty (linky, data)': ['Accents (lines, dates)', 'Akcenty (linky, dátumy)', 'Akzente (Linien, Daten)', 'Akcenty (linie, daty)'],
  'Panel (některé šablony)': ['Sidebar (some templates)', 'Panel (niektoré šablóny)', 'Seitenleiste (manche Vorlagen)', 'Panel (niektóre szablony)'],
  'Rozvržení': ['Layout', 'Rozloženie', 'Layout', 'Układ'],
  'Styl zobrazení dovedností': ['Skills display style', 'Štýl zobrazenia zručností', 'Darstellung der Fähigkeiten', 'Styl wyświetlania umiejętności'],
  'Grafický (Progress bary)': ['Graphic (Progress bars)', 'Grafický (Progress bary)', 'Grafisch (Fortschrittsbalken)', 'Graficzny (Paski postępu)'],
  'Bodový (Tečky 1-5)': ['Dots (1–5)', 'Bodový (Bodky 1–5)', 'Punkte (1–5)', 'Kropki (1–5)'],
  'Bubliny': ['Bubbles', 'Bubliny', 'Blasen', 'Bąbelki'],
  'Odrážkový seznam': ['Bulleted list', 'Odrážkový zoznam', 'Aufzählung', 'Lista punktowana'],
  'Mřížka (Dva sloupce)': ['Grid (Two columns)', 'Mriežka (Dva stĺpce)', 'Raster (Zwei Spalten)', 'Siatka (Dwie kolumny)'],
  'V jednom řádku (text)': ['Single line (text)', 'V jednom riadku (text)', 'In einer Zeile (Text)', 'W jednej linii (tekst)'],
  'Pozice postranního panelu': ['Sidebar position', 'Pozícia bočného panelu', 'Position der Seitenleiste', 'Położenie panelu bocznego'],
  'Vlevo': ['Left', 'Vľavo', 'Links', 'Po lewej'],
  'Vpravo': ['Right', 'Vpravo', 'Rechts', 'Po prawej'],

  // ---------- Osobní údaje ----------
  'Osobní údaje': ['Personal details', 'Osobné údaje', 'Persönliche Daten', 'Dane osobowe'],
  'Fotografie (volitelné)': ['Photo (optional)', 'Fotografia (voliteľné)', 'Foto (optional)', 'Zdjęcie (opcjonalnie)'],
  'Odstranit foto': ['Remove photo', 'Odstrániť fotku', 'Foto entfernen', 'Usuń zdjęcie'],
  'Nahrát fotografii': ['Upload photo', 'Nahrať fotografiu', 'Foto hochladen', 'Prześlij zdjęcie'],
  'Náhled': ['Preview', 'Náhľad', 'Vorschau', 'Podgląd'],
  'Tvar zobrazení': ['Shape', 'Tvar zobrazenia', 'Form', 'Kształt'],
  'Kruh': ['Circle', 'Kruh', 'Kreis', 'Koło'],
  'Čtverec (zaoblený)': ['Square (rounded)', 'Štvorec (zaoblený)', 'Quadrat (abgerundet)', 'Kwadrat (zaokrąglony)'],
  'Obdélník (portrét)': ['Rectangle (portrait)', 'Obdĺžnik (portrét)', 'Rechteck (Hochformat)', 'Prostokąt (portret)'],
  'Přiblížení (Zoom)': ['Zoom', 'Priblíženie (Zoom)', 'Zoom', 'Powiększenie (Zoom)'],
  'Horizontálně': ['Horizontal', 'Horizontálne', 'Horizontal', 'Poziomo'],
  'Vertikálně': ['Vertical', 'Vertikálne', 'Vertikal', 'Pionowo'],
  'Jméno': ['First name', 'Meno', 'Vorname', 'Imię'],
  'Příjmení': ['Last name', 'Priezvisko', 'Nachname', 'Nazwisko'],
  'Pracovní pozice': ['Job title', 'Pracovná pozícia', 'Berufsbezeichnung', 'Stanowisko'],
  'Email': ['Email', 'E-mail', 'E-Mail', 'E-mail'],
  'Telefon': ['Phone', 'Telefón', 'Telefon', 'Telefon'],
  'Adresa': ['Address', 'Adresa', 'Adresse', 'Adres'],
  'Vlastní odkazy': ['Custom links', 'Vlastné odkazy', 'Eigene Links', 'Własne linki'],
  'Přidat odkaz': ['Add link', 'Pridať odkaz', 'Link hinzufügen', 'Dodaj link'],
  'Zobrazený text': ['Display text', 'Zobrazený text', 'Angezeigter Text', 'Wyświetlany tekst'],
  'URL (odkaz)': ['URL (link)', 'URL (odkaz)', 'URL (Link)', 'URL (link)'],
  'Barva': ['Colour', 'Farba', 'Farbe', 'Kolor'],
  'např. GitHub': ['e.g. GitHub', 'napr. GitHub', 'z. B. GitHub', 'np. GitHub'],
  'např. github.com': ['e.g. github.com', 'napr. github.com', 'z. B. github.com', 'np. github.com'],
  'Shrnutí / Profil': ['Summary / Profile', 'Zhrnutie / Profil', 'Zusammenfassung / Profil', 'Podsumowanie / Profil'],

  // ---------- Zkušenosti, vzdělání, kurzy, dovednosti ----------
  'Pracovní zkušenosti': ['Work experience', 'Pracovné skúsenosti', 'Berufserfahrung', 'Doświadczenie zawodowe'],
  'Přidat zkušenost': ['Add experience', 'Pridať skúsenosť', 'Erfahrung hinzufügen', 'Dodaj doświadczenie'],
  'Pozice': ['Position', 'Pozícia', 'Position', 'Stanowisko'],
  'Společnost': ['Company', 'Spoločnosť', 'Unternehmen', 'Firma'],
  'Od': ['From', 'Od', 'Von', 'Od'],
  'Do': ['To', 'Do', 'Bis', 'Do'],
  'Popis činnosti': ['Description', 'Popis činnosti', 'Tätigkeitsbeschreibung', 'Opis obowiązków'],
  'Klíčové úkoly a úspěchy (odrážky)': ['Key tasks and achievements (bullets)', 'Kľúčové úlohy a úspechy (odrážky)', 'Wichtige Aufgaben und Erfolge (Aufzählung)', 'Kluczowe zadania i osiągnięcia (punkty)'],
  'Přidat položku': ['Add item', 'Pridať položku', 'Eintrag hinzufügen', 'Dodaj pozycję'],
  'Např. Vedení týmu 5 lidí...': ['E.g. Led a team of 5 people...', 'Napr. Vedenie tímu 5 ľudí...', 'Z. B. Leitung eines 5-köpfigen Teams...', 'Np. Kierowanie zespołem 5 osób...'],
  'Zatím žádné vložené položky. Pomocí tlačítka výše můžete přidat odrážky.': ['No items yet. Use the button above to add bullet points.', 'Zatiaľ žiadne položky. Tlačidlom vyššie môžete pridať odrážky.', 'Noch keine Einträge. Mit der Schaltfläche oben können Sie Aufzählungspunkte hinzufügen.', 'Brak pozycji. Przyciskiem powyżej możesz dodać punkty.'],
  'Přidat vzdělání': ['Add education', 'Pridať vzdelanie', 'Ausbildung hinzufügen', 'Dodaj wykształcenie'],
  'Titul / Obor': ['Degree / Field', 'Titul / Odbor', 'Abschluss / Fachrichtung', 'Tytuł / Kierunek'],
  'Škola / Instituce': ['School / Institution', 'Škola / Inštitúcia', 'Schule / Einrichtung', 'Szkoła / Instytucja'],
  'Další detaily / Popis (volitelné)': ['More details / Description (optional)', 'Ďalšie detaily / Popis (voliteľné)', 'Weitere Details / Beschreibung (optional)', 'Dodatkowe szczegóły / Opis (opcjonalnie)'],
  'Získané diplomy, kurzy, úspěchy': ['Diplomas, courses, achievements', 'Získané diplomy, kurzy, úspechy', 'Abschlüsse, Kurse, Erfolge', 'Dyplomy, kursy, osiągnięcia'],
  'Např. Diplom za 1. místo ve studentské soutěži...': ['E.g. 1st place in a student competition...', 'Napr. Diplom za 1. miesto v študentskej súťaži...', 'Z. B. 1. Platz in einem Studentenwettbewerb...', 'Np. 1. miejsce w konkursie studenckim...'],
  'Kurzy a Certifikáty': ['Courses and Certificates', 'Kurzy a certifikáty', 'Kurse und Zertifikate', 'Kursy i certyfikaty'],
  'Přidat kurz': ['Add course', 'Pridať kurz', 'Kurs hinzufügen', 'Dodaj kurs'],
  'Název kurzu / certifikátu': ['Course / certificate name', 'Názov kurzu / certifikátu', 'Name des Kurses / Zertifikats', 'Nazwa kursu / certyfikatu'],
  'Instituce (např. Udemy, Coursera)': ['Institution (e.g. Udemy, Coursera)', 'Inštitúcia (napr. Udemy, Coursera)', 'Einrichtung (z. B. Udemy, Coursera)', 'Instytucja (np. Udemy, Coursera)'],
  'Rok dokončení': ['Year completed', 'Rok ukončenia', 'Abschlussjahr', 'Rok ukończenia'],
  'Přidat dovednost': ['Add skill', 'Pridať zručnosť', 'Fähigkeit hinzufügen', 'Dodaj umiejętność'],
  'Např. React, Komunikace, Angličtina C1...': ['E.g. React, Communication, English C1...', 'Napr. React, Komunikácia, Angličtina C1...', 'Z. B. React, Kommunikation, Englisch C1...', 'Np. React, Komunikacja, Angielski C1...'],
  'S pomocí posuvníku můžete nastavit svou úroveň (zobrazí se jako graf).': ['Use the slider to set your level (shown as a chart).', 'Posuvníkom môžete nastaviť svoju úroveň (zobrazí sa ako graf).', 'Mit dem Schieberegler stellen Sie Ihr Niveau ein (wird als Grafik angezeigt).', 'Suwakiem ustawisz swój poziom (wyświetli się jako wykres).'],

  // ---------- Nadpisy v náhledu životopisu ----------
  'Kontakt': ['Contact', 'Kontakt', 'Kontakt', 'Kontakt'],
  'Profil': ['Profile', 'Profil', 'Profil', 'Profil'],
  'Profesní zkušenosti': ['Professional experience', 'Profesijné skúsenosti', 'Berufserfahrung', 'Doświadczenie zawodowe'],
  'Technické dovednosti': ['Technical skills', 'Technické zručnosti', 'Technische Fähigkeiten', 'Umiejętności techniczne'],
  'O mně': ['About me', 'O mne', 'Über mich', 'O mnie'],
  'Současnost': ['Present', 'Súčasnosť', 'Heute', 'Obecnie'],
  'Ořez strany {n} (Konec A4 stránky)': ['Page {n} cut (end of A4 page)', 'Orez strany {n} (koniec A4 strany)', 'Seitenumbruch {n} (Ende der A4-Seite)', 'Cięcie strony {n} (koniec strony A4)'],

  // ---------- Import ----------
  'Importovat životopis': ['Import CV', 'Importovať životopis', 'Lebenslauf importieren', 'Importuj CV'],
  'Zavřít': ['Close', 'Zavrieť', 'Schließen', 'Zamknij'],
  'Nahrajte hotový životopis v jakémkoli jazyce. Aplikace rozpozná jazyk a formát souboru a sama roztřídí údaje do sekcí (osobní údaje, zkušenosti, vzdělání, dovednosti, kurzy).': [
    'Upload an existing CV in any language. The app detects the language and file format and sorts the data into sections (personal details, experience, education, skills, courses).',
    'Nahrajte hotový životopis v akomkoľvek jazyku. Aplikácia rozpozná jazyk a formát súboru a sama roztriedi údaje do sekcií (osobné údaje, skúsenosti, vzdelanie, zručnosti, kurzy).',
    'Laden Sie einen fertigen Lebenslauf in beliebiger Sprache hoch. Die App erkennt Sprache und Dateiformat und ordnet die Daten den Abschnitten zu (Persönliches, Erfahrung, Ausbildung, Fähigkeiten, Kurse).',
    'Prześlij gotowe CV w dowolnym języku. Aplikacja rozpozna język i format pliku i sama przypisze dane do sekcji (dane osobowe, doświadczenie, wykształcenie, umiejętności, kursy).',
  ],
  'Přetáhněte soubor sem, nebo klikněte': ['Drag a file here, or click', 'Pretiahnite súbor sem alebo kliknite', 'Datei hierher ziehen oder klicken', 'Przeciągnij plik tutaj lub kliknij'],
  'PDF, Word (.docx), text (.txt) nebo JSON z této aplikace': ['PDF, Word (.docx), text (.txt) or JSON from this app', 'PDF, Word (.docx), text (.txt) alebo JSON z tejto aplikácie', 'PDF, Word (.docx), Text (.txt) oder JSON aus dieser App', 'PDF, Word (.docx), tekst (.txt) lub JSON z tej aplikacji'],
  'Přesnější rozpoznání pomocí AI (Claude)': ['More accurate recognition with AI (Claude)', 'Presnejšie rozpoznanie pomocou AI (Claude)', 'Genauere Erkennung mit KI (Claude)', 'Dokładniejsze rozpoznawanie z AI (Claude)'],
  'Zvládne jakékoli rozložení i naskenované PDF. Potřebuje internet a vlastní API klíč; jedno rozpoznání stojí zhruba korunu. Bez AI běží rozpoznání offline přímo v počítači.': [
    'Handles any layout and scanned PDFs. Needs internet and your own API key; one recognition costs a few cents. Without AI, recognition runs offline on your computer.',
    'Zvládne akékoľvek rozloženie aj naskenované PDF. Potrebuje internet a vlastný API kľúč; jedno rozpoznanie stojí pár centov. Bez AI beží rozpoznanie offline priamo v počítači.',
    'Bewältigt jedes Layout und gescannte PDFs. Benötigt Internet und einen eigenen API-Schlüssel; eine Erkennung kostet ein paar Cent. Ohne KI läuft die Erkennung offline auf Ihrem Computer.',
    'Radzi sobie z każdym układem i zeskanowanymi PDF. Wymaga internetu i własnego klucza API; jedno rozpoznanie kosztuje kilka groszy. Bez AI rozpoznawanie działa offline na komputerze.',
  ],
  'Anthropic API klíč (sk-ant-…)': ['Anthropic API key (sk-ant-…)', 'Anthropic API kľúč (sk-ant-…)', 'Anthropic-API-Schlüssel (sk-ant-…)', 'Klucz API Anthropic (sk-ant-…)'],
  'Klíč vytvoříte v Claude Console na platform.claude.com. Uloží se jen v tomto počítači. Obsah životopisu se při rozpoznání odešle společnosti Anthropic.': [
    'Create the key in the Claude Console at platform.claude.com. It is stored only on this computer. The CV content is sent to Anthropic for recognition.',
    'Kľúč vytvoríte v Claude Console na platform.claude.com. Uloží sa len v tomto počítači. Obsah životopisu sa pri rozpoznaní odošle spoločnosti Anthropic.',
    'Den Schlüssel erstellen Sie in der Claude Console auf platform.claude.com. Er wird nur auf diesem Computer gespeichert. Der Inhalt des Lebenslaufs wird zur Erkennung an Anthropic gesendet.',
    'Klucz utworzysz w Claude Console na platform.claude.com. Jest zapisywany tylko na tym komputerze. Treść CV zostanie wysłana do Anthropic w celu rozpoznania.',
  ],
  'Bez API klíče se použije offline rozpoznání.': ['Without an API key, offline recognition is used.', 'Bez API kľúča sa použije offline rozpoznanie.', 'Ohne API-Schlüssel wird die Offline-Erkennung verwendet.', 'Bez klucza API zostanie użyte rozpoznawanie offline.'],
  'Claude čte životopis a třídí údaje…': ['Claude is reading the CV and sorting the data…', 'Claude číta životopis a triedi údaje…', 'Claude liest den Lebenslauf und ordnet die Daten…', 'Claude czyta CV i porządkuje dane…'],
  'Čtu soubor a třídím údaje…': ['Reading the file and sorting the data…', 'Čítam súbor a triedim údaje…', 'Datei wird gelesen und Daten werden geordnet…', 'Czytam plik i porządkuję dane…'],
  'Import se nepovedl': ['Import failed', 'Import zlyhal', 'Import fehlgeschlagen', 'Import nie powiódł się'],
  'Zkusit jiný soubor': ['Try another file', 'Skúsiť iný súbor', 'Andere Datei versuchen', 'Spróbuj inny plik'],
  'Hotovo, zkontrolujte, co se našlo': ['Done – check what was found', 'Hotovo, skontrolujte, čo sa našlo', 'Fertig – prüfen Sie, was gefunden wurde', 'Gotowe – sprawdź, co znaleziono'],
  'Formát souboru': ['File format', 'Formát súboru', 'Dateiformat', 'Format pliku'],
  'Jazyk životopisu': ['CV language', 'Jazyk životopisu', 'Sprache des Lebenslaufs', 'Język CV'],
  'Způsob rozpoznání': ['Recognition method', 'Spôsob rozpoznania', 'Erkennungsmethode', 'Metoda rozpoznania'],
  'AI (Claude)': ['AI (Claude)', 'AI (Claude)', 'KI (Claude)', 'AI (Claude)'],
  'Uložená data': ['Saved data', 'Uložené dáta', 'Gespeicherte Daten', 'Zapisane dane'],
  'Offline': ['Offline', 'Offline', 'Offline', 'Offline'],
  'E-mail / telefon': ['Email / phone', 'E-mail / telefón', 'E-Mail / Telefon', 'E-mail / telefon'],
  'Odkazy': ['Links', 'Odkazy', 'Links', 'Linki'],
  'Dovednosti a jazyky': ['Skills and languages', 'Zručnosti a jazyky', 'Fähigkeiten und Sprachen', 'Umiejętności i języki'],
  'Současné údaje životopisu se nahradí, nastavený vzhled zůstane. Všechno pak můžete upravit ve formuláři.': [
    'The current CV data will be replaced; the design stays. You can edit everything in the form afterwards.',
    'Súčasné údaje životopisu sa nahradia, nastavený vzhľad zostane. Všetko potom môžete upraviť vo formulári.',
    'Die aktuellen Daten werden ersetzt, das Design bleibt. Anschließend können Sie alles im Formular bearbeiten.',
    'Obecne dane CV zostaną zastąpione, wygląd zostanie. Wszystko możesz potem edytować w formularzu.',
  ],
  'Jiný soubor': ['Another file', 'Iný súbor', 'Andere Datei', 'Inny plik'],
  'Použít údaje': ['Use data', 'Použiť údaje', 'Daten übernehmen', 'Użyj danych'],
  'JSON z této aplikace': ['JSON from this app', 'JSON z tejto aplikácie', 'JSON aus dieser App', 'JSON z tej aplikacji'],
  'Text (.txt)': ['Text (.txt)', 'Text (.txt)', 'Text (.txt)', 'Tekst (.txt)'],

  // Názvy jazyků (rozpoznaný jazyk CV)
  'Čeština': ['Czech', 'Čeština', 'Tschechisch', 'Czeski'],
  'Slovenština': ['Slovak', 'Slovenčina', 'Slowakisch', 'Słowacki'],
  'Angličtina': ['English', 'Angličtina', 'Englisch', 'Angielski'],
  'Němčina': ['German', 'Nemčina', 'Deutsch', 'Niemiecki'],
  'Polština': ['Polish', 'Poľština', 'Polnisch', 'Polski'],
  'Francouzština': ['French', 'Francúzština', 'Französisch', 'Francuski'],
  'Španělština': ['Spanish', 'Španielčina', 'Spanisch', 'Hiszpański'],
  'Italština': ['Italian', 'Taliančina', 'Italienisch', 'Włoski'],

  // Chyby a upozornění importu
  'Starý formát Wordu (.doc) není podporovaný. Uložte prosím soubor ve Wordu jako .docx nebo PDF.': ['The old Word format (.doc) is not supported. Please save the file in Word as .docx or PDF.', 'Starý formát Wordu (.doc) nie je podporovaný. Uložte súbor vo Worde ako .docx alebo PDF.', 'Das alte Word-Format (.doc) wird nicht unterstützt. Bitte speichern Sie die Datei in Word als .docx oder PDF.', 'Stary format Worda (.doc) nie jest obsługiwany. Zapisz plik w Wordzie jako .docx lub PDF.'],
  'Nepodporovaný formát souboru. Nahrajte prosím PDF, Word (.docx), text (.txt) nebo JSON.': ['Unsupported file format. Please upload a PDF, Word (.docx), text (.txt) or JSON file.', 'Nepodporovaný formát súboru. Nahrajte PDF, Word (.docx), text (.txt) alebo JSON.', 'Nicht unterstütztes Dateiformat. Bitte laden Sie PDF, Word (.docx), Text (.txt) oder JSON hoch.', 'Nieobsługiwany format pliku. Prześlij PDF, Word (.docx), tekst (.txt) lub JSON.'],
  'Soubor JSON se nepodařilo přečíst. Ujistěte se, že jde o soubor uložený touto aplikací.': ['The JSON file could not be read. Make sure it was saved by this app.', 'Súbor JSON sa nepodarilo prečítať. Uistite sa, že ide o súbor uložený touto aplikáciou.', 'Die JSON-Datei konnte nicht gelesen werden. Stellen Sie sicher, dass sie von dieser App gespeichert wurde.', 'Nie udało się odczytać pliku JSON. Upewnij się, że został zapisany przez tę aplikację.'],
  'V PDF není žádný text – nejspíš jde o naskenovaný obrázek. Zapněte rozpoznání pomocí AI, které umí číst i skeny.': ['The PDF contains no text – it is probably a scanned image. Turn on AI recognition, which can read scans.', 'V PDF nie je žiadny text – asi ide o naskenovaný obrázok. Zapnite rozpoznanie pomocou AI, ktoré vie čítať aj skeny.', 'Die PDF enthält keinen Text – vermutlich ein gescanntes Bild. Aktivieren Sie die KI-Erkennung, die auch Scans lesen kann.', 'PDF nie zawiera tekstu – to prawdopodobnie skan. Włącz rozpoznawanie AI, które potrafi czytać skany.'],
  'Soubor neobsahuje žádný text.': ['The file contains no text.', 'Súbor neobsahuje žiadny text.', 'Die Datei enthält keinen Text.', 'Plik nie zawiera tekstu.'],
  'V dokumentu se nenašly žádné nadpisy sekcí, takže se podařilo převzít jen kontaktní údaje. Pro přesnější výsledek zkuste rozpoznání pomocí AI.': ['No section headings were found in the document, so only contact details were taken. For a better result, try AI recognition.', 'V dokumente sa nenašli žiadne nadpisy sekcií, takže sa podarilo prevziať len kontaktné údaje. Pre presnejší výsledok skúste rozpoznanie pomocou AI.', 'Im Dokument wurden keine Abschnittsüberschriften gefunden, daher wurden nur Kontaktdaten übernommen. Für ein genaueres Ergebnis versuchen Sie die KI-Erkennung.', 'W dokumencie nie znaleziono nagłówków sekcji, więc przejęto tylko dane kontaktowe. Aby uzyskać lepszy wynik, spróbuj rozpoznawania AI.'],
  'AI rozpoznání se nepovedlo. Použilo se offline rozpoznání.': ['AI recognition failed. Offline recognition was used instead.', 'AI rozpoznanie zlyhalo. Použilo sa offline rozpoznanie.', 'Die KI-Erkennung ist fehlgeschlagen. Es wurde die Offline-Erkennung verwendet.', 'Rozpoznawanie AI nie powiodło się. Użyto rozpoznawania offline.'],
  'API klíč je neplatný. Zkontrolujte ho prosím.': ['The API key is invalid. Please check it.', 'API kľúč je neplatný. Skontrolujte ho prosím.', 'Der API-Schlüssel ist ungültig. Bitte prüfen Sie ihn.', 'Klucz API jest nieprawidłowy. Sprawdź go.'],
  'Tento API klíč nemá oprávnění k modelu Claude.': ['This API key has no access to the Claude model.', 'Tento API kľúč nemá oprávnenie k modelu Claude.', 'Dieser API-Schlüssel hat keinen Zugriff auf das Claude-Modell.', 'Ten klucz API nie ma dostępu do modelu Claude.'],
  'Na účtu Claude Console nejsou kredity. Dobijte je v sekci Billing.': ['There are no credits on the Claude Console account. Top up under Billing.', 'Na účte Claude Console nie sú kredity. Dobite ich v sekcii Billing.', 'Im Claude-Console-Konto ist kein Guthaben. Laden Sie es unter Billing auf.', 'Na koncie Claude Console nie ma kredytów. Doładuj je w sekcji Billing.'],
  'Příliš mnoho požadavků na Claude API. Zkuste to za chvíli znovu.': ['Too many requests to the Claude API. Try again in a moment.', 'Príliš veľa požiadaviek na Claude API. Skúste to o chvíľu znova.', 'Zu viele Anfragen an die Claude API. Versuchen Sie es gleich noch einmal.', 'Zbyt wiele żądań do Claude API. Spróbuj ponownie za chwilę.'],
  'Nepodařilo se spojit s Claude API. Zkontrolujte připojení k internetu.': ['Could not connect to the Claude API. Check your internet connection.', 'Nepodarilo sa spojiť s Claude API. Skontrolujte pripojenie k internetu.', 'Keine Verbindung zur Claude API. Prüfen Sie Ihre Internetverbindung.', 'Nie udało się połączyć z Claude API. Sprawdź połączenie z internetem.'],
  'Claude odmítl tento dokument zpracovat.': ['Claude declined to process this document.', 'Claude odmietol tento dokument spracovať.', 'Claude hat die Verarbeitung dieses Dokuments abgelehnt.', 'Claude odmówił przetworzenia tego dokumentu.'],
  'Životopis je pro rozpoznání příliš dlouhý.': ['The CV is too long to recognise.', 'Životopis je na rozpoznanie príliš dlhý.', 'Der Lebenslauf ist für die Erkennung zu lang.', 'CV jest zbyt długie do rozpoznania.'],
  'Odpověď AI se nepodařilo přečíst.': ['The AI response could not be read.', 'Odpoveď AI sa nepodarilo prečítať.', 'Die KI-Antwort konnte nicht gelesen werden.', 'Nie udało się odczytać odpowiedzi AI.'],
};

/** Vrátí překladovou funkci t(text, params) pro daný jazyk. */
export const makeT = (lang) => {
  const idx = ORDER.indexOf(lang === 'us' ? 'en' : lang);
  const extra = EXTRA[lang];
  const jobsIdx = JOBS_ORDER.indexOf(lang === 'us' ? 'en' : lang);
  return (text, params) => {
    let out = text;
    if (jobsIdx >= 0 && JOBS[text]) out = JOBS[text][jobsIdx];
    else if (extra && extra[text]) out = extra[text];
    else if (idx >= 0 && DICT[text] && DICT[text][idx]) out = DICT[text][idx];
    if (lang === 'us' && out !== text) out = toUS(out);
    if (params) Object.entries(params).forEach(([k, v]) => { out = out.replace(`{${k}}`, v); });
    return out;
  };
};

// Slova pro „probíhá dodnes“ ve všech podporovaných jazycích (pro překlad data konce)
const PRESENT_VARIANTS = new Set(['současnost', 'soucasnost', 'present', 'súčasnosť', 'sucasnost', 'heute', 'obecnie', 'dosud', 'now', 'today', 'doteraz', 'aktuell', 'actualidad', 'presente', 'oggi', 'aujourd’hui', "aujourd'hui"]);
export const isPresent = (value) => PRESENT_VARIANTS.has((value || '').trim().toLowerCase());
