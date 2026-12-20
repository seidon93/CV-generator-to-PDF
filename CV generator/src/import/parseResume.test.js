import { parseResumeText, parseDateLine, detectHeading } from './parseResume';
import { detectLanguage } from './languages';

const CZECH_CV = `ŽIVOTOPIS
Petra Svobodová
Projektová manažerka
petra.svobodova@seznam.cz | +420 777 123 456 | Brno, 602 00
linkedin.com/in/petrasvobodova

Profil
Zkušená projektová manažerka s více než 8 lety praxe v řízení IT projektů a vedení týmů.

Pracovní zkušenosti
Senior projektová manažerka
Alza.cz a.s.
03/2019 – současnost
• Řízení portfolia 12 projektů s rozpočtem 40 mil. Kč
• Zavedení agilní metodiky Scrum
Odpovídám za plánování a komunikaci se zákazníky.
Projektová koordinátorka
Kiwi.com s.r.o.
2016 – 2019
• Koordinace týmu 6 lidí

Vzdělání
Masarykova univerzita
Ing., Informatika
2011 – 2016

Dovednosti
MS Project, Jira (pokročilý), Scrum, Confluence

Jazyky
Angličtina – C1
Němčina – B1

Kurzy a certifikáty
PRINCE2 Foundation
AXELOS, 2018
• Professional Scrum Master I – Scrum.org (2020)

Zájmy
Běh, cestování`;

const ENGLISH_CV = `JOHN SMITH
Software Engineer
john.smith@gmail.com • (555) 123-4567 • Seattle, WA
github.com/jsmith

SUMMARY
Backend engineer focused on distributed systems and developer tooling.

WORK EXPERIENCE
Jan 2021 - Present
Staff Engineer | Stripe
- Led migration of payment ledger to event sourcing
May 2017 - Dec 2020
Software Engineer at Amazon
- Built internal deployment tooling used by 300 teams

EDUCATION
2013 - 2017
University of Washington
B.Sc. Computer Science

SKILLS
Go (90%), Python, Kubernetes, PostgreSQL

CERTIFICATIONS
AWS Solutions Architect – Amazon Web Services – 2019`;

const GERMAN_CV = `Lebenslauf
Anna Müller
Marketing Managerin
anna.mueller@web.de
Tel.: 0171 2345678

Berufserfahrung
seit 04/2020 Marketing Managerin, Siemens AG
Verantwortlich für die Kampagnenplanung und die Betreuung der Kunden.

Ausbildung
10/2014 – 09/2019 Ludwig-Maximilians-Universität München, Master BWL

Sprachkenntnisse
Deutsch: Muttersprache
Englisch: fließend`;

test('rozpozná nadpisy v různých jazycích', () => {
  expect(detectHeading('Pracovní zkušenosti')).toBe('experience');
  expect(detectHeading('WORK EXPERIENCE')).toBe('experience');
  expect(detectHeading('Berufserfahrung:')).toBe('experience');
  expect(detectHeading('Kurzy a certifikáty')).toBe('courses');
  expect(detectHeading('E D U C A T I O N')).toBe('education');
  expect(detectHeading('Jan Novák')).toBeNull();
});

test('rozpozná období v různých formátech', () => {
  expect(parseDateLine('03/2019 – současnost')).toMatchObject({ start: '2019-03', end: 'Současnost' });
  expect(parseDateLine('Jan 2021 - Present')).toMatchObject({ start: '2021-01', end: 'Současnost' });
  expect(parseDateLine('2016 – 2019')).toMatchObject({ start: '2016', end: '2019' });
  expect(parseDateLine('květen 2017 – prosinec 2020')).toMatchObject({ start: '2017-05', end: '2020-12' });
  expect(parseDateLine('seit 04/2020 Marketing Managerin, Siemens AG')).toMatchObject({ start: '2020-04', end: 'Současnost', rest: 'Marketing Managerin, Siemens AG' });
  expect(parseDateLine('• Řízení 12 projektů v roce 2020')).toBeNull();
});

test('rozpozná jazyk textu', () => {
  expect(detectLanguage(CZECH_CV)).toBe('cs');
  expect(detectLanguage(ENGLISH_CV)).toBe('en');
  expect(detectLanguage(GERMAN_CV)).toBe('de');
});

