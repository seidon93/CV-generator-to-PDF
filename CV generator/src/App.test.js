import { render, screen, fireEvent, act } from '@testing-library/react';
import App from './App';

beforeEach(() => {
  localStorage.clear();
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

test('zobrazí hlavičku a tlačítko pro stažení PDF', () => {
  render(<App />);
  expect(screen.getByText('CV Generátor')).toBeInTheDocument();
  expect(screen.getByText('Stáhnout PDF')).toBeInTheDocument();
});

test('úpravy se automaticky ukládají do prohlížeče', () => {
  render(<App />);
  const input = screen.getByDisplayValue('Jan');
  fireEvent.change(input, { target: { value: 'Petr' } });
  act(() => { jest.advanceTimersByTime(500); });
  const saved = JSON.parse(localStorage.getItem('cv-generator-data'));
  expect(saved.personal.firstName).toBe('Petr');
});

test('po znovuotevření se načtou uložená data', () => {
  localStorage.setItem('cv-generator-data', JSON.stringify({ personal: { firstName: 'Eva' } }));
  render(<App />);
  expect(screen.getByDisplayValue('Eva')).toBeInTheDocument();
});

test('tlačítko Nový vyprázdní životopis', () => {
  window.confirm = jest.fn(() => true);
  render(<App />);
  fireEvent.click(screen.getByText('Nový'));
  expect(screen.queryByDisplayValue('Jan')).not.toBeInTheDocument();
});

test('import textového životopisu vyplní sekce', async () => {
  jest.useRealTimers();
  render(<App />);
  fireEvent.click(screen.getByText('Importovat'));
  const cv = 'Eva Malá\nGrafička\neva@mala.cz\n\nPracovní zkušenosti\nGrafička\nStudio Lux s.r.o.\n2019 – současnost\n\nDovednosti\nFigma, Photoshop';
  const file = new File([cv], 'cv.txt', { type: 'text/plain' });
  fireEvent.change(screen.getByTestId('import-file-input'), { target: { files: [file] } });
  fireEvent.click(await screen.findByText('Použít údaje'));
  expect(screen.getByDisplayValue('Eva')).toBeInTheDocument();
  expect(screen.getByDisplayValue('Malá')).toBeInTheDocument();
  expect(screen.queryByDisplayValue('Jan')).not.toBeInTheDocument();
});

test('přepnutí jazyka přeloží aplikaci a zapamatuje se', () => {
  localStorage.clear();
  render(<App />);
  expect(screen.getAllByText('Adresa').length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole('button', { name: /Jazyk aplikace/ }));
  fireEvent.click(screen.getByRole('option', { name: /English \(UK\)/ }));
  expect(screen.getAllByText('Address').length).toBeGreaterThan(0);
  expect(screen.queryByText('Adresa')).toBeNull();
  expect(screen.getAllByText(/Present/).length).toBeGreaterThan(0);
  expect(localStorage.getItem('cv-generator-ui-lang')).toBe('en');
  expect(document.documentElement.lang).toBe('en');
});

test('každý jazyk má všechny překlady', () => {
  const { makeT } = require('./i18n');
  const extra = require('./i18n-extra');
  const keys = Object.keys(extra.ES);
  ['IT', 'FR'].forEach((l) => expect(Object.keys(extra[l]).sort()).toEqual([...keys].sort()));
  // Angličtina, němčina a polština musí mít překlad u každého textu, který se v nich liší
  ['en', 'de', 'pl'].forEach((code) => {
    const t = makeT(code);
    const missing = keys.filter((k) => t(k) === k && /[ěščřžýáíéůú]/i.test(k));
    expect({ code, missing }).toEqual({ code, missing: [] });
  });
  expect(makeT('us')('Barvy')).toBe('Colors');
  expect(makeT('us')('Importovat životopis')).toBe('Import resume');
  expect(makeT('es')('Adresa')).toBe('Dirección');
  expect(makeT('fr')('Současnost')).toBe('Aujourd’hui');
});

test('přizpůsobení inzerátu ukáže známky, změní životopis a jde vrátit', async () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /Přizpůsobit/ }));
  fireEvent.change(screen.getByLabelText('Nebo vložte text inzerátu'), {
    target: { value: `Hledáme vývojáře. Požadujeme React, Docker a Kotlin. ${'Nabízíme zázemí. '.repeat(20)}` },
  });
  fireEvent.click(screen.getByRole('button', { name: /Porovnat/ }));
  await screen.findByTestId('score-pair');
  fireEvent.click(screen.getByRole('checkbox', { name: 'Kotlin' }));
  fireEvent.click(screen.getByRole('button', { name: 'Použít úpravy' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getAllByText('Kotlin').length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole('button', { name: 'Vrátit původní' }));
  expect(screen.queryByText('Kotlin')).toBeNull();
});
