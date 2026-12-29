import React, { useState, useEffect, useMemo } from 'react';
import LanguageSwitcher from './LanguageSwitcher';
import { makeT, isPresent, LANGUAGES } from './i18n';
import ImportDialog from './import/ImportDialog';
import TailorDialog from './jobs/TailorDialog';
import JobSearchDialog from './jobs/JobSearchDialog';
import { 
  Download, 
  Upload, 
  Save, 
  Plus, 
  Trash2, 
  LayoutTemplate, 
  FileText,
  User,
  Briefcase,
  GraduationCap,
  Wrench,
  BookOpen,
  Palette,
  Loader2,
  Image as ImageIcon,
  Phone,
  Mail,
  MapPin,
  Link2,
  FilePlus,
  Wand2,
  Search
} from 'lucide-react';

const initialData = {
  personal: {
    firstName: 'Jan',
    lastName: 'Novák',
    title: 'Softwarový inženýr',
    email: 'jan.novak@email.cz',
    phone: '+420 123 456 789',
    address: 'Praha, Česká republika',
    photo: '',
    summary: 'Zkušený softwarový inženýr s vášní pro tvorbu efektivních a škálovatelných webových aplikací. Mám více než 5 let zkušeností s Reactem a Node.js.',
  },
  customLinks: [
    { id: 1, label: 'LinkedIn', url: 'linkedin.com/in/jannovak', color: '#3498db' },
    { id: 2, label: 'GitHub', url: 'github.com/jannovak', color: '#111827' },
    { id: 3, label: 'Osobní portfolio', url: 'jannovak.cz', color: '#059669' }
  ],
  design: {
    fontFamily: '"Inter", "Segoe UI", Arial, sans-serif',
    fontSize: 14,
    textColor: '#374151',
    headingColor: '#1f2937',
    accentColor: '#3498db',
    sidebarColor: '#2c3e50',
    headingBold: true,
    headingItalic: false,
    bodyBold: false,
    bodyItalic: false,
    skillsLayout: 'progress', // 'list', 'bubbles', 'inline', 'progress', 'dots', 'grid'
    modernSidebarPosition: 'left', // 'left', 'right'
    photoShape: 'circle', // 'circle', 'square', 'rectangle'
    photoPosX: 50,
    photoPosY: 50,
    photoZoom: 100,
  },
  experience: [
    {
      id: 1,
      title: 'Senior Frontend Developer',
      company: 'TechCorp s.r.o.',
      startDate: '2020-05',
      endDate: 'Současnost',
      description: 'Vývoj a údržba hlavního webového portálu. Zlepšení celkového výkonu aplikace.',
      achievements: [
        { id: 1, name: 'Vedení týmu 3 juniorních vývojářů a code review' },
        { id: 2, name: 'Snížení načítací doby stránky o 40 %' }
      ]
    },
    {
      id: 2,
      title: 'Junior Web Developer',
      company: 'WebSolutions',
      startDate: '2018-01',
      endDate: '2020-04',
      description: 'Tvorba responzivních webových stránek pro klienty.',
      achievements: []
    }
  ],
  education: [
    {
      id: 1,
      degree: 'Magisterský titul, Informační technologie',
      school: 'České vysoké učení technické v Praze',
      startDate: '2016-09',
      endDate: '2018-06',
      description: 'Diplomová práce na téma: Pokročilé webové technologie. Červený diplom.',
      achievements: [
        { id: 1, name: 'Cena děkana za vynikající diplomovou práci' },
        { id: 2, name: 'Účast ve studentském programu Erasmus+ (Paříž)' }
      ]
    },
    {
      id: 2,
      degree: 'Bakalářský titul, Počítačové vědy',
      school: 'Univerzita Karlova',
      startDate: '2013-09',
      endDate: '2016-06',
      description: '',
      achievements: []
    }
  ],
  skills: [
    { id: 1, name: 'React', level: 90 },
    { id: 2, name: 'JavaScript', level: 85 },
    { id: 3, name: 'TypeScript', level: 75 },
    { id: 4, name: 'Node.js', level: 60 },
    { id: 5, name: 'HTML & CSS', level: 95 },
    { id: 6, name: 'Git', level: 80 }
  ],
  courses: [
    {
      id: 1,
      name: 'Pokročilý React a Next.js',
      institution: 'Udemy',
      year: '2023'
    }
  ]
};

const STORAGE_KEY = 'cv-generator-data';
const THEME_STORAGE_KEY = 'cv-generator-theme';
const BEFORE_TAILOR_STORAGE_KEY = 'cv-generator-before-tailor';
const UI_LANG_STORAGE_KEY = 'cv-generator-ui-lang';
const loadUiLang = () => {
  const saved = localStorage.getItem(UI_LANG_STORAGE_KEY);
  return LANGUAGES.some((l) => l.code === saved) ? saved : 'cs';
};

// Prázdný životopis pro tlačítko „Nový“ – vzhled (design) se zachová
const createEmptyData = (design) => ({
  personal: { firstName: '', lastName: '', title: '', email: '', phone: '', address: '', photo: '', summary: '' },
  customLinks: [],
  design: { ...initialData.design, ...design },
  experience: [],
  education: [],
  skills: [],
  courses: []
});

// Doplní chybějící části (např. ze starší verze uloženého JSON) výchozími hodnotami
const mergeWithDefaults = (loaded) => ({
  ...initialData,
  ...loaded,
  personal: { ...initialData.personal, ...(loaded.personal || {}) },
  design: { ...initialData.design, ...(loaded.design || {}) }
});

const loadSavedData = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? mergeWithDefaults(JSON.parse(saved)) : initialData;
  } catch {
    return initialData;
  }
};

