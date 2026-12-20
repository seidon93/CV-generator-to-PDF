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
- **Uložení a načtení dat**: celý životopis jde uložit do souboru JSON a později ho načíst a pokračovat v úpravách.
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
4. Tlačítkem **Uložit JSON** si data stáhnete do souboru, tlačítkem **Nahrát JSON** je načtete zpět. Hodí se to jako záloha nebo pro přenos na jiný počítač, protože automatické ukládání platí jen pro daný prohlížeč nebo aplikaci.

## Testy

```bash
npm test
```

## Struktura projektu

```
CV generator/
├── main.js            # vstupní bod Electronu (desktopové okno)
├── src/App.js         # celá aplikace: formulář, šablony, export PDF
├── public/            # HTML šablona a ikony
├── assets/icon.ico    # ikona aplikace pro instalátor
└── package.json
```

## Technologie

- [React](https://react.dev/) (Create React App)
- [Tailwind CSS](https://tailwindcss.com/)
- [lucide-react](https://lucide.dev/) (ikony)
- [html2pdf.js](https://github.com/eKoopmans/html2pdf.js) (generování PDF)
- [Electron](https://www.electronjs.org/) a [electron-builder](https://www.electron.build/)
