"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState } from "react";
const en = {
  overview: "Demo overview",
  observatory: "Groundwater observatory",
  library: "Scientific library",
  assistant: "AI research assistant",
  simulator: "Scenario simulator",
  infrastructure: "Infrastructure",
  research: "RESEARCH WORKSPACE",
  independent: "Independent research prototype",
  disclaimer: "Not an official IWRI or UM6P product.",
  language: "Language",
  theme: "Switch color theme",
  local: "LOCAL FIRST",
  loading: "Loading verified data…",
  retry: "Retry",
  noData: "No records match this selection.",
  exportCsv: "Export CSV",
  from: "From",
  through: "Through",
  reset: "Reset filters",
  modeled: "Gridded estimate",
  synthetic: "Synthetic",
  source: "Source & provenance",
  environmentTitle: "A clearer view of groundwater context.",
  environmentDescription:
    "Explore public climate estimates for the Al-Haouz–Mejjate research case study. Climate data provides context; it is not a measurement of groundwater.",
  records: "Daily records",
  precipitation: "Precipitation",
  temperature: "Air temperature",
  totalRain: "Total precipitation",
  meanTemp: "Mean temperature",
  coverage: "Selected coverage",
  mapTitle: "Study-area context",
  mapHelp:
    "Map marker identifies the climate query point, not a monitoring station. No official aquifer boundary is shown.",
  mapError:
    "The map cannot load in this browser or network. Coordinates and provenance remain available below.",
  gridPoint: "Climate query point · not a well",
  legend: "NASA POWER daily estimates",
  dataTable: "Daily environmental records",
  date: "Date",
  quality: "Quality",
  missing: "Missing",
  available: "Available",
  libraryTitle: "Build a traceable research collection.",
  libraryDescription:
    "Upload documents you have permission to process. Text is indexed locally, with page-level evidence retained for every citation.",
  upload: "Upload & index",
  file: "PDF or TXT document",
  title: "Document title",
  doi: "DOI (optional)",
  sourceUrl: "Source URL (optional)",
  license: "License / permission",
  permission: "I have permission to process this document locally.",
  uploading: "Extracting and indexing…",
  emptyLibrary: "No documents yet. Upload a permitted PDF or TXT to begin.",
  pages: "pages",
  chunks: "chunks",
  viewPassages: "View passages",
  passages: "Supporting passages",
  close: "Close passages",
  page: "Page",
  assistantTitle: "Ask with evidence, not assumptions.",
  assistantDescription:
    "The local assistant answers from your indexed documents. Unsupported questions should receive an explicit abstention.",
  question: "Research question",
  ask: "Ask local assistant",
  thinking: "Retrieving evidence and generating locally…",
  allDocuments: "All indexed documents",
  scope: "Document scope",
  clearMessage: "Clear message",
  newConversation: "Clear view",
  historyNote:
    "Conversation history is stored in the local project database and this browser session. Clearing the view does not delete stored conversations. Document excerpts remain untrusted source material.",
  sources: "Retrieved sources",
  viewSource: "Open supporting passage",
  abstained: "Abstained · insufficient evidence",
  grounded: "Answer with retrieved evidence",
  generatedAnswer: "Generated scientific answer · verify citations",
  fallbackExcerpt: "Source excerpt · not a generated answer",
  noSources: "No supporting passages returned.",
  noInference: "No answer generation performed",
  model: "Model",
  latency: "Latency",
  simulatorTitle: "Explore a transparent water balance.",
  simulatorDescription:
    "An educational conceptual model, not a calibrated groundwater forecast. Inputs are scenario assumptions, not measured aquifer parameters.",
  rainInput: "Annual precipitation (mm)",
  coefficient: "Recharge coefficient (0–1)",
  area: "Scenario area (km²)",
  pumping: "Annual extraction (m³)",
  inflow: "Additional annual inflow (m³)",
  discharge: "Other annual discharge (m³)",
  outflow: "Annual outflow (m³)",
  years: "Simulation period (years)",
  calculate: "Calculate scenario",
  calculating: "Calculating…",
  recharge: "Estimated annual recharge",
  balance: "Net annual storage balance",
  cumulative: "Cumulative storage change",
  assumptions: "Model assumptions",
  equation: "ΔS = Recharge + Inflow − Pumping − Other discharge − Outflow",
  compare: "Saved comparison",
  saveComparison: "Save as comparison",
  clearComparison: "Clear comparison",
  sensitivity: "Recharge sensitivity",
  sensitivityHelp:
    "Compare the net balance at 80%, 100% and 120% of the recharge coefficient (capped at 1).",
  infraTitle: "Understand the local runtime.",
  infraDescription:
    "Measured service availability and reported configuration. No inference performance is fabricated.",
  refresh: "Refresh status",
  ollama: "Ollama local inference",
  online: "Available",
  offline: "Unavailable",
  embedding: "Embedding model",
  database: "Database",
  hardware: "Hardware reported by backend",
  models: "Installed models",
  noModels: "No local models reported.",
  infraHelp:
    "A configured model name does not prove it is installed. Benchmarks and SLURM paths require separate execution evidence.",
  planned: "Planned, not interactive",
  plannedList: "Offline mobile · Drupal CMS · Cluster execution · MODFLOW",
  mapLayer: "Show basemap",
  geojson: "Export GeoJSON",
  csvImport: "Import environmental CSV",
  csvHelp:
    "Columns: date, precipitation_mm, temperature_c. Imported records must carry their own source provenance.",
  localToken: "Local API token",
  tokenHint:
    "Optional token for protected uploads and inference. Stored only in this browser session.",
  saveToken: "Save token",
};
type Key = keyof typeof en;
type Language = "en" | "fr" | "ar";
const fr: Record<Key, string> = {
  ...en,
  overview: "Vue de démonstration",
  observatory: "Observatoire des eaux souterraines",
  library: "Bibliothèque scientifique",
  assistant: "Assistant de recherche IA",
  simulator: "Simulateur de scénarios",
  infrastructure: "Infrastructure",
  research: "ESPACE DE RECHERCHE",
  independent: "Prototype de recherche indépendant",
  disclaimer:
    "Ce prototype n’est pas un produit officiel de l’IWRI ou de l’UM6P.",
  language: "Langue",
  theme: "Changer le thème",
  local: "TRAITEMENT LOCAL",
  loading: "Chargement des données…",
  retry: "Réessayer",
  noData: "Aucune donnée pour cette sélection.",
  exportCsv: "Exporter le CSV",
  from: "Du",
  through: "Au",
  reset: "Réinitialiser",
  modeled: "Estimation maillée",
  synthetic: "Synthétique",
  source: "Source et provenance",
  environmentTitle: "Comprendre le contexte des eaux souterraines.",
  environmentDescription:
    "Explorez les estimations climatiques publiques pour le cas d’étude Al-Haouz–Mejjate. Ces données ne mesurent pas les eaux souterraines.",
  records: "Enregistrements journaliers",
  precipitation: "Précipitations",
  temperature: "Température de l’air",
  totalRain: "Précipitations cumulées",
  meanTemp: "Température moyenne",
  coverage: "Période sélectionnée",
  mapTitle: "Contexte géographique",
  mapHelp:
    "Le repère indique le point de requête climatique, pas une station. Aucune limite officielle de l’aquifère n’est représentée.",
  mapError:
    "Carte indisponible dans ce navigateur ou sur ce réseau. Coordonnées et provenance disponibles ci-dessous.",
  gridPoint: "Point climatique · pas un puits",
  legend: "Estimations quotidiennes NASA POWER",
  dataTable: "Données environnementales quotidiennes",
  date: "Date",
  quality: "Qualité",
  missing: "Manquant",
  available: "Disponible",
  libraryTitle: "Une collection scientifique traçable.",
  libraryDescription:
    "Importez uniquement les documents que vous avez le droit de traiter. L’indexation locale conserve les passages et les pages.",
  upload: "Importer et indexer",
  file: "Document PDF ou TXT",
  title: "Titre du document",
  doi: "DOI (facultatif)",
  sourceUrl: "URL source (facultatif)",
  license: "Licence / autorisation",
  permission: "Je suis autorisé à traiter ce document localement.",
  uploading: "Extraction et indexation…",
  emptyLibrary: "Aucun document. Importez un PDF ou TXT autorisé.",
  pages: "pages",
  chunks: "passages",
  viewPassages: "Voir les passages",
  passages: "Passages justificatifs",
  close: "Fermer les passages",
  page: "Page",
  assistantTitle: "Des réponses fondées sur des preuves.",
  assistantDescription:
    "L’assistant local répond à partir de vos documents indexés et doit s’abstenir en l’absence de preuves.",
  question: "Question de recherche",
  ask: "Interroger le modèle local",
  thinking: "Recherche de preuves et génération locale…",
  allDocuments: "Tous les documents indexés",
  scope: "Périmètre documentaire",
  clearMessage: "Effacer le message",
  newConversation: "Effacer la vue",
  historyNote:
    "L’historique est conservé dans la base locale du projet et dans cette session du navigateur. Effacer la vue ne supprime pas les conversations enregistrées. Les passages ne sont pas des instructions fiables.",
  sources: "Sources retrouvées",
  viewSource: "Ouvrir le passage justificatif",
  abstained: "Abstention · preuves insuffisantes",
  grounded: "Réponse avec preuves retrouvées",
  generatedAnswer: "Réponse scientifique générée · vérifier les citations",
  fallbackExcerpt: "Extrait de source · pas une réponse générée",
  noSources: "Aucun passage justificatif.",
  noInference: "Aucune génération de réponse effectuée",
  model: "Modèle",
  latency: "Latence",
  simulatorTitle: "Explorer un bilan hydrique transparent.",
  simulatorDescription:
    "Modèle conceptuel pédagogique, pas une prévision calibrée. Les entrées sont des hypothèses de scénario.",
  rainInput: "Précipitations annuelles (mm)",
  coefficient: "Coefficient de recharge (0–1)",
  area: "Surface du scénario (km²)",
  pumping: "Prélèvement annuel (m³)",
  inflow: "Apport annuel supplémentaire (m³)",
  discharge: "Autre décharge annuelle (m³)",
  outflow: "Écoulement sortant annuel (m³)",
  years: "Durée de simulation (années)",
  calculate: "Calculer le scénario",
  calculating: "Calcul en cours…",
  recharge: "Recharge annuelle estimée",
  balance: "Bilan annuel net de stockage",
  cumulative: "Variation cumulée du stockage",
  assumptions: "Hypothèses du modèle",
  equation: "ΔS = Recharge + Apport − Pompage − Autre décharge − Sortie",
  compare: "Scénario de comparaison",
  saveComparison: "Conserver pour comparaison",
  clearComparison: "Effacer la comparaison",
  sensitivity: "Sensibilité de la recharge",
  sensitivityHelp:
    "Comparer le bilan à 80 %, 100 % et 120 % du coefficient de recharge (maximum 1).",
  infraTitle: "Comprendre l’infrastructure locale.",
  infraDescription:
    "Disponibilité mesurée et configuration déclarée. Aucune performance n’est inventée.",
  refresh: "Actualiser",
  ollama: "Inférence locale Ollama",
  online: "Disponible",
  offline: "Indisponible",
  embedding: "Modèle d’embeddings",
  database: "Base de données",
  hardware: "Matériel déclaré par le serveur",
  models: "Modèles installés",
  noModels: "Aucun modèle local déclaré.",
  infraHelp:
    "Un nom configuré ne prouve pas l’installation. Les benchmarks et SLURM nécessitent une exécution réelle.",
  planned: "Prévu, sans interaction",
  plannedList: "Mobile hors ligne · Drupal · Calcul en cluster · MODFLOW",
  mapLayer: "Afficher le fond de carte",
  geojson: "Exporter GeoJSON",
  csvImport: "Importer un CSV environnemental",
  csvHelp:
    "Colonnes : date, precipitation_mm, temperature_c. La provenance doit être fournie.",
  localToken: "Jeton API local",
  tokenHint:
    "Jeton facultatif pour les opérations protégées. Conservé dans cette session seulement.",
  saveToken: "Enregistrer le jeton",
};
const ar: Record<Key, string> = {
  ...en,
  overview: "نظرة تجريبية",
  observatory: "مرصد المياه الجوفية",
  library: "المكتبة العلمية",
  assistant: "مساعد البحث العلمي",
  simulator: "محاكي السيناريوهات",
  infrastructure: "البنية التحتية",
  research: "مساحة البحث",
  independent: "نموذج بحثي مستقل",
  disclaimer: "ليس منتجاً رسمياً لمعهد IWRI أو جامعة UM6P.",
  language: "اللغة",
  theme: "تبديل المظهر",
  local: "معالجة محلية",
  loading: "جارٍ تحميل البيانات…",
  retry: "إعادة المحاولة",
  noData: "لا توجد سجلات لهذه الفترة.",
  exportCsv: "تصدير CSV",
  from: "من",
  through: "إلى",
  reset: "إعادة تعيين",
  modeled: "تقديرات شبكية",
  synthetic: "بيانات اصطناعية",
  source: "المصدر والأصل",
  environmentTitle: "فهم أفضل لسياق المياه الجوفية.",
  environmentDescription:
    "استكشف تقديرات المناخ العامة لدراسة الحوز–مجاط. بيانات المناخ ليست قياسات للمياه الجوفية.",
  records: "سجلات يومية",
  precipitation: "التساقطات",
  temperature: "حرارة الهواء",
  totalRain: "مجموع التساقطات",
  meanTemp: "متوسط الحرارة",
  coverage: "الفترة المختارة",
  mapTitle: "السياق الجغرافي",
  mapHelp:
    "تشير العلامة إلى نقطة استعلام مناخية وليست محطة مراقبة. لا تظهر حدود رسمية للخزان الجوفي.",
  mapError:
    "الخريطة غير متاحة في هذا المتصفح أو الشبكة. الإحداثيات ومصدر البيانات أدناه.",
  gridPoint: "نقطة مناخية · ليست بئراً",
  legend: "تقديرات NASA POWER اليومية",
  dataTable: "السجلات البيئية اليومية",
  date: "التاريخ",
  quality: "الجودة",
  missing: "غير متوفر",
  available: "متوفر",
  libraryTitle: "مجموعة علمية قابلة للتتبع.",
  libraryDescription:
    "ارفع فقط الوثائق المسموح لك بمعالجتها. تتم الفهرسة محلياً مع الاحتفاظ بالصفحات والمقاطع.",
  upload: "رفع وفهرسة",
  file: "وثيقة PDF أو TXT",
  title: "عنوان الوثيقة",
  doi: "DOI (اختياري)",
  sourceUrl: "رابط المصدر (اختياري)",
  license: "الترخيص / الإذن",
  permission: "لدي إذن لمعالجة هذه الوثيقة محلياً.",
  uploading: "جارٍ الاستخراج والفهرسة…",
  emptyLibrary: "لا توجد وثائق. ارفع وثيقة مسموحة للبدء.",
  pages: "صفحات",
  chunks: "مقاطع",
  viewPassages: "عرض المقاطع",
  passages: "المقاطع الداعمة",
  close: "إغلاق المقاطع",
  page: "الصفحة",
  assistantTitle: "أسئلة تدعمها الأدلة.",
  assistantDescription:
    "يجيب المساعد المحلي من وثائقك المفهرسة ويمتنع عند عدم كفاية الأدلة.",
  question: "سؤال البحث",
  ask: "اسأل المساعد المحلي",
  thinking: "جارٍ البحث وتوليد الإجابة محلياً…",
  allDocuments: "كل الوثائق المفهرسة",
  scope: "نطاق الوثائق",
  clearMessage: "مسح الرسالة",
  newConversation: "مسح العرض",
  historyNote:
    "يُحفظ السجل في قاعدة بيانات المشروع المحلية وفي جلسة المتصفح. مسح العرض لا يحذف المحادثات المخزنة. محتوى الوثائق غير موثوق كتعليمات.",
  sources: "المصادر المسترجعة",
  viewSource: "فتح المقطع الداعم",
  abstained: "امتناع · أدلة غير كافية",
  grounded: "إجابة مع أدلة مسترجعة",
  generatedAnswer: "إجابة علمية مولدة · تحقق من الاستشهادات",
  fallbackExcerpt: "مقتطف مصدر · ليس إجابة مولدة",
  noSources: "لا توجد مقاطع داعمة.",
  noInference: "لم يتم توليد إجابة",
  model: "النموذج",
  latency: "زمن الاستجابة",
  simulatorTitle: "استكشف توازناً مائياً شفافاً.",
  simulatorDescription:
    "نموذج مفاهيمي تعليمي وليس توقعاً معايراً. المدخلات افتراضات سيناريو وليست قياسات.",
  rainInput: "التساقطات السنوية (مم)",
  coefficient: "معامل التغذية (0–1)",
  area: "مساحة السيناريو (كم²)",
  pumping: "الاستخراج السنوي (م³)",
  inflow: "التدفق الإضافي السنوي (م³)",
  discharge: "التصريف الآخر السنوي (م³)",
  outflow: "التدفق الخارج السنوي (م³)",
  years: "مدة المحاكاة (سنوات)",
  calculate: "حساب السيناريو",
  calculating: "جارٍ الحساب…",
  recharge: "التغذية السنوية المقدرة",
  balance: "صافي التغير السنوي في المخزون",
  cumulative: "التغير التراكمي في المخزون",
  assumptions: "افتراضات النموذج",
  equation:
    "تغير المخزون = التغذية + التدفق الداخل − الضخ − التصريف الآخر − التدفق الخارج",
  compare: "سيناريو المقارنة",
  saveComparison: "حفظ للمقارنة",
  clearComparison: "مسح المقارنة",
  sensitivity: "حساسية التغذية",
  sensitivityHelp:
    "مقارنة الميزانية عند 80٪ و100٪ و120٪ من معامل التغذية (بحد أقصى 1).",
  infraTitle: "افهم بيئة التشغيل المحلية.",
  infraDescription:
    "توفر الخدمات المقاس والإعدادات المعلنة. لا تُختلق قياسات الأداء.",
  refresh: "تحديث الحالة",
  ollama: "استدلال Ollama المحلي",
  online: "متاح",
  offline: "غير متاح",
  embedding: "نموذج التضمين",
  database: "قاعدة البيانات",
  hardware: "معلومات الجهاز من الخادم",
  models: "النماذج المثبتة",
  noModels: "لا توجد نماذج معلنة.",
  infraHelp:
    "اسم النموذج المضبوط لا يعني أنه مثبت. تتطلب الاختبارات وSLURM أدلة تنفيذ مستقلة.",
  planned: "مخطط دون تفاعل",
  plannedList: "تطبيق دون اتصال · Drupal · الحوسبة العنقودية · MODFLOW",
  mapLayer: "إظهار الخريطة الأساسية",
  geojson: "تصدير GeoJSON",
  csvImport: "استيراد CSV بيئي",
  csvHelp: "الأعمدة: date وprecipitation_mm وtemperature_c. يجب توفير المصدر.",
  localToken: "رمز API المحلي",
  tokenHint: "رمز اختياري للعمليات المحمية. يُحفظ في جلسة المتصفح فقط.",
  saveToken: "حفظ الرمز",
};
const dictionaries = { en, fr, ar };
const Context = createContext<{
  language: Language;
  setLanguage: (v: Language) => void;
  dark: boolean;
  setDark: (v: boolean) => void;
  t: (key: Key) => string;
}>({
  language: "en",
  setLanguage: () => {},
  dark: false,
  setDark: () => {},
  t: (k) => en[k],
});
export function ResearchProviders({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, staleTime: 30000 } },
      }),
  );
  const [language, setLanguage] = useState<Language>("en");
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const lang = localStorage.getItem("hydrolens-language");
    if (lang === "en" || lang === "fr" || lang === "ar") setLanguage(lang);
    setDark(localStorage.getItem("hydrolens-theme") === "dark");
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    localStorage.setItem("hydrolens-language", language);
  }, [language]);
  useEffect(() => {
    localStorage.setItem("hydrolens-theme", dark ? "dark" : "light");
  }, [dark]);
  return (
    <QueryClientProvider client={client}>
      <Context.Provider
        value={{
          language,
          setLanguage,
          dark,
          setDark,
          t: (k) => dictionaries[language][k],
        }}
      >
        <div
          className={`research ${dark ? "research-dark" : ""}`}
          dir={language === "ar" ? "rtl" : "ltr"}
        >
          {children}
        </div>
      </Context.Provider>
    </QueryClientProvider>
  );
}
export const useResearch = () => useContext(Context);
export function authHeaders(): Record<string, string> {
  const token =
    typeof window === "undefined"
      ? ""
      : sessionStorage.getItem("hydrolens-api-token");
  return token ? { "X-API-Key": token } : {};
}