// Životopis před posledním přizpůsobením, aby šlo změnu vrátit i po restartu
const loadBeforeTailor = () => {
  try {
    const saved = localStorage.getItem(BEFORE_TAILOR_STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

const formatUrl = (url) => {
  if (!url) return '';
  return url.startsWith('http') ? url : `https://${url}`;
};

const displayUrl = (url) => {
  if (!url) return '';
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
};

const Input = ({ label, name, value, onChange, type = "text", component = "input" }) => (
  <div className="mb-4">
    <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
    {component === "textarea" ? (
      <textarea
        name={name}
        value={value || ''}
        onChange={onChange}
        rows={4}
        className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
      />
    ) : (
      <input
        type={type}
        name={name}
        value={value || ''}
        onChange={onChange}
        className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
      />
    )}
  </div>
);

export default function App() {
  const [data, setData] = useState(loadSavedData);
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_STORAGE_KEY) || 'modern');
  const [saveWarning, setSaveWarning] = useState(false);
  const [activeTab, setActiveTab] = useState('personal'); 
  const [isGenerating, setIsGenerating] = useState(false);
  const [showGuides, setShowGuides] = useState(true); 
  const [showImport, setShowImport] = useState(false);
  const [tailorUrl, setTailorUrl] = useState(null); // null = okno je zavřené
  const [tailorAd, setTailorAd] = useState(null); // inzerát z hledání, jehož text už máme
  const [showSearch, setShowSearch] = useState(false);
  const [jobSearch, setJobSearch] = useState({ keywords: '', area: '', jobs: null });
  const [beforeTailor, setBeforeTailor] = useState(loadBeforeTailor);
  const [lang, setLang] = useState(loadUiLang);
  const t = useMemo(() => makeT(lang), [lang]);
  // „Současnost“ uložené v datech se v náhledu zobrazí v jazyce aplikace
  const showEnd = (value) => (isPresent(value) ? t('Současnost') : value);

  useEffect(() => {
    localStorage.setItem(UI_LANG_STORAGE_KEY, lang);
    document.documentElement.lang = lang;
    document.title = t('CV Generátor');
  }, [lang, t]);

  // Automatické ukládání rozpracovaného životopisu do prohlížeče
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        setSaveWarning(false);
      } catch {
        // Úložiště je plné (typicky kvůli velké fotce)
        setSaveWarning(true);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [data]);

  useEffect(() => {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const handleNewResume = () => {
    if (window.confirm(t('Opravdu začít nový prázdný životopis? Aktuální údaje se smažou (vzhled zůstane). Pokud je chcete zachovat, nejdřív je uložte tlačítkem „Uložit JSON“.'))) {
      setData(prev => createEmptyData(prev.design));
      rememberBeforeTailor(null);
    }
  };

  const handlePersonalChange = (e) => {
    const { name, value } = e.target;
    setData(prev => ({ ...prev, personal: { ...prev.personal, [name]: value } }));
  };
  const handleDesignChange = (field, value) => setData(prev => ({ ...prev, design: { ...prev.design, [field]: value } }));
  // Pole se kopírují, aby se neměnil původní stav (přímá mutace způsobovala chyby při překreslování)
  const handleArrayChange = (category, index, field, value) => setData(prev => ({
    ...prev,
    [category]: prev[category].map((item, i) => (i === index ? { ...item, [field]: value } : item))
  }));
  const addArrayItem = (category, emptyItem) => setData(prev => ({ ...prev, [category]: [...prev[category], { id: Date.now(), ...emptyItem }] }));
  const removeArrayItem = (category, id) => setData(prev => ({ ...prev, [category]: prev[category].filter(item => item.id !== id) }));

  const addNestedItem = (category, index, nestedField, emptyItem) => {
    setData(prev => {
      const newData = { ...prev };
      const categoryArray = [...newData[category]];
      const item = { ...categoryArray[index] };
      const nestedArray = [...(item[nestedField] || [])];
      nestedArray.push({ id: Date.now(), ...emptyItem });
      item[nestedField] = nestedArray;
      categoryArray[index] = item;
      newData[category] = categoryArray;
      return newData;
    });
  };

  const updateNestedItem = (category, index, nestedField, nestedIndex, field, value) => {
    setData(prev => {
      const newData = { ...prev };
      const categoryArray = [...newData[category]];
      const item = { ...categoryArray[index] };
      const nestedArray = [...item[nestedField]];
      nestedArray[nestedIndex] = { ...nestedArray[nestedIndex], [field]: value };
      item[nestedField] = nestedArray;
      categoryArray[index] = item;
      newData[category] = categoryArray;
      return newData;
    });
  };

  const removeNestedItem = (category, index, nestedField, nestedId) => {
    setData(prev => {
      const newData = { ...prev };
      const categoryArray = [...newData[category]];
      const item = { ...categoryArray[index] };
      item[nestedField] = item[nestedField].filter(nested => nested.id !== nestedId);
      categoryArray[index] = item;
      newData[category] = categoryArray;
      return newData;
    });
  };

  const exportData = () => {
    const dataStr = JSON.stringify(data, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = 'muj_zivotopis_data.json';
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const handleApplyImport = (result) => {
    if (result.method === 'json') {
      setData(mergeWithDefaults(result.data));
    } else {
      // Nahradí obsah životopisu rozpoznanými údaji, vzhled zůstane
      setData(prev => {
        const empty = createEmptyData(prev.design);
        return { ...empty, ...result.data, personal: { ...empty.personal, ...result.data.personal }, design: prev.design };
      });
    }
    rememberBeforeTailor(null);
    setShowImport(false);
  };

  const rememberBeforeTailor = (value) => {
    setBeforeTailor(value);
    localStorage.removeItem(BEFORE_TAILOR_STORAGE_KEY);
    if (!value) return;
    try {
      localStorage.setItem(BEFORE_TAILOR_STORAGE_KEY, JSON.stringify(value));
    } catch {
      // Úložiště je plné – vrátit zpět půjde jen do zavření aplikace
    }
  };

  // Uloží se text bez fotky a vzhledu: ty přizpůsobení nemění a fotka by zaplnila úložiště
  const handleApplyTailoring = (tailored) => {
    if (!beforeTailor) {
      const { title, summary } = data.personal;
      rememberBeforeTailor({ personal: { title, summary }, experience: data.experience, skills: data.skills });
    }
    setData(tailored);
    setTailorUrl(null);
  };

  const handleRestoreOriginal = () => {
    setData(prev => ({ ...prev, ...beforeTailor, personal: { ...prev.personal, ...beforeTailor.personal } }));
    rememberBeforeTailor(null);
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => setData(prev => ({ ...prev, personal: { ...prev.personal, photo: event.target.result } }));
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePhoto = () => setData(prev => ({ ...prev, personal: { ...prev.personal, photo: '' } }));

  const handleGeneratePDF = async () => {
    setIsGenerating(true);
    let wrapper = null;
    try {
      // Knihovna je součástí aplikace a načítá se až při prvním exportu, funguje i bez internetu
      const { default: html2pdf } = await import('html2pdf.js');

      const element = document.getElementById('resume-preview');
      
      wrapper = document.createElement('div');
      wrapper.style.position = 'absolute';
      wrapper.style.top = '0px';
      wrapper.style.left = '0px';
      wrapper.style.width = '210mm'; 
      wrapper.style.background = '#ffffff';
      wrapper.style.zIndex = '-9999'; 
      wrapper.style.margin = '0px';
      wrapper.style.padding = '0px';
      wrapper.style.border = 'none';

      const clone = element.cloneNode(true);
      clone.removeAttribute('id');
      
      clone.className = "bg-white relative box-border flex flex-col";
      clone.style.width = '100%'; 
      clone.style.margin = '0px';
      clone.style.padding = '0px';
      clone.style.border = 'none';
      clone.style.borderRadius = '0px'; 
      clone.style.boxShadow = 'none';   
      clone.style.transform = 'none'; 
      
      clone.style.height = 'max-content';
      wrapper.appendChild(clone);
      document.body.appendChild(wrapper);

      const pxWidth = wrapper.offsetWidth; 
      const pxHeight = pxWidth * (297 / 210); // A4 ratio

      const rawHeight = clone.scrollHeight;
      
      // Zvýšená tolerance na 50px pro naprostou jistotu ignorování margin-bottom přesahů u stínů
      const totalPages = Math.ceil((rawHeight - 50) / pxHeight) || 1;
      const targetHeight = totalPages * pxHeight;

      clone.style.height = `${targetHeight}px`;
      clone.style.minHeight = `${targetHeight}px`;
      clone.style.maxHeight = `${targetHeight}px`;
      clone.style.overflow = 'hidden';
      
      if (clone.firstElementChild) {
        clone.firstElementChild.style.flexGrow = '1';
        clone.firstElementChild.style.height = `${targetHeight}px`;
        clone.firstElementChild.style.minHeight = `${targetHeight}px`;
        clone.firstElementChild.style.maxHeight = `${targetHeight}px`;
      }

      const opt = {
        margin:       0, 
        filename:     `${data.personal.lastName || 'Zivotopis'}_CV.pdf`,
        image:        { type: 'jpeg', quality: 1.0 },
        html2canvas:  { 
          scale: 2, 
          useCORS: true, 
          width: pxWidth,
          // Explicitní zaokrouhlení dolů zamezí přetečení plátna do další PDF strany o 0.1 px
          height: Math.floor(targetHeight), 
          windowWidth: pxWidth,
          x: 0,           
          y: 0,
          scrollX: 0,
          scrollY: 0
        },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak:    { mode: ['css', 'legacy'], avoid: ['.avoid-break'] }
      };

      await html2pdf().set(opt).from(clone).save();

    } catch (error) {
      console.error('Chyba při generování PDF:', error);
      alert('Došlo k chybě při generování PDF souboru. Zkuste to prosím znovu.');
    } finally {
      if (wrapper && wrapper.parentNode) wrapper.parentNode.removeChild(wrapper);
      setIsGenerating(false);
    }
  };

  const getGlobalStyle = () => ({
    fontFamily: data.design.fontFamily,
    fontSize: `${data.design.fontSize}px`,
    color: data.design.textColor,
    fontWeight: data.design.bodyBold ? 'bold' : 'normal',
    fontStyle: data.design.bodyItalic ? 'italic' : 'normal',
    lineHeight: 1.6
  });

  const getHeadingStyle = () => ({
    color: data.design.headingColor,
    fontWeight: data.design.headingBold ? 'bold' : 'normal',
    fontStyle: data.design.headingItalic ? 'italic' : 'normal',
  });

  const getAccentStyle = () => ({ color: data.design.accentColor });
  const getAccentBorder = () => ({ borderColor: data.design.accentColor });

  const renderPhoto = (className = "") => {
    if (!data.personal.photo) return null;
    const shapeClass = data.design.photoShape === 'circle' ? 'rounded-full aspect-square' 
                     : data.design.photoShape === 'square' ? 'rounded-xl aspect-square' 
                     : 'rounded-xl aspect-[3/4]';
    const posX = data.design.photoPosX !== undefined ? data.design.photoPosX : 50;
    const posY = data.design.photoPosY !== undefined ? data.design.photoPosY : 50;
    const zoom = data.design.photoZoom || 100;
    
    return (
      <div className={`overflow-hidden border-[3px] shadow-sm relative ${shapeClass} ${className}`} style={{ borderColor: data.design.accentColor, backgroundColor: '#f3f4f6' }}>
        <img src={data.personal.photo} alt={t('Profil')} className="w-full h-full object-cover absolute top-0 left-0" style={{ objectPosition: `${posX}% ${posY}%`, transform: `scale(${zoom / 100})` }} />
      </div>
    );
  };

  const renderSkills = (isDarkBg = false) => {
    if (!data.skills || data.skills.length === 0) return null;
    const layout = data.design.skillsLayout || 'bubbles';
    const progressColor = isDarkBg ? '#ffffff' : data.design.accentColor;
    const progressBg = isDarkBg ? 'bg-white/20' : 'bg-gray-200';

    if (layout === 'progress') {
      return (
        <div className="space-y-3 mt-2 w-full">
          {data.skills.map(skill => skill.name.trim() && (
            <div key={skill.id} className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold">{skill.name.trim()}</span>
                <span className={isDarkBg ? "opacity-80" : "opacity-60"}>{skill.level || 50}%</span>
              </div>
              <div className={`w-full ${progressBg} rounded-full h-1.5`}>
                <div className="h-1.5 rounded-full transition-all duration-500" style={{ width: `${skill.level || 50}%`, backgroundColor: progressColor }}></div>
              </div>
            </div>
          ))}
        </div>
      );
    }
    if (layout === 'dots') {
      return (
        <div className="space-y-2.5 mt-2 w-full">
          {data.skills.map(skill => {
            if (!skill.name.trim()) return null;
            const filledDots = Math.round((skill.level || 50) / 20); 
            return (
              <div key={skill.id} className="flex items-center justify-between text-sm avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                <span className="font-semibold opacity-90">{skill.name.trim()}</span>
                <div className="flex gap-1.5 shrink-0 ml-2">
                  {[1, 2, 3, 4, 5].map(dot => (
                    <div
                      key={dot}
                      className={`w-2.5 h-2.5 rounded-full ${dot <= filledDots ? '' : progressBg}`}
                      style={dot <= filledDots ? { backgroundColor: progressColor } : {}}
                    ></div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      );
    }
    if (layout === 'grid') {
      return (
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-2 opacity-90 text-sm">
          {data.skills.map((skill) => skill.name.trim() && (
            <div key={skill.id} className="flex items-start gap-2 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
              <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: progressColor }}></span>
              <span>{skill.name.trim()}</span>
            </div>
          ))}
        </div>
      );
    }
    if (layout === 'list') {
      return (
        <ul className="list-disc list-inside space-y-1.5 opacity-90 text-sm mt-2">
          {data.skills.map((skill) => skill.name.trim() && <li key={skill.id} className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>{skill.name.trim()}</li>)}
        </ul>
      );
    }
    if (layout === 'inline') {
      return (
        <p className="opacity-90 leading-relaxed text-sm mt-2 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
          {data.skills.map(s => s.name).filter(Boolean).join(' • ')}
        </p>
      );
    }
    return (
      <div className="flex flex-wrap gap-2 mt-2">
        {data.skills.map((skill) => skill.name.trim() && (
          <span 
            key={skill.id} 
            className={`px-2.5 py-1 text-xs rounded-md shadow-sm border avoid-break ${isDarkBg ? 'bg-white/10 border-white/20' : ''}`}
            style={{ pageBreakInside: 'avoid', breakInside: 'avoid', ...(!isDarkBg ? { borderColor: data.design.accentColor, color: data.design.textColor } : {}) }}
          >
            {skill.name.trim()}
          </span>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col font-sans">
      <header className="bg-white shadow-sm p-4 flex flex-wrap justify-between items-center z-10 sticky top-0">
        <div className="flex items-center space-x-2 text-xl font-bold text-gray-800">
          <FileText className="text-blue-600" />
          <span>{t('CV Generátor')}</span>
          <div className="pl-2 text-base font-normal">
            <LanguageSwitcher lang={lang} onChange={setLang} label={t('Jazyk aplikace')} />
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 mt-4 sm:mt-0">
          <label className="hidden sm:flex items-center space-x-2 bg-gray-100 px-3 py-2 rounded-md border shadow-sm cursor-pointer hover:bg-gray-200 transition-colors">
            <input type="checkbox" checked={showGuides} onChange={(e) => setShowGuides(e.target.checked)} className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4" />
            <span className="text-sm font-medium text-gray-700">{t('Vodítka stránek')}</span>
          </label>

          <div className="flex items-center space-x-2 bg-gray-100 p-1 rounded-lg border shadow-sm">
            <LayoutTemplate size={18} className="text-gray-500 ml-2" />
            <select 
              value={theme} 
              onChange={(e) => setTheme(e.target.value)}
              className="bg-transparent border-none text-sm font-bold text-blue-700 focus:ring-0 cursor-pointer pr-8"
            >
              <option value="modern">{t('Moderní (Sloupcový)')}</option>
              <option value="classic">{t('Klasický')}</option>
              <option value="minimal">{t('Minimalistický')}</option>
              <option value="elegant">{t('Elegantní (Dvousloupcový detail)')}</option>
              <option value="creative">{t('Kreativní (Hlavička)')}</option>
              <option value="iconic">{t('S ikonami (Iconic)')}</option>
              <option value="technical">{t('Technický (Dvousloupcový)')}</option>
              <option value="creative-iconic">{t('Kreativní s ikonami (Hybrid)')}</option>
            </select>
          </div>

          <button onClick={handleNewResume} className="flex items-center space-x-1 px-3 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-md text-sm transition-colors" title={t('Začít nový prázdný životopis')}>
            <FilePlus size={16} /> <span className="hidden sm:inline">{t('Nový')}</span>
          </button>
          <button onClick={() => setShowImport(true)} className="flex items-center space-x-1 px-3 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-md text-sm transition-colors" title={t('Importovat hotový životopis (PDF, Word, TXT) nebo uložená data (JSON)')}>
            <Upload size={16} /> <span className="hidden sm:inline">{t('Importovat')}</span>
          </button>
          <button onClick={exportData} className="flex items-center space-x-1 px-3 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-md text-sm transition-colors" title={t('Uložit data pro pozdější úpravy')}>
            <Save size={16} /> <span className="hidden sm:inline">{t('Uložit JSON')}</span>
          </button>
          <button onClick={() => setShowSearch(true)} className="flex items-center space-x-1 px-3 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-md text-sm transition-colors" title={t('Najít inzeráty podle klíčových slov a oblasti')}>
            <Search size={16} /> <span className="hidden sm:inline">{t('Hledat práci')}</span>
          </button>
          <button onClick={() => { setTailorAd(null); setTailorUrl(''); }} className="flex items-center space-x-1 px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md text-sm font-medium transition-colors" title={t('Přizpůsobit životopis inzerátu')}>
            <Wand2 size={16} /> <span className="hidden sm:inline">{t('Přizpůsobit')}</span>
          </button>
          <button onClick={handleGeneratePDF} disabled={isGenerating} className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-colors shadow-sm text-white ${isGenerating ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}>
            {isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            <span>{isGenerating ? t('Generuji PDF...') : t('Stáhnout PDF')}</span>
          </button>
        </div>
      </header>

      {showImport && <ImportDialog t={t} onClose={() => setShowImport(false)} onApply={handleApplyImport} />}
      {showSearch && tailorUrl === null && (
        <JobSearchDialog t={t} lang={lang} data={data} search={jobSearch} onSearchChange={setJobSearch} onClose={() => setShowSearch(false)} onTailor={(job) => { setTailorAd(job.text ? job : null); setTailorUrl(job.url); }} />
      )}
      {tailorUrl !== null && (
        <TailorDialog t={t} data={data} initialUrl={tailorUrl} initialAd={tailorAd} onClose={() => setTailorUrl(null)} onApply={handleApplyTailoring} />
      )}
      {beforeTailor && (
        <div className="bg-purple-50 border-b border-purple-200 text-purple-900 text-sm px-4 py-2 flex flex-wrap items-center gap-3">
          <span>{t('Životopis je přizpůsobený inzerátu.')}</span>
          <button onClick={handleRestoreOriginal} className="underline font-medium">{t('Vrátit původní')}</button>
          <button onClick={() => rememberBeforeTailor(null)} className="underline">{t('Ponechat úpravy')}</button>
        </div>
      )}
      {saveWarning && (
        <div className="bg-amber-100 border-b border-amber-300 text-amber-800 text-sm px-4 py-2">
          {t('Automatické uložení se nepovedlo – úložiště je plné (nejspíš kvůli velké fotce). Zmenšete fotku, nebo si data ukládejte tlačítkem „Uložit JSON“.')}
        </div>
      )}
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        <section className="w-full lg:w-[450px] bg-white border-r border-gray-200 overflow-y-auto flex flex-col z-0 lg:h-[calc(100vh-73px)]">
          <div className="flex flex-wrap gap-2 bg-gray-50 border-b p-3 sticky top-0 z-10 shadow-sm">
            {[
              { id: 'design', icon: Palette, label: t('Vzhled') },
              { id: 'personal', icon: User, label: t('Osobní') },
              { id: 'experience', icon: Briefcase, label: t('Zkušenosti') },
              { id: 'education', icon: GraduationCap, label: t('Vzdělání') },
              { id: 'courses', icon: BookOpen, label: t('Kurzy') },
              { id: 'skills', icon: Wrench, label: t('Dovednosti') }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === tab.id ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-200'
                }`}
              >
                <tab.icon size={16} />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          <div className="p-6">
            {activeTab === 'design' && (
              <div className="space-y-6 animate-in fade-in">
                <h2 className="text-xl font-bold text-gray-800 border-b pb-2 mb-4">{t('Vzhled a Formátování')}</h2>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('Typ písma (Font)')}</label>
                    <select
                      value={data.design.fontFamily}
                      onChange={(e) => handleDesignChange('fontFamily', e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500"
                    >
                      <option value='"Inter", "Segoe UI", Arial, sans-serif'>{t('Moderní bezpatkové (Arial, Inter)')}</option>
                      <option value='"Merriweather", "Times New Roman", Times, serif'>{t('Klasické patkové (Times New Roman)')}</option>
                      <option value='"Courier New", Courier, monospace'>{t('Strojopis (Courier New)')}</option>
                      <option value='"Tahoma", Geneva, sans-serif'>{t('Technické (Tahoma)')}</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-sm font-medium text-gray-700">{t('Velikost písma')}</label>
                      <span className="text-xs font-bold text-blue-600 bg-blue-100 px-2 py-1 rounded">{data.design.fontSize} px</span>
                    </div>
                    <input type="range" min="10" max="20" step="1" value={data.design.fontSize} onChange={(e) => handleDesignChange('fontSize', parseInt(e.target.value))} className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer" />
                  </div>

                  <div className="pt-4 border-t border-gray-200">
                    <h3 className="text-sm font-bold text-gray-700 mb-3">{t('Barvy')}</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">{t('Běžný text')}</label>
                        <div className="flex items-center space-x-2">
                          <input type="color" value={data.design.textColor} onChange={(e) => handleDesignChange('textColor', e.target.value)} className="h-8 w-10 p-0 border-0 rounded cursor-pointer" />
                          <span className="text-xs uppercase text-gray-500">{data.design.textColor}</span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">{t('Nadpisy sekcí')}</label>
                        <div className="flex items-center space-x-2">
                          <input type="color" value={data.design.headingColor} onChange={(e) => handleDesignChange('headingColor', e.target.value)} className="h-8 w-10 p-0 border-0 rounded cursor-pointer" />
                          <span className="text-xs uppercase text-gray-500">{data.design.headingColor}</span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">{t('Akcenty (linky, data)')}</label>
                        <div className="flex items-center space-x-2">
                          <input type="color" value={data.design.accentColor} onChange={(e) => handleDesignChange('accentColor', e.target.value)} className="h-8 w-10 p-0 border-0 rounded cursor-pointer" />
                          <span className="text-xs uppercase text-gray-500">{data.design.accentColor}</span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">{t('Panel (některé šablony)')}</label>
                        <div className="flex items-center space-x-2">
                          <input type="color" value={data.design.sidebarColor} onChange={(e) => handleDesignChange('sidebarColor', e.target.value)} className="h-8 w-10 p-0 border-0 rounded cursor-pointer" />
                          <span className="text-xs uppercase text-gray-500">{data.design.sidebarColor}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-200">
                    <h3 className="text-sm font-bold text-gray-700 mb-3">{t('Rozvržení')}</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">{t('Styl zobrazení dovedností')}</label>
                        <select
                          value={data.design.skillsLayout || 'progress'}
                          onChange={(e) => handleDesignChange('skillsLayout', e.target.value)}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 text-sm"
                        >
                          <option value="progress">{t('Grafický (Progress bary)')}</option>
                          <option value="dots">{t('Bodový (Tečky 1-5)')}</option>
                          <option value="bubbles">{t('Bubliny')}</option>
                          <option value="list">{t('Odrážkový seznam')}</option>
                          <option value="grid">{t('Mřížka (Dva sloupce)')}</option>
                          <option value="inline">{t('V jednom řádku (text)')}</option>
                        </select>
                      </div>
                      
                      {(theme === 'modern' || theme === 'technical') && (
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">{t('Pozice postranního panelu')}</label>
                          <select
                            value={data.design.modernSidebarPosition || 'left'}
                            onChange={(e) => handleDesignChange('modernSidebarPosition', e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 text-sm"
                          >
                            <option value="left">{t('Vlevo')}</option>
                            <option value="right">{t('Vpravo')}</option>
                          </select>
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              </div>
            )}

            {activeTab === 'personal' && (
              <div className="space-y-4 animate-in fade-in">
                <h2 className="text-xl font-bold text-gray-800 border-b pb-2 mb-4">{t('Osobní údaje')}</h2>
                
                <div className="mb-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <label className="block text-sm font-medium text-gray-700 mb-3">{t('Fotografie (volitelné)')}</label>
                  <div className="flex items-center space-x-4">
                    {data.personal.photo ? (
                      <>
                        <div className="w-16 h-16 shrink-0 rounded-full overflow-hidden border border-gray-300 shadow-sm relative">
                          <img src={data.personal.photo} alt={t('Náhled')} className="w-full h-full object-cover" style={{ objectPosition: `${data.design.photoPosX !== undefined ? data.design.photoPosX : 50}% ${data.design.photoPosY !== undefined ? data.design.photoPosY : 50}%`, transform: `scale(${(data.design.photoZoom || 100) / 100})` }} />
                        </div>
                        <button onClick={handleRemovePhoto} className="text-red-500 text-sm hover:underline flex items-center"><Trash2 size={14} className="mr-1"/> {t('Odstranit foto')}</button>
                      </>
                    ) : (
                      <label className="flex items-center justify-center px-4 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer transition-colors">
                        <ImageIcon size={16} className="mr-2 text-gray-500" /> {t('Nahrát fotografii')}
                        <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                      </label>
                    )}
                  </div>
                  
                  {data.personal.photo && (
                    <div className="mt-4 pt-3 border-t border-gray-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">{t('Tvar zobrazení')}</label>
                        <select value={data.design.photoShape || 'circle'} onChange={(e) => handleDesignChange('photoShape', e.target.value)} className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 text-sm">
                          <option value="circle">{t('Kruh')}</option>
                          <option value="square">{t('Čtverec (zaoblený)')}</option>
                          <option value="rectangle">{t('Obdélník (portrét)')}</option>
                        </select>
                      </div>
                      <div>
                        <div className="flex justify-between items-center mb-1"><label className="block text-xs text-gray-500">{t('Přiblížení (Zoom)')}</label></div>
                        <input type="range" min="100" max="250" step="5" value={data.design.photoZoom || 100} onChange={(e) => handleDesignChange('photoZoom', parseInt(e.target.value))} className="w-full h-2 mt-2 bg-gray-200 rounded-lg appearance-none cursor-pointer" />
                      </div>
                      <div>
                        <div className="flex justify-between items-center mb-1"><label className="block text-xs text-gray-500">{t('Horizontálně')}</label></div>
                        <input type="range" min="0" max="100" step="1" value={data.design.photoPosX !== undefined ? data.design.photoPosX : 50} onChange={(e) => handleDesignChange('photoPosX', parseInt(e.target.value))} className="w-full h-2 mt-2 bg-gray-200 rounded-lg appearance-none cursor-pointer" />
                      </div>
                      <div>
                        <div className="flex justify-between items-center mb-1"><label className="block text-xs text-gray-500">{t('Vertikálně')}</label></div>
                        <input type="range" min="0" max="100" step="1" value={data.design.photoPosY !== undefined ? data.design.photoPosY : 50} onChange={(e) => handleDesignChange('photoPosY', parseInt(e.target.value))} className="w-full h-2 mt-2 bg-gray-200 rounded-lg appearance-none cursor-pointer" />
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Input label={t('Jméno')} name="firstName" value={data.personal.firstName} onChange={handlePersonalChange} />
                  <Input label={t('Příjmení')} name="lastName" value={data.personal.lastName} onChange={handlePersonalChange} />
                </div>
                <Input label={t('Pracovní pozice')} name="title" value={data.personal.title} onChange={handlePersonalChange} />
                <div className="grid grid-cols-2 gap-4">
                  <Input label={t('Email')} name="email" value={data.personal.email} onChange={handlePersonalChange} type="email" />
                  <Input label={t('Telefon')} name="phone" value={data.personal.phone} onChange={handlePersonalChange} />
                </div>
                <Input label={t('Adresa')} name="address" value={data.personal.address} onChange={handlePersonalChange} />
                
                <div className="pt-4 border-t mt-4 mb-6">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-sm font-bold text-gray-800">{t('Vlastní odkazy')}</h3>
                    <button onClick={() => addArrayItem('customLinks', { label: '', url: '', color: data.design.accentColor })} className="p-1 bg-green-100 text-green-700 rounded hover:bg-green-200" title={t('Přidat odkaz')}><Plus size={16}/></button>
                  </div>
                  <div className="space-y-3">
                    {data.customLinks?.map((link, index) => (
                      <div key={link.id} className="flex flex-col bg-white p-3 rounded-md border shadow-sm relative group">
                        <button onClick={() => removeArrayItem('customLinks', link.id)} className="absolute top-2 right-2 p-1 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={16}/></button>
                        <div className="grid grid-cols-12 gap-3 items-end pr-6">
                          <div className="col-span-5">
                            <label className="text-xs text-gray-500 mb-1 block">{t('Zobrazený text')}</label>
                            <input type="text" value={link.label} onChange={(e) => handleArrayChange('customLinks', index, 'label', e.target.value)} className="w-full p-1.5 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500 text-sm" placeholder={t('např. GitHub')} />
                          </div>
                          <div className="col-span-5">
                            <label className="text-xs text-gray-500 mb-1 block">{t('URL (odkaz)')}</label>
                            <input type="text" value={link.url} onChange={(e) => handleArrayChange('customLinks', index, 'url', e.target.value)} className="w-full p-1.5 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500 text-sm" placeholder={t('např. github.com')} />
                          </div>
                          <div className="col-span-2">
                            <label className="text-xs text-gray-500 mb-1 block">{t('Barva')}</label>
                            <input type="color" value={link.color} onChange={(e) => handleArrayChange('customLinks', index, 'color', e.target.value)} className="w-full h-8 p-0 border-0 rounded cursor-pointer" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <Input label={t('Shrnutí / Profil')} name="summary" value={data.personal.summary} onChange={handlePersonalChange} component="textarea" />
              </div>
            )}

            {activeTab === 'experience' && (
              <div className="space-y-6 animate-in fade-in">
                <div className="flex justify-between items-center border-b pb-2 mb-4">
                  <h2 className="text-xl font-bold text-gray-800">{t('Pracovní zkušenosti')}</h2>
                  <button onClick={() => addArrayItem('experience', { title: '', company: '', startDate: '', endDate: '', description: '', achievements: [] })} className="p-1 bg-green-100 text-green-700 rounded hover:bg-green-200" title={t('Přidat zkušenost')}><Plus size={20}/></button>
                </div>
                
                {data.experience.map((exp, index) => (
                  <div key={exp.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200 relative group">
                    <button onClick={() => removeArrayItem('experience', exp.id)} className="absolute top-2 right-2 p-1 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={18}/></button>
                    
                    <Input label={t('Pozice')} value={exp.title} onChange={(e) => handleArrayChange('experience', index, 'title', e.target.value)} />
                    <Input label={t('Společnost')} value={exp.company} onChange={(e) => handleArrayChange('experience', index, 'company', e.target.value)} />
                    <div className="grid grid-cols-2 gap-4">
                      <Input label={t('Od')} value={exp.startDate} onChange={(e) => handleArrayChange('experience', index, 'startDate', e.target.value)} />
                      <Input label={t('Do')} value={exp.endDate} onChange={(e) => handleArrayChange('experience', index, 'endDate', e.target.value)} />
                    </div>
                    <Input label={t('Popis činnosti')} value={exp.description} onChange={(e) => handleArrayChange('experience', index, 'description', e.target.value)} component="textarea" />
                    
                    <div className="mt-4 pt-3 border-t border-gray-200">
                      <div className="flex justify-between items-center mb-3">
                        <label className="block text-sm font-medium text-gray-700">{t('Klíčové úkoly a úspěchy (odrážky)')}</label>
                        <button onClick={() => addNestedItem('experience', index, 'achievements', { name: '' })} className="px-2 py-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 flex items-center text-xs font-semibold">
                          <Plus size={14} className="mr-1"/> {t('Přidat položku')}
                        </button>
                      </div>
                      <div className="space-y-2">
                        {(exp.achievements || []).map((ach, aIndex) => (
                          <div key={ach.id} className="flex items-center space-x-2 group/ach">
                            <span className="text-gray-400 font-bold px-1">•</span>
                            <input type="text" value={ach.name} onChange={(e) => updateNestedItem('experience', index, 'achievements', aIndex, 'name', e.target.value)} className="flex-1 p-1.5 border border-gray-300 rounded text-sm focus:ring-blue-500 focus:border-blue-500" placeholder={t('Např. Vedení týmu 5 lidí...')} />
                            <button onClick={() => removeNestedItem('experience', index, 'achievements', ach.id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded transition-colors"><Trash2 size={16}/></button>
                          </div>
                        ))}
                        {(!exp.achievements || exp.achievements.length === 0) && <p className="text-xs text-gray-400 italic">{t('Zatím žádné vložené položky. Pomocí tlačítka výše můžete přidat odrážky.')}</p>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'education' && (
              <div className="space-y-6 animate-in fade-in">
                <div className="flex justify-between items-center border-b pb-2 mb-4">
                  <h2 className="text-xl font-bold text-gray-800">{t('Vzdělání')}</h2>
                  <button onClick={() => addArrayItem('education', { degree: '', school: '', startDate: '', endDate: '', description: '', achievements: [] })} className="p-1 bg-green-100 text-green-700 rounded hover:bg-green-200" title={t('Přidat vzdělání')}><Plus size={20}/></button>
                </div>

                {data.education.map((edu, index) => (
                  <div key={edu.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200 relative group">
                    <button onClick={() => removeArrayItem('education', edu.id)} className="absolute top-2 right-2 p-1 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={18}/></button>
                    
                    <Input label={t('Titul / Obor')} value={edu.degree} onChange={(e) => handleArrayChange('education', index, 'degree', e.target.value)} />
                    <Input label={t('Škola / Instituce')} value={edu.school} onChange={(e) => handleArrayChange('education', index, 'school', e.target.value)} />
                    <div className="grid grid-cols-2 gap-4">
                      <Input label={t('Od')} value={edu.startDate} onChange={(e) => handleArrayChange('education', index, 'startDate', e.target.value)} />
                      <Input label={t('Do')} value={edu.endDate} onChange={(e) => handleArrayChange('education', index, 'endDate', e.target.value)} />
                    </div>
                    <Input label={t('Další detaily / Popis (volitelné)')} value={edu.description || ''} onChange={(e) => handleArrayChange('education', index, 'description', e.target.value)} component="textarea" />
                    
                    <div className="mt-4 pt-3 border-t border-gray-200">
                      <div className="flex justify-between items-center mb-3">
                        <label className="block text-sm font-medium text-gray-700">{t('Získané diplomy, kurzy, úspěchy')}</label>
                        <button onClick={() => addNestedItem('education', index, 'achievements', { name: '' })} className="px-2 py-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 flex items-center text-xs font-semibold">
                          <Plus size={14} className="mr-1"/> {t('Přidat položku')}
                        </button>
                      </div>
                      <div className="space-y-2">
                        {(edu.achievements || []).map((ach, aIndex) => (
                          <div key={ach.id} className="flex items-center space-x-2 group/ach">
                            <span className="text-gray-400 font-bold px-1">•</span>
                            <input type="text" value={ach.name} onChange={(e) => updateNestedItem('education', index, 'achievements', aIndex, 'name', e.target.value)} className="flex-1 p-1.5 border border-gray-300 rounded text-sm focus:ring-blue-500 focus:border-blue-500" placeholder={t('Např. Diplom za 1. místo ve studentské soutěži...')} />
                            <button onClick={() => removeNestedItem('education', index, 'achievements', ach.id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded transition-colors"><Trash2 size={16}/></button>
                          </div>
                        ))}
                        {(!edu.achievements || edu.achievements.length === 0) && <p className="text-xs text-gray-400 italic">{t('Zatím žádné vložené položky. Pomocí tlačítka výše můžete přidat odrážky.')}</p>}
                      </div>
                    </div>

                  </div>
                ))}
              </div>
            )}

            {activeTab === 'courses' && (
              <div className="space-y-6 animate-in fade-in">
                <div className="flex justify-between items-center border-b pb-2 mb-4">
                  <h2 className="text-xl font-bold text-gray-800">{t('Kurzy a Certifikáty')}</h2>
                  <button onClick={() => addArrayItem('courses', { name: '', institution: '', year: '' })} className="p-1 bg-green-100 text-green-700 rounded hover:bg-green-200" title={t('Přidat kurz')}><Plus size={20}/></button>
                </div>

                {data.courses?.map((course, index) => (
                  <div key={course.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200 relative group">
                    <button onClick={() => removeArrayItem('courses', course.id)} className="absolute top-2 right-2 p-1 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={18}/></button>
                    
                    <Input label={t('Název kurzu / certifikátu')} value={course.name} onChange={(e) => handleArrayChange('courses', index, 'name', e.target.value)} />
                    <div className="grid grid-cols-2 gap-4">
                      <Input label={t('Instituce (např. Udemy, Coursera)')} value={course.institution} onChange={(e) => handleArrayChange('courses', index, 'institution', e.target.value)} />
                      <Input label={t('Rok dokončení')} value={course.year} onChange={(e) => handleArrayChange('courses', index, 'year', e.target.value)} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'skills' && (
              <div className="space-y-4 animate-in fade-in">
                <div className="flex justify-between items-center border-b pb-2 mb-4">
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">{t('Dovednosti')}</h2>
                    <p className="text-xs text-gray-500 mt-1">{t('S pomocí posuvníku můžete nastavit svou úroveň (zobrazí se jako graf).')}</p>
                  </div>
                  <button onClick={() => addArrayItem('skills', { name: '', level: 80 })} className="p-1 bg-green-100 text-green-700 rounded hover:bg-green-200 shrink-0" title={t('Přidat dovednost')}><Plus size={20}/></button>
                </div>
                
                <div className="space-y-3">
                  {data.skills?.map((skill, index) => (
                    <div key={skill.id} className="flex flex-col bg-gray-50 p-3 rounded-lg border border-gray-200 group relative">
                      <button onClick={() => removeArrayItem('skills', skill.id)} className="absolute top-2 right-2 p-1 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity z-10"><Trash2 size={16}/></button>
                      <input
                        type="text"
                        value={skill.name}
                        onChange={(e) => handleArrayChange('skills', index, 'name', e.target.value)}
                        className="w-[90%] p-1.5 border border-gray-300 rounded text-sm focus:ring-blue-500 mb-2"
                        placeholder={t('Např. React, Komunikace, Angličtina C1...')}
                      />
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-gray-500 font-bold w-8">{skill.level || 50}%</span>
                        <input
                          type="range" min="0" max="100" step="5"
                          value={skill.level || 50}
                          onChange={(e) => handleArrayChange('skills', index, 'level', parseInt(e.target.value))}
                          className="flex-1 h-1.5 bg-gray-300 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* PRAVÝ PANEL: Náhled a exportní plocha */}
        <section className="flex-1 bg-gray-500 overflow-y-auto p-4 lg:p-8 flex justify-center lg:h-[calc(100vh-73px)]">
          
          <div className="relative w-full max-w-[210mm]">
            <div 
              id="resume-preview"
              style={getGlobalStyle()}
              className="bg-white shadow-2xl w-full min-h-[297mm] flex flex-col relative box-border"
            >
              
              {/* TÉMA: MODERNÍ */}
              {theme === 'modern' && (
                <div className={`flex flex-1 flex-col sm:flex-row ${data.design.modernSidebarPosition === 'right' ? 'sm:flex-row-reverse' : ''}`}>
                  <div style={{ backgroundColor: data.design.sidebarColor, color: '#ffffff' }} className="w-full sm:w-1/3 p-6 sm:p-8 flex flex-col">
                    {data.personal.photo && <div className="flex justify-center mb-6">{renderPhoto("w-32")}</div>}
                    <div className="mb-8">
                      <h1 style={{ ...getHeadingStyle(), color: '#ffffff' }} className="text-3xl uppercase tracking-wider mb-1 leading-tight">{data.personal.firstName} <br/><span style={{ color: data.design.accentColor }}>{data.personal.lastName}</span></h1>
                      <div className="text-sm tracking-widest uppercase opacity-80 border-b border-gray-500 pb-4 mb-4 mt-2">{data.personal.title}</div>
                    </div>
                    
                    <div className="space-y-4 mb-8 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                      <h3 style={{ color: data.design.accentColor }} className="uppercase font-bold tracking-wider mb-2 border-b border-gray-500/50 pb-1 text-sm">{t('Kontakt')}</h3>
                      <div className="break-words leading-relaxed">{data.personal.phone}</div>
                      <div className="break-words leading-relaxed">{data.personal.email}</div>
                      <div className="break-words leading-relaxed">{data.personal.address}</div>
                      {data.customLinks && data.customLinks.length > 0 && (
                        <div className="mt-4 space-y-1">
                          {data.customLinks.map((link) => link.url.trim() && (
                            <div key={link.id} className="break-words">
                              <a href={formatUrl(link.url)} target="_blank" rel="noreferrer" style={{ color: link.color }} className="hover:opacity-80 transition-opacity font-semibold">{link.label || displayUrl(link.url)}</a>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {data.skills && data.skills.length > 0 && (
                      <div className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                        <h3 style={{ color: data.design.accentColor }} className="uppercase font-bold tracking-wider mb-2 border-b border-gray-500/50 pb-1 text-sm">{t('Dovednosti')}</h3>
                        {renderSkills(true)}
                      </div>
                    )}
                  </div>
                  
                  <div className="w-full sm:w-2/3 p-6 sm:p-8 bg-white">
                    {data.personal.summary && (
                      <div className="mb-8 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                        <h2 style={{ ...getHeadingStyle(), ...getAccentBorder() }} className="text-xl uppercase border-b-2 pb-1 mb-3">{t('Profil')}</h2>
                        <p className="leading-relaxed opacity-90">{data.personal.summary}</p>
                      </div>
                    )}

                    {data.experience.length > 0 && (
                      <div className="mb-8">
                        <h2 style={{ ...getHeadingStyle(), ...getAccentBorder() }} className="text-xl uppercase border-b-2 pb-1 mb-4 avoid-break">{t('Pracovní zkušenosti')}</h2>
                        <div className="space-y-6">
                          {data.experience.map(exp => (
                            <div key={exp.id} className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                              <div className="flex justify-between items-baseline mb-1">
                                <h3 style={getHeadingStyle()} className="text-lg">{exp.title}</h3>
                                <span style={getAccentStyle()} className="text-sm whitespace-nowrap ml-2 opacity-90">{exp.startDate} – {showEnd(exp.endDate)}</span>
                              </div>
                              <div className="mb-2 opacity-80" style={{ fontWeight: data.design.bodyBold ? 'bold' : '600' }}>{exp.company}</div>
                              {exp.description && <p className="leading-relaxed opacity-90">{exp.description}</p>}
                              {exp.achievements && exp.achievements.length > 0 && (
                                <ul className="list-disc list-outside ml-5 mt-2 space-y-1 opacity-90 text-sm">
                                  {exp.achievements.map(ach => ach.name.trim() && <li key={ach.id} className="pl-1">{ach.name.trim()}</li>)}
                                </ul>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {data.education.length > 0 && (
                      <div>
                        <h2 style={{ ...getHeadingStyle(), ...getAccentBorder() }} className="text-xl uppercase border-b-2 pb-1 mb-4 avoid-break">{t('Vzdělání')}</h2>
                        <div className="space-y-5">
                          {data.education.map(edu => (
                            <div key={edu.id} className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                              <div className="flex justify-between items-baseline mb-1">
                                <h3 style={getHeadingStyle()} className="text-lg">{edu.degree}</h3>
                                <span style={getAccentStyle()} className="text-sm whitespace-nowrap ml-2 opacity-90">{edu.startDate} – {showEnd(edu.endDate)}</span>
                              </div>
                              <div className="opacity-80">{edu.school}</div>
                              {edu.description && <p className="mt-1 leading-relaxed opacity-90">{edu.description}</p>}
                              {edu.achievements && edu.achievements.length > 0 && (
                                <ul className="list-disc list-outside ml-5 mt-2 space-y-1 opacity-90 text-sm">
                                  {edu.achievements.map(ach => ach.name.trim() && <li key={ach.id} className="pl-1">{ach.name.trim()}</li>)}
                                </ul>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {data.courses && data.courses.length > 0 && (
                      <div className="mt-8">
                        <h2 style={{ ...getHeadingStyle(), ...getAccentBorder() }} className="text-xl uppercase border-b-2 pb-1 mb-4 avoid-break">{t('Kurzy a Certifikáty')}</h2>
                        <div className="space-y-4">
                          {data.courses.map(course => (
                            <div key={course.id} className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                              <h3 style={getHeadingStyle()} className="text-lg font-bold mb-1">{course.name}</h3>
                              <div className="flex justify-between items-baseline">
                                <span className="opacity-80 font-medium">{course.institution}</span>
                                <span style={getAccentStyle()} className="text-sm whitespace-nowrap ml-2">{course.year}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TÉMA: KLASICKÝ */}
              {theme === 'classic' && (
                <div className="p-10 flex-1">
                  <div className="text-center mb-8 border-b-2 pb-6 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid', ...getAccentBorder() }}>
                    {data.personal.photo && <div className="flex justify-center mb-5">{renderPhoto("w-32")}</div>}
                    <h1 style={getHeadingStyle()} className="text-4xl mb-2 uppercase tracking-wide">{data.personal.firstName} {data.personal.lastName}</h1>
                    <div className="text-xl opacity-80 mb-3" style={{ fontStyle: 'italic' }}>{data.personal.title}</div>
                    <div className="flex flex-wrap justify-center gap-4 opacity-90">
                      <span>{data.personal.address}</span><span>•</span><span>{data.personal.phone}</span><span>•</span><span>{data.personal.email}</span>
                      {data.customLinks?.map((link) => link.url.trim() && (
                        <React.Fragment key={link.id}>
                          <span>•</span>
                          <a href={formatUrl(link.url)} target="_blank" rel="noreferrer" style={{ color: link.color }} className="hover:underline font-semibold">{link.label || displayUrl(link.url)}</a>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>

                  {data.personal.summary && <div className="mb-6 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}><p className="text-justify leading-relaxed">{data.personal.summary}</p></div>}

                  {data.experience.length > 0 && (
                    <div className="mb-6">
                      <h2 style={{ ...getHeadingStyle(), borderBottomColor: '#d1d5db' }} className="text-lg uppercase tracking-widest border-b mb-4 pb-1 avoid-break">{t('Profesní zkušenosti')}</h2>
                      <div className="space-y-5">
                        {data.experience.map(exp => (
                          <div key={exp.id} className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                            <div className="flex justify-between items-baseline mb-1">
                              <span style={getHeadingStyle()} className="text-lg">{exp.title}, {exp.company}</span>
                              <span className="opacity-80">{exp.startDate} – {showEnd(exp.endDate)}</span>
                            </div>
                            {exp.description && <p className="mt-1 text-justify leading-relaxed">{exp.description}</p>}
                            {exp.achievements && exp.achievements.length > 0 && (
                              <ul className="list-disc list-outside ml-5 mt-2 space-y-1 opacity-90 text-sm">
                                {exp.achievements.map(ach => ach.name.trim() && <li key={ach.id} className="pl-1 text-justify">{ach.name.trim()}</li>)}
                              </ul>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {data.education.length > 0 && (
                    <div className="mb-6">
                      <h2 style={{ ...getHeadingStyle(), borderBottomColor: '#d1d5db' }} className="text-lg uppercase tracking-widest border-b mb-4 pb-1 avoid-break">{t('Vzdělání')}</h2>
                      <div className="space-y-4">
                        {data.education.map(edu => (
                          <div key={edu.id} className="mb-2 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                            <div className="flex justify-between items-baseline mb-1">
                              <div><span style={getHeadingStyle()} className="text-lg">{edu.degree}</span><span className="opacity-80"> — {edu.school}</span></div>
                              <span className="opacity-80">{edu.startDate} – {showEnd(edu.endDate)}</span>
                            </div>
                            {edu.description && <p className="mt-1 text-justify leading-relaxed">{edu.description}</p>}
                            {edu.achievements && edu.achievements.length > 0 && (
                              <ul className="list-disc list-outside ml-5 mt-2 space-y-1 opacity-90 text-sm">
                                {edu.achievements.map(ach => ach.name.trim() && <li key={ach.id} className="pl-1 text-justify">{ach.name.trim()}</li>)}
                              </ul>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {data.courses && data.courses.length > 0 && (
                    <div className="mb-6">
                      <h2 style={{ ...getHeadingStyle(), borderBottomColor: '#d1d5db' }} className="text-lg uppercase tracking-widest border-b mb-4 pb-1 avoid-break">{t('Kurzy')}</h2>
                      <div className="space-y-3">
                        {data.courses.map(course => (
                          <div key={course.id} className="mb-2 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                            <h3 style={getHeadingStyle()} className="text-lg font-bold mb-1">{course.name}</h3>
                            <div className="flex justify-between items-baseline">
                              <span className="opacity-80">{course.institution}</span>
                              <span style={getAccentStyle()} className="text-sm ml-2">{course.year}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {data.skills && data.skills.length > 0 && (
                    <div className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                      <h2 style={{ ...getHeadingStyle(), borderBottomColor: '#d1d5db' }} className="text-lg uppercase tracking-widest border-b mb-4 pb-1">{t('Dovednosti')}</h2>
                      {renderSkills(false)}
                    </div>
                  )}
                </div>
              )}

              {/* TÉMA: MINIMALISTICKÝ */}
              {theme === 'minimal' && (
                <div className="p-12 max-w-3xl mx-auto flex-1 w-full">
                  <header className="mb-12 flex justify-between items-start gap-6 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                    <div className="flex-1">
                      <h1 style={getHeadingStyle()} className="text-5xl tracking-tight mb-2">{data.personal.firstName} {data.personal.lastName}</h1>
                      <h2 style={{ color: data.design.accentColor }} className="text-xl mb-6">{data.personal.title}</h2>
                      <div className="flex flex-col space-y-1 opacity-80">
                        <span>{data.personal.email}</span><span>{data.personal.phone}</span><span>{data.personal.address}</span>
                        {data.customLinks?.map((link) => link.url.trim() && (
                          <a key={link.id} href={formatUrl(link.url)} target="_blank" rel="noreferrer" style={{ color: link.color }} className="hover:opacity-80 transition-colors font-medium">{link.label || displayUrl(link.url)}</a>
                        ))}
                      </div>
                    </div>
                    {data.personal.photo && <div className="shrink-0 pt-2">{renderPhoto("w-36")}</div>}
                  </header>

                  <div className="space-y-12">
                    {data.personal.summary && (
                      <section className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                        <h3 style={getAccentStyle()} className="text-xs uppercase tracking-widest mb-4">{t('Profil')}</h3>
                        <p className="leading-relaxed">{data.personal.summary}</p>
                      </section>
                    )}

                    {data.experience.length > 0 && (
                      <section>
                        <h3 style={{ ...getAccentStyle() }} className="text-xs uppercase tracking-widest mb-4 avoid-break">{t('Zkušenosti')}</h3>
                        <div className="space-y-8">
                          {data.experience.map(exp => (
                            <div key={exp.id} className="grid grid-cols-1 sm:grid-cols-4 gap-4 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                              <div className="opacity-70 pt-1">{exp.startDate} <br/> {showEnd(exp.endDate)}</div>
                              <div className="sm:col-span-3">
                                <h4 style={getHeadingStyle()} className="text-lg">{exp.title}</h4>
                                <div className="mb-2 opacity-80">{exp.company}</div>
                                {exp.description && <p className="leading-relaxed">{exp.description}</p>}
                                {exp.achievements && exp.achievements.length > 0 && (
                                  <ul className="list-disc list-outside ml-5 mt-3 space-y-1 opacity-90 text-sm">
                                    {exp.achievements.map(ach => ach.name.trim() && <li key={ach.id} className="pl-1">{ach.name.trim()}</li>)}
                                  </ul>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    {data.education.length > 0 && (
                      <section>
                        <h3 style={{ ...getAccentStyle() }} className="text-xs uppercase tracking-widest mb-4 avoid-break">{t('Vzdělání')}</h3>
                        <div className="space-y-8">
                          {data.education.map(edu => (
                            <div key={edu.id} className="grid grid-cols-1 sm:grid-cols-4 gap-4 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                              <div className="opacity-70 pt-1">{edu.startDate} <br/> {showEnd(edu.endDate)}</div>
                              <div className="sm:col-span-3">
                                <h4 style={getHeadingStyle()} className="text-lg">{edu.degree}</h4>
                                <div className="opacity-80">{edu.school}</div>
                                {edu.description && <p className="leading-relaxed mt-2">{edu.description}</p>}
                                {edu.achievements && edu.achievements.length > 0 && (
                                  <ul className="list-disc list-outside ml-5 mt-3 space-y-1 opacity-90 text-sm">
                                    {edu.achievements.map(ach => ach.name.trim() && <li key={ach.id} className="pl-1">{ach.name.trim()}</li>)}
                                  </ul>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    {data.courses && data.courses.length > 0 && (
                      <section>
                        <h3 style={{ ...getAccentStyle() }} className="text-xs uppercase tracking-widest mb-4 avoid-break">{t('Kurzy')}</h3>
                        <div className="space-y-6">
                          {data.courses.map(course => (
                            <div key={course.id} className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                              <div className="flex justify-between items-baseline mb-1">
                                <h4 style={getHeadingStyle()} className="text-lg font-bold">{course.name}</h4>
                                <span style={getAccentStyle()} className="text-sm font-semibold whitespace-nowrap ml-2">{course.year}</span>
                              </div>
                              <div className="opacity-80">{course.institution}</div>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    {data.skills && data.skills.length > 0 && (
                      <section className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                        <h3 style={getAccentStyle()} className="text-xs uppercase tracking-widest mb-4">{t('Dovednosti')}</h3>
                        {renderSkills(false)}
                      </section>
                    )}
                  </div>
                </div>
              )}

              {/* TÉMA: ELEGANTNÍ */}
              {theme === 'elegant' && (
                <div className="p-10 bg-white flex-1">
                  <header className="flex justify-between items-end border-b-2 pb-6 mb-8 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid', ...getAccentBorder() }}>
                    <div className="flex items-end gap-6">
                      {data.personal.photo && <div className="shrink-0">{renderPhoto("w-28")}</div>}
                      <div>
                        <h1 style={getHeadingStyle()} className="text-4xl uppercase tracking-widest mb-1 leading-none">{data.personal.firstName} {data.personal.lastName}</h1>
                        <h2 style={{ color: data.design.accentColor }} className="text-xl tracking-wider mt-2">{data.personal.title}</h2>
                      </div>
                    </div>
                    <div className="text-right text-sm space-y-1 opacity-80 pb-1">
                      <div>{data.personal.email}</div><div>{data.personal.phone}</div><div>{data.personal.address}</div>
                      {data.customLinks?.map((link) => link.url.trim() && (
                        <div key={link.id}><a href={formatUrl(link.url)} target="_blank" rel="noreferrer" style={{ color: link.color }} className="font-medium hover:opacity-80">{link.label || displayUrl(link.url)}</a></div>
                      ))}
                    </div>
                  </header>

                  <div className="space-y-8">
                    {data.personal.summary && (
                      <div className="flex flex-col sm:flex-row gap-4 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                        <div className="sm:w-1/4 shrink-0"><h3 style={{ color: data.design.accentColor }} className="uppercase font-bold tracking-widest text-sm">{t('Profil')}</h3></div>
                        <div className="sm:w-3/4"><p className="leading-relaxed opacity-90">{data.personal.summary}</p></div>
                      </div>
                    )}

                    {data.experience.length > 0 && (
                      <div className="flex flex-col sm:flex-row gap-4">
                        <div className="sm:w-1/4 shrink-0"><h3 style={{ color: data.design.accentColor }} className="uppercase font-bold tracking-widest text-sm avoid-break">{t('Zkušenosti')}</h3></div>
                        <div className="sm:w-3/4 space-y-6">
                          {data.experience.map(exp => (
                            <div key={exp.id} className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                              <div className="flex justify-between items-baseline mb-1">
                                <h4 style={getHeadingStyle()} className="text-lg">{exp.title}</h4>
                                <span className="text-sm opacity-70 whitespace-nowrap ml-2">{exp.startDate} – {showEnd(exp.endDate)}</span>
                              </div>
                              <div className="mb-2 font-medium opacity-80">{exp.company}</div>
                              {exp.description && <p className="leading-relaxed opacity-90">{exp.description}</p>}
                              {exp.achievements && exp.achievements.length > 0 && (
                                <ul className="list-disc list-outside ml-5 mt-2 space-y-1 opacity-90 text-sm">
                                  {exp.achievements.map(ach => ach.name.trim() && <li key={ach.id} className="pl-1">{ach.name.trim()}</li>)}
                                </ul>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {data.education.length > 0 && (
                      <div className="flex flex-col sm:flex-row gap-4">
                        <div className="sm:w-1/4 shrink-0"><h3 style={{ color: data.design.accentColor }} className="uppercase font-bold tracking-widest text-sm avoid-break">{t('Vzdělání')}</h3></div>
                        <div className="sm:w-3/4 space-y-5">
                          {data.education.map(edu => (
                            <div key={edu.id} className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                              <div className="flex justify-between items-baseline mb-1">
                                <h4 style={getHeadingStyle()} className="text-lg">{edu.degree}</h4>
                                <span className="text-sm opacity-70 whitespace-nowrap ml-2">{edu.startDate} – {showEnd(edu.endDate)}</span>
                              </div>
                              <div className="opacity-80">{edu.school}</div>
                              {edu.description && <p className="leading-relaxed opacity-90 mt-1">{edu.description}</p>}
                              {edu.achievements && edu.achievements.length > 0 && (
                                <ul className="list-disc list-outside ml-5 mt-2 space-y-1 opacity-90 text-sm">
                                  {edu.achievements.map(ach => ach.name.trim() && <li key={ach.id} className="pl-1">{ach.name.trim()}</li>)}
                                </ul>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {data.skills && data.skills.length > 0 && (
                      <div className="flex flex-col sm:flex-row gap-4 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                        <div className="sm:w-1/4 shrink-0"><h3 style={{ color: data.design.accentColor }} className="uppercase font-bold tracking-widest text-sm">{t('Dovednosti')}</h3></div>
                        <div className="sm:w-3/4">{renderSkills(false)}</div>
                      </div>
                    )}

                    {data.courses && data.courses.length > 0 && (
                      <div className="flex flex-col sm:flex-row gap-4">
                        <div className="sm:w-1/4 shrink-0"><h3 style={{ color: data.design.accentColor }} className="uppercase font-bold tracking-widest text-sm avoid-break">{t('Kurzy')}</h3></div>
                        <div className="sm:w-3/4 space-y-4">
                          {data.courses.map(course => (
                            <div key={course.id} className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                              <h4 style={getHeadingStyle()} className="text-lg font-bold mb-1">{course.name}</h4>
                              <div className="flex justify-between items-baseline">
                                <span className="opacity-80">{course.institution}</span>
                                <span className="text-sm opacity-70 whitespace-nowrap ml-2">{course.year}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TÉMA: KREATIVNÍ */}
              {theme === 'creative' && (
                <div className="flex flex-col flex-1 bg-white">
                  <div style={{ backgroundColor: data.design.sidebarColor, pageBreakInside: 'avoid', breakInside: 'avoid' }} className="relative text-center px-8 pt-12 pb-16 avoid-break">
                    <h1 style={{ color: '#ffffff' }} className="text-4xl font-bold uppercase tracking-wider mb-2">{data.personal.firstName} {data.personal.lastName}</h1>
                    <div style={{ color: data.design.accentColor }} className="text-xl tracking-wide font-medium">{data.personal.title}</div>
                    {data.personal.photo && <div className="absolute left-1/2 bottom-0 transform -translate-x-1/2 translate-y-1/2 z-10">{renderPhoto("w-32 h-32 border-[4px] border-white")}</div>}
                  </div>

                  <div className={`flex-1 grid grid-cols-1 sm:grid-cols-3 gap-8 px-8 ${data.personal.photo ? 'pt-24' : 'pt-10'} pb-10`}>
                    <div className="sm:col-span-2 space-y-8">
                      {data.personal.summary && (
                        <div className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                          <h2 style={{ ...getHeadingStyle(), ...getAccentBorder() }} className="text-xl uppercase border-b-2 pb-1 mb-3 avoid-break">{t('Profil')}</h2>
                          <p className="leading-relaxed opacity-90">{data.personal.summary}</p>
                        </div>
                      )}

                      {data.experience.length > 0 && (
                        <div>
                          <h2 style={{ ...getHeadingStyle(), ...getAccentBorder() }} className="text-xl uppercase border-b-2 pb-1 mb-4 avoid-break">{t('Pracovní zkušenosti')}</h2>
                          <div className="space-y-6">
                            {data.experience.map(exp => (
                              <div key={exp.id} className="relative pl-4 border-l-2 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid', borderColor: data.design.accentColor }}>
                                <div className="absolute w-3 h-3 rounded-full -left-[7px] top-1.5" style={{ backgroundColor: data.design.accentColor }}></div>
                                <div className="flex justify-between items-baseline mb-1">
                                  <h3 style={getHeadingStyle()} className="text-lg font-bold">{exp.title}</h3>
                                  <span style={getAccentStyle()} className="text-sm font-medium whitespace-nowrap ml-2">{exp.startDate} – {showEnd(exp.endDate)}</span>
                                </div>
                                <div className="mb-2 opacity-80 font-medium">{exp.company}</div>
                                {exp.description && <p className="leading-relaxed opacity-90">{exp.description}</p>}
                                {exp.achievements && exp.achievements.length > 0 && (
                                  <ul className="list-disc list-outside ml-5 mt-2 space-y-1 opacity-90 text-sm">
                                    {exp.achievements.map(ach => ach.name.trim() && <li key={ach.id} className="pl-1">{ach.name.trim()}</li>)}
                                  </ul>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {data.education.length > 0 && (
                        <div>
                          <h2 style={{ ...getHeadingStyle(), ...getAccentBorder() }} className="text-xl uppercase border-b-2 pb-1 mb-4 avoid-break">{t('Vzdělání')}</h2>
                          <div className="space-y-5">
                            {data.education.map(edu => (
                              <div key={edu.id} className="relative pl-4 border-l-2 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid', borderColor: data.design.accentColor }}>
                                <div className="absolute w-3 h-3 rounded-full -left-[7px] top-1.5" style={{ backgroundColor: data.design.accentColor }}></div>
                                <div className="flex justify-between items-baseline mb-1">
                                  <h3 style={getHeadingStyle()} className="text-lg font-bold">{edu.degree}</h3>
                                  <span style={getAccentStyle()} className="text-sm font-medium whitespace-nowrap ml-2">{edu.startDate} – {showEnd(edu.endDate)}</span>
                                </div>
                                <div className="opacity-80 font-medium">{edu.school}</div>
                                {edu.description && <p className="mt-1 leading-relaxed opacity-90">{edu.description}</p>}
                                {edu.achievements && edu.achievements.length > 0 && (
                                  <ul className="list-disc list-outside ml-5 mt-2 space-y-1 opacity-90 text-sm">
                                    {edu.achievements.map(ach => ach.name.trim() && <li key={ach.id} className="pl-1">{ach.name.trim()}</li>)}
                                  </ul>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="space-y-8 bg-gray-50 p-6 rounded-xl border border-gray-100">
                      <div className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                        <h3 style={{ ...getHeadingStyle(), ...getAccentBorder() }} className="text-lg uppercase border-b-2 pb-1 mb-4">{t('Kontakt')}</h3>
                        <div className="space-y-3 opacity-90 text-sm">
                          <div className="break-words">{data.personal.phone}</div>
                          <div className="break-words">{data.personal.email}</div>
                          <div className="break-words">{data.personal.address}</div>
                          {data.customLinks?.map((link) => link.url.trim() && (
                            <div key={link.id} className="break-words pt-1"><a href={formatUrl(link.url)} target="_blank" rel="noreferrer" style={{ color: link.color }} className="font-semibold hover:opacity-80">{link.label || displayUrl(link.url)}</a></div>
                          ))}
                        </div>
                      </div>

                      {data.skills && data.skills.length > 0 && (
                        <div className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                          <h3 style={{ ...getHeadingStyle(), ...getAccentBorder() }} className="text-lg uppercase border-b-2 pb-1 mb-4">{t('Dovednosti')}</h3>
                          {renderSkills(false)}
                        </div>
                      )}

                      {data.courses && data.courses.length > 0 && (
                        <div>
                          <h3 style={{ ...getHeadingStyle(), ...getAccentBorder() }} className="text-lg uppercase border-b-2 pb-1 mb-4 avoid-break">{t('Kurzy')}</h3>
                          <div className="space-y-4">
                            {data.courses.map(course => (
                              <div key={course.id} className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                                <h4 style={getHeadingStyle()} className="font-bold text-sm mb-1">{course.name}</h4>
                                <div className="flex justify-between items-baseline">
                                  <span className="text-sm opacity-90">{course.institution}</span>
                                  <span style={getAccentStyle()} className="text-xs whitespace-nowrap ml-2">{course.year}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TÉMA: ICONIC (S ikonami u nadpisů) */}
              {theme === 'iconic' && (
                <div className="p-10 bg-white flex-1">
                  <header className="mb-10 text-center avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                    {data.personal.photo && <div className="flex justify-center mb-6">{renderPhoto("w-32")}</div>}
                    <h1 style={getHeadingStyle()} className="text-4xl font-bold uppercase tracking-wider mb-2">{data.personal.firstName} {data.personal.lastName}</h1>
                    <h2 style={{ color: data.design.accentColor }} className="text-xl tracking-wide font-medium">{data.personal.title}</h2>
                    
                    <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 mt-5 text-sm opacity-80 font-medium">
                      {data.personal.phone && <span className="flex items-center gap-1.5"><Phone size={14} style={getAccentStyle()}/> {data.personal.phone}</span>}
                      {data.personal.email && <span className="flex items-center gap-1.5"><Mail size={14} style={getAccentStyle()}/> {data.personal.email}</span>}
                      {data.personal.address && <span className="flex items-center gap-1.5"><MapPin size={14} style={getAccentStyle()}/> {data.personal.address}</span>}
                      {data.customLinks?.map((link) => link.url.trim() && (
                        <span key={link.id} className="flex items-center gap-1.5">
                          <Link2 size={14} style={{ color: link.color }}/>
                          <a href={formatUrl(link.url)} target="_blank" rel="noreferrer" style={{ color: link.color }} className="hover:opacity-80 transition-colors">
                            {link.label || displayUrl(link.url)}
                          </a>
                        </span>
                      ))}
                    </div>
                  </header>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-10">
                    <div className="sm:col-span-2 space-y-8">
                      {data.personal.summary && (
                        <div className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                          <div className="flex items-center gap-3 mb-4 border-b-2 pb-2" style={getAccentBorder()}>
                            <User size={24} style={getAccentStyle()}/>
                            <h2 style={getHeadingStyle()} className="text-xl uppercase font-bold tracking-widest m-0">{t('Profil')}</h2>
                          </div>
                          <p className="leading-relaxed opacity-90">{data.personal.summary}</p>
                        </div>
                      )}

                      {data.experience.length > 0 && (
                        <div>
                          <div className="flex items-center gap-3 mb-4 border-b-2 pb-2 avoid-break" style={{ ...getAccentBorder() }}>
                            <Briefcase size={24} style={getAccentStyle()}/>
                            <h2 style={getHeadingStyle()} className="text-xl uppercase font-bold tracking-widest m-0">{t('Zkušenosti')}</h2>
                          </div>
                          <div className="space-y-6">
                            {data.experience.map(exp => (
                              <div key={exp.id} className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                                <div className="flex justify-between items-baseline mb-1">
                                  <h3 style={getHeadingStyle()} className="text-lg font-bold">{exp.title}</h3>
                                  <span className="text-sm font-medium px-2 py-0.5 rounded bg-gray-100" style={getAccentStyle()}>{exp.startDate} – {showEnd(exp.endDate)}</span>
                                </div>
                                <div className="mb-2 opacity-80 font-medium">{exp.company}</div>
                                {exp.description && <p className="leading-relaxed opacity-90">{exp.description}</p>}
                                {exp.achievements && exp.achievements.length > 0 && (
                                  <ul className="list-disc list-outside ml-5 mt-2 space-y-1 opacity-90 text-sm">
                                    {exp.achievements.map(ach => ach.name.trim() && <li key={ach.id} className="pl-1">{ach.name.trim()}</li>)}
                                  </ul>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {data.education.length > 0 && (
                        <div>
                          <div className="flex items-center gap-3 mb-4 border-b-2 pb-2 avoid-break" style={{ ...getAccentBorder() }}>
                            <GraduationCap size={24} style={getAccentStyle()}/>
                            <h2 style={getHeadingStyle()} className="text-xl uppercase font-bold tracking-widest m-0">{t('Vzdělání')}</h2>
                          </div>
                          <div className="space-y-5">
                            {data.education.map(edu => (
                              <div key={edu.id} className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                                <div className="flex justify-between items-baseline mb-1">
                                  <h3 style={getHeadingStyle()} className="text-lg font-bold">{edu.degree}</h3>
                                  <span className="text-sm font-medium px-2 py-0.5 rounded bg-gray-100" style={getAccentStyle()}>{edu.startDate} – {showEnd(edu.endDate)}</span>
                                </div>
                                <div className="opacity-80 font-medium">{edu.school}</div>
                                {edu.description && <p className="leading-relaxed opacity-90">{edu.description}</p>}
                                {edu.achievements && edu.achievements.length > 0 && (
                                  <ul className="list-disc list-outside ml-5 mt-2 space-y-1 opacity-90 text-sm">
                                    {edu.achievements.map(ach => ach.name.trim() && <li key={ach.id} className="pl-1">{ach.name.trim()}</li>)}
                                  </ul>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="space-y-8">
                      {data.skills && data.skills.length > 0 && (
                        <div className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                          <div className="flex items-center gap-3 mb-4 border-b-2 pb-2" style={getAccentBorder()}>
                            <Wrench size={24} style={getAccentStyle()}/>
                            <h2 style={getHeadingStyle()} className="text-xl uppercase font-bold tracking-widest m-0">{t('Dovednosti')}</h2>
                          </div>
                          {renderSkills(false)}
                        </div>
                      )}

                      {data.courses && data.courses.length > 0 && (
                        <div>
                          <div className="flex items-center gap-3 mb-4 border-b-2 pb-2 avoid-break" style={{ ...getAccentBorder() }}>
                            <BookOpen size={24} style={getAccentStyle()}/>
                            <h2 style={getHeadingStyle()} className="text-xl uppercase font-bold tracking-widest m-0">{t('Kurzy')}</h2>
                          </div>
                          <div className="space-y-4">
                            {data.courses.map(course => (
                              <div key={course.id} className="bg-gray-50 p-3 rounded-lg border border-gray-100 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                                <h4 style={getHeadingStyle()} className="font-bold text-sm mb-1">{course.name}</h4>
                                <div className="flex justify-between items-baseline">
                                  <span className="text-sm opacity-90">{course.institution}</span>
                                  <span style={getAccentStyle()} className="text-xs whitespace-nowrap ml-2">{course.year}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TÉMA: TECHNICKÝ */}
              {theme === 'technical' && (
                <div className={`flex flex-1 flex-col sm:flex-row ${data.design.modernSidebarPosition === 'right' ? 'sm:flex-row-reverse' : ''}`}>
                  <div style={{ backgroundColor: data.design.sidebarColor, color: '#ffffff' }} className="w-full sm:w-[35%] p-6 sm:p-8 flex flex-col">
                    {data.personal.photo && <div className="flex justify-center mb-8 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>{renderPhoto("w-40")}</div>}
                    
                    <div className="mb-10 text-center sm:text-left avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                      <h1 style={{ ...getHeadingStyle(), color: '#ffffff' }} className="text-3xl font-bold uppercase tracking-wider mb-2 leading-tight">
                        {data.personal.firstName} {data.personal.lastName}
                      </h1>
                      <div style={{ color: data.design.accentColor }} className="text-base tracking-widest uppercase font-semibold">
                        {data.personal.title}
                      </div>
                    </div>
                    
                    <div className="space-y-4 mb-10 text-sm avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                      <h3 style={{ color: data.design.accentColor }} className="uppercase font-bold tracking-widest mb-3 border-b border-gray-500/50 pb-2">{t('Kontakt')}</h3>
                      <div className="flex items-center gap-3"><Phone size={16} className="opacity-70"/><span className="break-words leading-relaxed">{data.personal.phone}</span></div>
                      <div className="flex items-center gap-3"><Mail size={16} className="opacity-70"/><span className="break-words leading-relaxed">{data.personal.email}</span></div>
                      <div className="flex items-center gap-3"><MapPin size={16} className="opacity-70"/><span className="break-words leading-relaxed">{data.personal.address}</span></div>
                      
                      {data.customLinks && data.customLinks.length > 0 && (
                        <div className="pt-2 space-y-3 mt-4 border-t border-gray-500/50">
                          {data.customLinks.map((link) => link.url.trim() && (
                            <div key={link.id} className="flex items-center gap-3 break-words">
                              <Link2 size={16} style={{ color: link.color }}/>
                              <a href={formatUrl(link.url)} target="_blank" rel="noreferrer" style={{ color: link.color }} className="hover:opacity-80 font-semibold">{link.label || displayUrl(link.url)}</a>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {data.skills && data.skills.length > 0 && (
                      <div className="avoid-break mt-6" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                        <h3 style={{ color: data.design.accentColor }} className="uppercase font-bold tracking-widest mb-4 border-b border-gray-500/50 pb-2 text-sm">{t('Technické dovednosti')}</h3>
                        {renderSkills(true)}
                      </div>
                    )}
                  </div>
                  
                  <div className="w-full sm:w-[65%] p-6 sm:p-10 bg-gray-50">
                    {data.personal.summary && (
                      <div className="mb-10 bg-white p-6 rounded-xl shadow-sm border border-gray-100 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                        <h2 style={{ ...getHeadingStyle(), ...getAccentBorder() }} className="text-xl uppercase font-bold border-b-2 pb-2 mb-4 flex items-center gap-2"><User size={20} style={getAccentStyle()}/> {t('O mně')}</h2>
                        <p className="leading-relaxed opacity-90">{data.personal.summary}</p>
                      </div>
                    )}

                    {data.experience.length > 0 && (
                      <div className="mb-10 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <h2 style={{ ...getHeadingStyle(), ...getAccentBorder(), pageBreakInside: 'avoid', breakInside: 'avoid' }} className="text-xl uppercase font-bold border-b-2 pb-2 mb-6 flex items-center gap-2 avoid-break"><Briefcase size={20} style={getAccentStyle()}/> {t('Pracovní zkušenosti')}</h2>
                        <div className="space-y-8">
                          {data.experience.map(exp => (
                            <div key={exp.id} className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                              <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-1">
                                <h3 style={getHeadingStyle()} className="text-lg font-bold">{exp.title}</h3>
                                <span className="text-xs font-bold uppercase tracking-wider px-2 py-1 rounded bg-gray-100 mt-1 sm:mt-0" style={getAccentStyle()}>{exp.startDate} – {showEnd(exp.endDate)}</span>
                              </div>
                              <div className="mb-3 opacity-80 text-sm font-medium">{exp.company}</div>
                              {exp.description && <p className="leading-relaxed opacity-90">{exp.description}</p>}
                              {exp.achievements && exp.achievements.length > 0 && (
                                <ul className="list-disc list-outside ml-5 mt-3 space-y-1 opacity-90 text-sm">
                                  {exp.achievements.map(ach => ach.name.trim() && <li key={ach.id} className="pl-1">{ach.name.trim()}</li>)}
                                </ul>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {data.education.length > 0 && (
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                          <h2 style={{ ...getHeadingStyle(), ...getAccentBorder(), pageBreakInside: 'avoid', breakInside: 'avoid' }} className="text-xl uppercase font-bold border-b-2 pb-2 mb-6 flex items-center gap-2 avoid-break"><GraduationCap size={20} style={getAccentStyle()}/> {t('Vzdělání')}</h2>
                          <div className="space-y-6">
                            {data.education.map(edu => (
                              <div key={edu.id} className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                                <h3 style={getHeadingStyle()} className="text-base font-bold leading-tight mb-1">{edu.degree}</h3>
                                <div className="opacity-80 text-sm mb-1 font-medium">{edu.school}</div>
                                <span className="text-xs font-semibold opacity-70 block mb-2">{edu.startDate} – {showEnd(edu.endDate)}</span>
                                {edu.description && <p className="text-sm leading-relaxed opacity-90">{edu.description}</p>}
                                {edu.achievements && edu.achievements.length > 0 && (
                                  <ul className="list-disc list-outside ml-4 mt-2 space-y-1 opacity-90 text-xs">
                                    {edu.achievements.map(ach => ach.name.trim() && <li key={ach.id} className="pl-1">{ach.name.trim()}</li>)}
                                  </ul>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {data.courses && data.courses.length > 0 && (
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                          <h2 style={{ ...getHeadingStyle(), ...getAccentBorder(), pageBreakInside: 'avoid', breakInside: 'avoid' }} className="text-xl uppercase font-bold border-b-2 pb-2 mb-6 flex items-center gap-2 avoid-break"><BookOpen size={20} style={getAccentStyle()}/> {t('Kurzy')}</h2>
                          <div className="space-y-5">
                            {data.courses.map(course => (
                              <div key={course.id} className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                                <h3 style={getHeadingStyle()} className="text-base font-bold leading-tight mb-1">{course.name}</h3>
                                <div className="flex justify-between items-baseline">
                                  <span className="opacity-80 text-sm font-medium">{course.institution}</span>
                                  <span className="text-xs uppercase tracking-wider ml-2" style={getAccentStyle()}>{course.year}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TÉMA: KREATIVNÍ S IKONAMI (HYBRID) */}
              {theme === 'creative-iconic' && (
                <div className="flex flex-col flex-1 bg-white">
                  <div style={{ backgroundColor: data.design.sidebarColor, pageBreakInside: 'avoid', breakInside: 'avoid' }} className="relative text-center px-8 pt-12 pb-16 avoid-break">
                    <h1 style={{ color: '#ffffff' }} className="text-4xl font-bold uppercase tracking-wider mb-2">
                      {data.personal.firstName} {data.personal.lastName}
                    </h1>
                    <div style={{ color: data.design.accentColor }} className="text-xl tracking-wide font-medium">
                      {data.personal.title}
                    </div>
                    
                    {data.personal.photo && (
                      <div className="absolute left-1/2 bottom-0 transform -translate-x-1/2 translate-y-1/2 z-10">
                        {renderPhoto("w-32 h-32 border-[4px] border-white")}
                      </div>
                    )}
                  </div>

                  <div className={`flex-1 grid grid-cols-1 sm:grid-cols-3 gap-8 px-8 ${data.personal.photo ? 'pt-24' : 'pt-10'} pb-10`}>
                    
                    <div className="sm:col-span-2 space-y-8">
                      {data.personal.summary && (
                        <div className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                          <div className="flex items-center gap-3 mb-4 border-b-2 pb-2" style={getAccentBorder()}>
                            <User size={24} style={getAccentStyle()}/>
                            <h2 style={getHeadingStyle()} className="text-xl uppercase font-bold tracking-widest m-0">{t('Profil')}</h2>
                          </div>
                          <p className="leading-relaxed opacity-90">{data.personal.summary}</p>
                        </div>
                      )}

                      {data.experience.length > 0 && (
                        <div>
                          <div className="flex items-center gap-3 mb-4 border-b-2 pb-2 avoid-break" style={{ ...getAccentBorder() }}>
                            <Briefcase size={24} style={getAccentStyle()}/>
                            <h2 style={getHeadingStyle()} className="text-xl uppercase font-bold tracking-widest m-0">{t('Pracovní zkušenosti')}</h2>
                          </div>
                          <div className="space-y-6">
                            {data.experience.map(exp => (
                              <div key={exp.id} className="relative pl-4 border-l-2 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid', borderColor: data.design.accentColor }}>
                                <div className="absolute w-3 h-3 rounded-full -left-[7px] top-1.5" style={{ backgroundColor: data.design.accentColor }}></div>
                                <div className="flex justify-between items-baseline mb-1">
                                  <h3 style={getHeadingStyle()} className="text-lg font-bold">{exp.title}</h3>
                                  <span style={getAccentStyle()} className="text-sm font-medium whitespace-nowrap ml-2">
                                    {exp.startDate} – {showEnd(exp.endDate)}
                                  </span>
                                </div>
                                <div className="mb-2 opacity-80 font-medium">{exp.company}</div>
                                {exp.description && <p className="leading-relaxed opacity-90">{exp.description}</p>}
                                {exp.achievements && exp.achievements.length > 0 && (
                                  <ul className="list-disc list-outside ml-5 mt-2 space-y-1 opacity-90 text-sm">
                                    {exp.achievements.map(ach => ach.name.trim() && <li key={ach.id} className="pl-1">{ach.name.trim()}</li>)}
                                  </ul>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {data.education.length > 0 && (
                        <div>
                          <div className="flex items-center gap-3 mb-4 border-b-2 pb-2 avoid-break" style={{ ...getAccentBorder() }}>
                            <GraduationCap size={24} style={getAccentStyle()}/>
                            <h2 style={getHeadingStyle()} className="text-xl uppercase font-bold tracking-widest m-0">{t('Vzdělání')}</h2>
                          </div>
                          <div className="space-y-5">
                            {data.education.map(edu => (
                              <div key={edu.id} className="relative pl-4 border-l-2 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid', borderColor: data.design.accentColor }}>
                                <div className="absolute w-3 h-3 rounded-full -left-[7px] top-1.5" style={{ backgroundColor: data.design.accentColor }}></div>
                                <div className="flex justify-between items-baseline mb-1">
                                  <h3 style={getHeadingStyle()} className="text-lg font-bold">{edu.degree}</h3>
                                  <span style={getAccentStyle()} className="text-sm font-medium whitespace-nowrap ml-2">
                                    {edu.startDate} – {showEnd(edu.endDate)}
                                  </span>
                                </div>
                                <div className="opacity-80 font-medium">{edu.school}</div>
                                {edu.description && <p className="mt-1 leading-relaxed opacity-90">{edu.description}</p>}
                                {edu.achievements && edu.achievements.length > 0 && (
                                  <ul className="list-disc list-outside ml-5 mt-2 space-y-1 opacity-90 text-sm">
                                    {edu.achievements.map(ach => ach.name.trim() && <li key={ach.id} className="pl-1">{ach.name.trim()}</li>)}
                                  </ul>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="space-y-8 bg-gray-50 p-6 rounded-xl border border-gray-100">
                      <div className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                        <div className="flex items-center gap-3 mb-4 border-b-2 pb-2" style={getAccentBorder()}>
                          <MapPin size={20} style={getAccentStyle()}/>
                          <h3 style={getHeadingStyle()} className="text-lg uppercase font-bold tracking-widest m-0">{t('Kontakt')}</h3>
                        </div>
                        <div className="space-y-3 opacity-90 text-sm">
                          <div className="flex items-start gap-2">
                            <Phone size={16} className="mt-0.5 shrink-0" style={getAccentStyle()}/>
                            <span className="break-words font-medium">{data.personal.phone}</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <Mail size={16} className="mt-0.5 shrink-0" style={getAccentStyle()}/>
                            <span className="break-words font-medium">{data.personal.email}</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <MapPin size={16} className="mt-0.5 shrink-0" style={getAccentStyle()}/>
                            <span className="break-words font-medium">{data.personal.address}</span>
                          </div>
                          {data.customLinks?.map((link) => link.url.trim() && (
                            <div key={link.id} className="flex items-start gap-2 break-words pt-1 border-t border-gray-200">
                              <Link2 size={16} className="mt-0.5 shrink-0" style={{ color: link.color }}/>
                              <a href={formatUrl(link.url)} target="_blank" rel="noreferrer" style={{ color: link.color }} className="font-bold hover:opacity-80">
                                {link.label || displayUrl(link.url)}
                              </a>
                            </div>
                          ))}
                        </div>
                      </div>

                      {data.skills && data.skills.length > 0 && (
                        <div className="avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                          <div className="flex items-center gap-3 mb-4 border-b-2 pb-2" style={getAccentBorder()}>
                            <Wrench size={20} style={getAccentStyle()}/>
                            <h3 style={getHeadingStyle()} className="text-lg uppercase font-bold tracking-widest m-0">{t('Dovednosti')}</h3>
                          </div>
                          {renderSkills(false)}
                        </div>
                      )}

                      {data.courses && data.courses.length > 0 && (
                        <div>
                          <div className="flex items-center gap-3 mb-4 border-b-2 pb-2 avoid-break" style={{ ...getAccentBorder() }}>
                            <BookOpen size={20} style={getAccentStyle()}/>
                            <h3 style={getHeadingStyle()} className="text-lg uppercase font-bold tracking-widest m-0">{t('Kurzy')}</h3>
                          </div>
                          <div className="space-y-4">
                            {data.courses.map(course => (
                              <div key={course.id} className="bg-gray-50 p-3 rounded-lg border border-gray-100 avoid-break" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                                <h4 style={getHeadingStyle()} className="font-bold text-sm mb-1">{course.name}</h4>
                                <div className="flex justify-between items-baseline">
                                  <span className="text-sm opacity-90">{course.institution}</span>
                                  <span className="text-xs uppercase tracking-wider ml-2" style={getAccentStyle()}>{course.year}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                  </div>
                </div>
              )}
            </div>

            {/* VIZUÁLNÍ VODÍTKA PRO OŘEZ STRÁNEK */}
            {showGuides && (
              <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-50 overflow-hidden">
                {Array.from({ length: 10 }).map((_, i) => {
                  const topPosition = (i + 1) * 1122.943;
                  return (
                    <div key={i} className="absolute left-0 w-full border-t-2 border-dashed border-red-500 flex justify-start pl-4" style={{ top: `${topPosition}px` }}>
                      <span className="bg-red-500 text-white text-[11px] font-bold px-3 py-1 rounded-b-md shadow-sm">
                        {t('Ořez strany {n} (Konec A4 stránky)', { n: i + 1 })}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}