// Slovníky pro rozpoznání jazyka a nadpisů sekcí životopisu.
// Všechny výrazy jsou malými písmeny a bez diakritiky (porovnává se normalizovaný text).

export const LANGUAGE_NAMES = {
  cs: 'Čeština',
  sk: 'Slovenština',
  en: 'Angličtina',
  de: 'Němčina',
  pl: 'Polština',
  fr: 'Francouzština',
  es: 'Španělština',
  it: 'Italština',
};

export const normalize = (str) => (str || '')
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/ß/g, 'ss')
  .replace(/ł/g, 'l');

// Nadpisy sekcí → sekce aplikace
export const SECTION_HEADINGS = {
  summary: [
    'profil', 'o mne', 'shrnuti', 'profesni profil', 'osobni profil', 'karierni cil', 'karierni cile', 'cil', 'osobni shrnuti', 'strucne o mne',
    'zhrnutie', 'osobny profil', 'profesijny profil',
    'profile', 'summary', 'about me', 'about', 'professional summary', 'professional profile', 'personal profile', 'objective', 'career objective', 'personal statement', 'career summary',
    'uber mich', 'zusammenfassung', 'kurzprofil', 'personliches profil', 'berufsprofil',
    'o mnie', 'podsumowanie', 'profil zawodowy', 'cel zawodowy',
    'a propos', 'a propos de moi', 'profil professionnel',
    'perfil', 'sobre mi', 'resumen', 'perfil profesional',
    'profilo', 'chi sono', 'sommario',
  ],
  experience: [
    'pracovni zkusenosti', 'zkusenosti', 'praxe', 'pracovni praxe', 'zamestnani', 'profesni zkusenosti', 'pracovni historie', 'profesni praxe', 'pracovni zkusenost',
    'pracovne skusenosti', 'skusenosti', 'prax', 'pracovna prax', 'zamestnanie', 'profesionalne skusenosti',
    'experience', 'work experience', 'professional experience', 'employment', 'employment history', 'work history', 'career history', 'relevant experience', 'career',
    'berufserfahrung', 'berufliche erfahrung', 'berufspraxis', 'werdegang', 'beruflicher werdegang', 'praxiserfahrung',
    'doswiadczenie', 'doswiadczenie zawodowe', 'historia zatrudnienia', 'przebieg kariery',
    'experience professionnelle', 'experiences professionnelles', 'experiences',
    'experiencia', 'experiencia laboral', 'experiencia profesional',
    'esperienza', 'esperienze lavorative', 'esperienza professionale', 'esperienza lavorativa',
  ],
  education: [
    'vzdelani', 'vzdelani a kvalifikace', 'studium', 'skolni vzdelani',
    'vzdelanie',
    'education', 'academic background', 'education and training', 'academic history', 'qualifications',
    'ausbildung', 'bildung', 'schulbildung', 'bildungsweg', 'akademischer werdegang', 'schul- und berufsausbildung',
    'wyksztalcenie', 'edukacja',
    'formation', 'etudes', 'parcours academique',
    'educacion', 'formacion', 'formacion academica', 'estudios',
    'istruzione', 'formazione', 'istruzione e formazione',
  ],
  skills: [
    'dovednosti', 'schopnosti', 'znalosti', 'odborne znalosti', 'klicove dovednosti', 'technicke dovednosti', 'it dovednosti', 'pocitacove znalosti', 'kompetence', 'technologie', 'dovednosti a znalosti',
    'zrucnosti', 'schopnosti a zrucnosti', 'pocitacove zrucnosti',
    'skills', 'technical skills', 'key skills', 'core skills', 'competencies', 'core competencies', 'skills and abilities', 'it skills', 'computer skills', 'technologies', 'tech stack', 'expertise',
    'kenntnisse', 'fahigkeiten', 'kompetenzen', 'fachkenntnisse', 'edv-kenntnisse', 'edv kenntnisse', 'it-kenntnisse', 'it kenntnisse', 'fahigkeiten und kenntnisse',
    'umiejetnosti', 'kompetencje', 'umiejetnosti techniczne',
    'competences', 'competences techniques',
    'habilidades', 'competencias', 'conocimientos',
    'competenze', 'abilita', 'competenze tecniche',
  ],
  languages: [
    'jazyky', 'jazykove znalosti', 'jazykove dovednosti', 'cizi jazyky', 'jazykove zrucnosti',
    'languages', 'language skills',
    'sprachen', 'sprachkenntnisse', 'fremdsprachen',
    'jezyki', 'jezyki obce', 'znajomosc jezykow',
    'langues', 'competences linguistiques',
    'idiomas', 'lenguas',
    'lingue', 'conoscenze linguistiche',
  ],
  courses: [
    'kurzy', 'certifikaty', 'kurzy a certifikaty', 'skoleni', 'certifikace', 'kurzy a skoleni', 'dalsi vzdelavani', 'osvedceni',
    'kurzy a certifikaty', 'certifikaty a kurzy', 'kurzy a skolenia', 'skolenia',
    'certifications', 'certificates', 'courses', 'training', 'trainings', 'licenses', 'licenses and certifications', 'licenses & certifications', 'courses and certifications', 'professional development',
    'weiterbildung', 'weiterbildungen', 'zertifikate', 'kurse', 'fortbildung', 'fortbildungen', 'zertifizierungen',
    'szkolenia', 'certyfikaty', 'kursy', 'kursy i szkolenia', 'kursy i certyfikaty',
    'cursos', 'certificaciones', 'cursos y certificaciones',
    'corsi', 'certificazioni',
  ],
  contact: [
    'kontakt', 'kontakty', 'kontaktni udaje', 'osobni udaje', 'kontaktne udaje', 'osobne udaje',
    'contact', 'contacts', 'contact information', 'contact details', 'personal information', 'personal details', 'personal data',
    'kontaktdaten', 'personliche daten', 'personliche angaben',
    'dane osobowe', 'dane kontaktowe',
    'coordonnees', 'informations personnelles',
    'contacto', 'datos personales', 'informacion de contacto',
    'contatti', 'dati personali',
  ],
  // Sekce, které aplikace nemá – jejich obsah se přeskočí
  ignore: [
    'zajmy', 'konicky', 'zajmy a konicky', 'zaujmy', 'hobby', 'volny cas',
    'interests', 'hobbies', 'hobbies and interests', 'interests and hobbies', 'activities',
    'interessen', 'hobbys', 'freizeit', 'freizeitaktivitaten',
    'zainteresowania', 'hobby i zainteresowania',
    'centres d\'interet', 'loisirs', 'intereses', 'aficiones', 'interessi', 'hobby e interessi',
    'reference', 'references', 'referenzen', 'referencje', 'referencias', 'referenze',
    'ridicsky prukaz', 'vodicsky preukaz', 'driving licence', 'driving license', 'fuhrerschein', 'prawo jazdy',
    'publikace', 'publications', 'publikationen', 'oceneni', 'awards', 'auszeichnungen', 'nagrody',
    'projekty', 'projects', 'projekte', 'projekty osobiste', 'dobrovolnictvi', 'volunteering', 'ehrenamt', 'wolontariat',
  ],
};

