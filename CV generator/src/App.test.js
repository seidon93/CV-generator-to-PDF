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
