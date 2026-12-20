# CV Generator to PDF

Desktopová a webová aplikace pro tvorbu profesionálního životopisu. Vyplníte údaje ve formuláři, vyberete šablonu a vzhled, průběžně vidíte náhled a hotový životopis jedním kliknutím stáhnete jako PDF ve formátu A4.

Postaveno na **React 19**, **Tailwind CSS** a **Electron** (desktopová verze pro Windows, macOS i Linux).

## Funkce

- **Živý náhled**: každá změna ve formuláři se hned projeví v náhledu životopisu.
- **8 šablon**: Moderní, Klasická, Minimalistická, Elegantní, Kreativní, S ikonami, Technická a Kreativní s ikonami.
- **Vodítka stránek**: v náhledu je vidět, kde bude v PDF konec stránky.
- **Sekce životopisu**:
  - osobní údaje, profesní titul a profil,
  - fotografie (kruh, čtverec nebo obdélník, s nastavitelnou pozicí a přiblížením),
  - vlastní odkazy (LinkedIn, GitHub, portfolio…) s vlastní barvou,
  - pracovní zkušenosti, vzdělání, kurzy a certifikáty, dovednosti.
- **Úprava vzhledu**:
  - typ a velikost písma, tučné a kurzíva zvlášť pro nadpisy a text,
  - barvy textu, nadpisů, akcentů a postranního panelu,
  - 6 stylů zobrazení dovedností (progress bary, tečky 1–5, bubliny, seznam, mřížka, řádek),
  - postranní panel vlevo, nebo vpravo.
- **Export do PDF**: vícestránkový A4 dokument, který se nedělí uprostřed položek. Soubor se jmenuje `Prijmeni_CV.pdf`.
- **Automatické ukládání**: rozpracovaný životopis i zvolená šablona se průběžně ukládají, takže po zavření a znovuotevření aplikace nic nezmizí.
- **Nový životopis**: tlačítko **Nový** vyprázdní údaje a ponechá nastavený vzhled.
- **Import hotového životopisu**: nahrajete CV jako PDF, Word (.docx) nebo text (.txt) v jakémkoli jazyce. Aplikace pozná formát souboru i jazyk a sama roztřídí údaje do sekcí (osobní údaje, odkazy, profil, zkušenosti, vzdělání, dovednosti a jazyky, kurzy). Před použitím ukáže přehled, co našla.
  - **Offline** (výchozí): rozpozná nadpisy sekcí v češtině, slovenštině, angličtině, němčině, polštině, francouzštině, španělštině a italštině, data v různých formátech (`05/2020`, `květen 2020`, `Jan 2021 – Present`, `seit 04/2020`…) a úrovně dovedností (`C1`, `80 %`, `pokročilý`, `fluent`…). Nic se neodesílá mimo počítač.
  - Toleruje chybějící diakritiku a běžné překlepy (`Pracovni zkusenosit`, `EXPERIANCE`, `Febuary`, `soucastnost`), ozdobné oddělovače (`-----`, `=====`), poznámky v nadpisech (`PROJECTS (OPTIONAL)`) i vyplňovací šablony s hranatými závorkami.
  - **AI (Claude)**: volitelně přes vlastní Anthropic API klíč. Zvládne jakékoli rozložení i naskenované PDF. Obsah CV se při tom odešle společnosti Anthropic. Když AI selže, použije se offline rozpoznání.
- **Jazyk aplikace**: v horní liště je přepínač s vlaječkami (🇨🇿 CZ, 🇬🇧 GB, 🇺🇸 US, 🇸🇰 SK, 🇩🇪 DE, 🇵🇱 PL, 🇪🇸 ES, 🇮🇹 IT, 🇫🇷 FR). Podle zvoleného jazyka se přeloží celé rozhraní i nadpisy v náhledu a v PDF (např. *Adresa* → *Address*, *Současnost* → *Present*). Volba se zapamatuje.
- **Uložení a načtení dat**: celý životopis jde uložit do souboru JSON a později ho načíst přes **Importovat** a pokračovat v úpravách.
- **Funguje offline**: export do PDF nepotřebuje připojení k internetu.

## Spuštění

Potřebujete [Node.js](https://nodejs.org/) (doporučena verze 18 nebo novější).

```bash
cd "CV generator"
npm install
```

### Webová verze (vývoj)

```bash
npm start
```

Aplikace se otevře na [http://localhost:3000](http://localhost:3000).

### Desktopová verze (vývoj)

```bash
npm run electron-dev
```

Spustí vývojový server a otevře ho v okně Electronu. Změny v kódu se projeví hned.

### Desktopová verze ze sestavené aplikace

```bash
npm run build
npx electron .
```

### Instalační balíček

```bash
npm run electron-build
```

Výsledek najdete ve složce `CV generator/dist` (na Windows instalátor NSIS).

## Jak aplikaci používat

1. V levém panelu postupně vyplňte záložky (osobní údaje, zkušenosti, vzdělání, kurzy, dovednosti).
2. V horní liště vyberte šablonu. V záložce **Vzhled** nastavte písmo, barvy a rozvržení.
3. Kliknutím na **Stáhnout PDF** životopis vygenerujete.
4. Tlačítkem **Uložit JSON** si data stáhnete do souboru, tlačítkem **Importovat** je načtete zpět. Hodí se to jako záloha nebo pro přenos na jiný počítač, protože automatické ukládání platí jen pro daný prohlížeč nebo aplikaci.

### Import hotového životopisu

1. Klikněte na **Importovat** a přetáhněte do okna soubor (PDF, .docx, .txt nebo JSON).
2. Pokud chcete přesnější rozpoznání, zaškrtněte **Přesnější rozpoznání pomocí AI** a vložte svůj API klíč z [Claude Console](https://platform.claude.com/). Klíč se uloží jen v daném počítači.
3. Zkontrolujte přehled (formát, jazyk, počet nalezených položek) a klikněte na **Použít údaje**. Současné údaje se nahradí, vzhled zůstane.

Starý formát Wordu `.doc` podporovaný není, uložte ho jako `.docx` nebo PDF. Offline rozpoznání čte jen PDF s textem; naskenované PDF zvládne režim s AI.

## Testy

```bash
npm test
```

## Struktura projektu

```
CV generator/
├── main.js            # vstupní bod Electronu (desktopové okno)
├── src/App.js         # celá aplikace: formulář, šablony, export PDF
├── src/i18n.js        # překlady rozhraní (CZ, EN-GB, EN-US, SK, DE, PL)
├── src/i18n-extra.js  # překlady do ES, IT, FR
├── src/LanguageSwitcher.js  # přepínač jazyka s vlaječkami
├── src/import/        # import CV: čtení souborů, rozpoznání jazyka a sekcí, AI režim, importní okno
├── public/            # HTML šablona a ikony
├── assets/icon.ico    # ikona aplikace pro instalátor
└── package.json
```

## Technologie

- [React](https://react.dev/) (Create React App)
- [Tailwind CSS](https://tailwindcss.com/)
- [lucide-react](https://lucide.dev/) (ikony)
- [html2pdf.js](https://github.com/eKoopmans/html2pdf.js) (generování PDF)
- [pdf.js](https://mozilla.github.io/pdf.js/) a [mammoth](https://github.com/mwilliamson/mammoth.js) (čtení PDF a Wordu při importu)
- [Anthropic SDK](https://github.com/anthropics/anthropic-sdk-typescript) (volitelné rozpoznání pomocí Claude)
- [Electron](https://www.electronjs.org/) a [electron-builder](https://www.electron.build/)