// Slova, která se v daném jazyce v souvislém textu objevují nejčastěji
const STOPWORDS = {
  cs: ['a', 'je', 'v', 've', 'na', 'se', 'z', 'ze', 'do', 'pro', 'jsem', 'jako', 'ktery', 'ktera', 'ktere', 'pri', 'nebo', 'tym', 'tymu', 'prace', 'firma', 'spolecnost', 'zkusenosti', 'vyvoj', 'odpovednost', 'mam', 'ziskal', 'ziskala', 'leden', 'unor', 'soucasnost', 'dosud', 'vedeni', 'rizeni', 'zakazniky', 'oblasti'],
  sk: ['a', 'je', 'v', 'vo', 'na', 'sa', 'z', 'zo', 'do', 'pre', 'som', 'ako', 'ktory', 'ktora', 'ktore', 'pri', 'alebo', 'timu', 'praca', 'prace', 'spolocnost', 'skusenosti', 'vyvoj', 'zodpovednost', 'mam', 'ziskal', 'sucasnost', 'doteraz', 'riadenie', 'oblasti', 'tiez', 'vsetky'],
  en: ['the', 'and', 'of', 'to', 'in', 'for', 'with', 'on', 'at', 'as', 'by', 'from', 'i', 'my', 'is', 'was', 'have', 'responsible', 'team', 'management', 'development', 'experience', 'present', 'company', 'customers', 'including', 'led', 'developed', 'managed'],
  de: ['und', 'der', 'die', 'das', 'in', 'mit', 'fur', 'von', 'zu', 'im', 'auf', 'bei', 'als', 'ich', 'ist', 'den', 'des', 'ein', 'eine', 'verantwortlich', 'entwicklung', 'kunden', 'heute', 'seit', 'bis', 'unternehmen', 'leitung'],
  pl: ['i', 'w', 'na', 'z', 'do', 'oraz', 'dla', 'jest', 'sie', 'od', 'przy', 'jako', 'ktory', 'ktora', 'firma', 'zespol', 'zespolu', 'praca', 'pracy', 'obecnie', 'doswiadczenie', 'odpowiedzialny', 'rozwoj', 'klientami', 'zarzadzanie'],
  fr: ['et', 'de', 'la', 'le', 'les', 'des', 'du', 'en', 'pour', 'avec', 'dans', 'sur', 'un', 'une', 'au', 'aux', 'je', 'equipe', 'gestion', 'developpement', 'clients', 'aujourd\'hui', 'actuel', 'entreprise'],
  es: ['y', 'de', 'la', 'el', 'los', 'las', 'en', 'para', 'con', 'por', 'del', 'un', 'una', 'al', 'que', 'equipo', 'gestion', 'desarrollo', 'clientes', 'actualidad', 'actual', 'empresa', 'responsable'],
  it: ['e', 'di', 'il', 'la', 'le', 'gli', 'in', 'per', 'con', 'del', 'della', 'un', 'una', 'al', 'che', 'squadra', 'gestione', 'sviluppo', 'clienti', 'oggi', 'attuale', 'azienda', 'responsabile'],
};