test('český životopis: roztřídí všechny sekce', () => {
  const { data, language } = parseResumeText(CZECH_CV);
  expect(language).toBe('cs');
  expect(data.personal).toMatchObject({
    firstName: 'Petra', lastName: 'Svobodová', title: 'Projektová manažerka',
    email: 'petra.svobodova@seznam.cz', phone: '+420 777 123 456', address: 'Brno, 602 00',
  });
  expect(data.personal.summary).toMatch(/^Zkušená projektová manažerka/);
  expect(data.customLinks).toEqual([expect.objectContaining({ label: 'LinkedIn', url: 'linkedin.com/in/petrasvobodova' })]);

  expect(data.experience).toHaveLength(2);
  expect(data.experience[0]).toMatchObject({ title: 'Senior projektová manažerka', company: 'Alza.cz a.s.', startDate: '2019-03', endDate: 'Současnost' });
  expect(data.experience[0].achievements.map((a) => a.name)).toEqual(['Řízení portfolia 12 projektů s rozpočtem 40 mil. Kč', 'Zavedení agilní metodiky Scrum']);
  expect(data.experience[0].description).toMatch(/plánování/);
  expect(data.experience[1]).toMatchObject({ title: 'Projektová koordinátorka', company: 'Kiwi.com s.r.o.', startDate: '2016', endDate: '2019' });

  expect(data.education).toEqual([expect.objectContaining({ degree: 'Ing., Informatika', school: 'Masarykova univerzita', startDate: '2011', endDate: '2016' })]);

  const skills = Object.fromEntries(data.skills.map((s) => [s.name, s.level]));
  expect(skills).toMatchObject({ 'MS Project': 70, Jira: 80, Scrum: 70, Confluence: 70, Angličtina: 85, Němčina: 55 });

  expect(data.courses).toEqual([
    expect.objectContaining({ name: 'PRINCE2 Foundation', institution: 'AXELOS', year: '2018' }),
    expect.objectContaining({ name: 'Professional Scrum Master I', institution: 'Scrum.org', year: '2020' }),
  ]);
});

test('anglický životopis s datem před pozicí', () => {
  const { data, language } = parseResumeText(ENGLISH_CV);
  expect(language).toBe('en');
  expect(data.personal).toMatchObject({ firstName: 'John', lastName: 'Smith', title: 'Software Engineer', email: 'john.smith@gmail.com', phone: '(555) 123-4567' });
  expect(data.customLinks[0]).toMatchObject({ label: 'GitHub' });
  expect(data.experience).toHaveLength(2);
  expect(data.experience[0]).toMatchObject({ title: 'Staff Engineer', company: 'Stripe', startDate: '2021-01', endDate: 'Současnost' });
  expect(data.experience[1]).toMatchObject({ title: 'Software Engineer', company: 'Amazon', startDate: '2017-05', endDate: '2020-12' });
  expect(data.education[0]).toMatchObject({ degree: 'B.Sc. Computer Science', school: 'University of Washington', startDate: '2013', endDate: '2017' });
  expect(data.skills.map((s) => s.name)).toEqual(['Go', 'Python', 'Kubernetes', 'PostgreSQL']);
  expect(data.skills[0].level).toBe(90);
  expect(data.courses[0]).toMatchObject({ name: 'AWS Solutions Architect', institution: 'Amazon Web Services', year: '2019' });
});

test('německý životopis s datem a pozicí na jednom řádku', () => {
  const { data, language } = parseResumeText(GERMAN_CV);
  expect(language).toBe('de');
  expect(data.personal).toMatchObject({ firstName: 'Anna', lastName: 'Müller', title: 'Marketing Managerin', phone: '0171 2345678' });
  expect(data.experience[0]).toMatchObject({ title: 'Marketing Managerin', company: 'Siemens AG', startDate: '2020-04', endDate: 'Současnost' });
  expect(data.experience[0].description).toMatch(/Kampagnenplanung/);
  expect(data.education[0]).toMatchObject({ school: 'Ludwig-Maximilians-Universität München', degree: 'Master BWL', startDate: '2014-10', endDate: '2019-09' });
  expect(data.skills).toEqual([
    expect.objectContaining({ name: 'Deutsch', level: 100 }),
    expect.objectContaining({ name: 'Englisch', level: 90 }),
  ]);
});

test('pozice a firma na jednom řádku bez odrážek', () => {
  const { data } = parseResumeText('Experience\nSenior UX Designer – Revolut\nMarch 2022 – Present\nRedesigned onboarding flow, increasing conversion by 18%\nUX Designer – Allegro\nSep 2018 – Feb 2022');
  expect(data.experience).toHaveLength(2);
  expect(data.experience[0]).toMatchObject({ title: 'Senior UX Designer', company: 'Revolut', startDate: '2022-03', endDate: 'Současnost' });
  expect(data.experience[0].description).toMatch(/onboarding/);
  expect(data.experience[1]).toMatchObject({ title: 'UX Designer', company: 'Allegro', startDate: '2018-09', endDate: '2022-02' });
});