// Znaky typické jen pro některé jazyky (počítají se v původním textu s diakritikou)
const CHAR_HINTS = {
  cs: /[řěůŘĚŮ]/g,
  sk: /[ľĺŕôäĽĹŔÔÄ]/g,
  de: /[ßöüÖÜ]/g,
  pl: /[ąęłńśźżĄĘŁŃŚŹŻ]/g,
  fr: /[àâçèêëîïûœÀÂÇÈÊËÎÏÛŒ]/g,
  es: /[ñ¿¡Ñ]/g,
};

export const detectLanguage = (text) => {
  const words = normalize(text).match(/[a-z']+/g) || [];
  const scores = {};
  Object.keys(STOPWORDS).forEach((lang) => {
    const set = new Set(STOPWORDS[lang]);
    scores[lang] = words.reduce((sum, w) => sum + (set.has(w) ? 1 : 0), 0);
  });
  Object.entries(CHAR_HINTS).forEach(([lang, re]) => {
    scores[lang] = (scores[lang] || 0) + ((text.match(re) || []).length * 2);
  });
  // „ä“ je společné němčině i slovenštině, „ô/ľ“ jen slovenštině – rozhodne ho poměr ostatních znaků
  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  if (!best || best[1] < 3) return 'en';
  return best[0];
};

// Měsíce → číslo (normalizovaně, bez diakritiky)
const MONTH_WORDS = {
  1: ['leden', 'ledna', 'januar', 'januara', 'january', 'jan', 'janner', 'styczen', 'stycznia', 'janvier', 'enero', 'ene', 'gennaio', 'gen'],
  2: ['unor', 'unora', 'februar', 'februara', 'february', 'feb', 'luty', 'lutego', 'fevrier', 'febrero', 'febbraio'],
  3: ['brezen', 'brezna', 'marec', 'marca', 'march', 'mar', 'marz', 'marzec', 'mars', 'marzo'],
  4: ['duben', 'dubna', 'april', 'apr', 'aprila', 'kwiecien', 'kwietnia', 'avril', 'abril', 'abr', 'aprile'],
  5: ['kveten', 'kvetna', 'maj', 'maja', 'may', 'mai', 'mayo', 'maggio', 'mag'],
  6: ['cerven', 'cervna', 'jun', 'juna', 'june', 'juni', 'czerwiec', 'czerwca', 'juin', 'junio', 'giugno', 'giu'],
  7: ['cervenec', 'cervence', 'jul', 'jula', 'july', 'juli', 'lipiec', 'lipca', 'juillet', 'julio', 'luglio', 'lug'],
  8: ['srpen', 'srpna', 'august', 'augusta', 'aug', 'sierpien', 'sierpnia', 'aout', 'agosto', 'ago'],
  9: ['zari', 'september', 'septembra', 'sep', 'sept', 'wrzesien', 'wrzesnia', 'septembre', 'septiembre', 'settembre', 'set'],
  10: ['rijen', 'rijna', 'oktober', 'oktobra', 'october', 'oct', 'okt', 'pazdziernik', 'pazdziernika', 'octobre', 'octubre', 'ottobre', 'ott'],
  11: ['listopad', 'listopadu', 'november', 'novembra', 'nov', 'listopada', 'novembre', 'noviembre'],
  12: ['prosinec', 'prosince', 'december', 'decembra', 'dec', 'dezember', 'dez', 'grudzien', 'grudnia', 'decembre', 'diciembre', 'dic', 'dicembre'],
};

export const MONTHS = {};
Object.entries(MONTH_WORDS).forEach(([num, words]) => words.forEach((w) => { MONTHS[w] = Number(num); }));

export const PRESENT_WORDS = [
  'soucasnost', 'dosud', 'nyni', 'trva', 'doposud', 'dnes', 'soucasne',
  'sucasnost', 'doteraz', 'teraz',
  'present', 'now', 'current', 'currently', 'today', 'ongoing',
  'heute', 'aktuell', 'jetzt', 'laufend', 'derzeit',
  'obecnie', 'nadal', 'aktualnie', 'teraz',
  'aujourd\'hui', 'actuel', 'actuellement', 'present',
  'actualidad', 'actual', 'presente', 'hoy',
  'oggi', 'attuale', 'in corso',
];

// Slovní hodnocení úrovně dovednosti → procenta
export const LEVEL_WORDS = [
  [/\b(rodil\w*|materstin\w*|nativ\w*|native|mother tongue|muttersprach\w*|ojczyst\w*|natif|nativo|madrelingua)\b/, 100],
  [/\b(expert\w*|expertn\w*|vyborn\w*|vynikajic\w*|excellent|proficient|sehr gut\w*|biegl\w*|courant|avanzad\w*|ottim\w*)\b/, 90],
  [/\b(plynul\w*|fluent|fliessend|flie\w*end|plynn\w*|fluido|fluente)\b/, 90],
  [/\b(pokrocil\w*|advanced|fortgeschritten\w*|zaawansowan\w*|avance\w*|avanzat\w*)\b/, 80],
  [/\b(dobr\w*|good|gut\w*|dobr[ay]|bon|buen\w*|buon\w*)\b/, 70],
  [/\b(stredn\w*|intermediate|mittel\w*|srednio\w*|intermediaire|intermedio)\b/, 60],
  [/\b(zakladn\w*|zaklad\w*|basic|beginner|elementary|grundkenntnisse|grundlagen|anfanger|podstaw\w*|debutant|basico|base)\b/, 35],
];

export const CEFR_LEVELS = { a1: 20, a2: 35, b1: 55, b2: 70, c1: 85, c2: 95 };

// Slova, podle kterých se pozná firma / škola (pro prohození názvu a pozice)
export const COMPANY_HINTS = /\b(s\.\s?r\.\s?o\.?|a\.\s?s\.?|spol\.|k\.\s?s\.|v\.\s?o\.\s?s\.|gmbh|ag|ltd\.?|inc\.?|llc|corp\.?|plc|sp\.\s?z\s?o\.\s?o\.?|s\.a\.|sarl|sas|srl|bv|oy|ab)\b/i;
export const SCHOOL_HINTS = /(univerzit|universit|university|uniwersytet|vysok[aeé] u[cč]en|vysok[aáé] [sš]kol|[sš]kol|gymn[aá]zi|lyceum|lyc[eé]e|college|hochschule|fachhochschule|akademi|academy|institut|polytechn|politechn|fakult|faculty|school|schule|escuela|scuola|ecole|[eé]cole)/i;
