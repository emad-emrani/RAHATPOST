export let DETECTED_BUSES_PATH = '/app';

export function resolveLiveBusesPath(fallbackPath?: string): string {
  if (fallbackPath) return fallbackPath;
  if (typeof document !== 'undefined') {
    const links = Array.from(document.querySelectorAll('nav a[href], a[href]'));
    for (const a of links) {
      const txt = (a.textContent || '').trim();
      const href = a.getAttribute('href') || '';
      if ((txt === 'باصات' || txt === 'الباصات') && href.startsWith('/')) {
        return href.split('?')[0];
      }
    }
  }
  return DETECTED_BUSES_PATH;
}

export type BusRouteType = 'internal' | 'beersheva' | 'train' | 'intercity';

export type BusSortMode =
  | 'number-asc'
  | 'next-departure'
  | 'type-then-number'
  | 'custom';

export interface RahatBusLine {
  id: string;
  lineNumber: string;
  routeType: BusRouteType;
  title: string;
  fromStation: string;
  toStation: string;
  mainStops: string[];
  firstBus: string;
  lastBus: string;
  frequencyMinutes: number;
  scheduleTimes: string[];
  weekendNote: string;
  operator: string;
  platformOrStop: string;
  priceILS: string;
  durationMinutes: number;
  isActive: boolean;
  isPinned: boolean;
  showOnHome: boolean;
  customOrder: number;
  alertNote: string;
}

export interface BusRouteTypeStyle {
  label: string;
  shortLabel: string;
  shieldBg: string;
  badgeBg: string;
  badgeText: string;
  borderAccent: string;
  orderWeight: number;
}

export const BUS_ROUTE_TYPE_META: Record<BusRouteType, BusRouteTypeStyle> = {
  internal: {
    label: 'خطوط رهط الداخلية',
    shortLabel: 'داخلي رهط',
    shieldBg: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
    badgeBg: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    badgeText: 'text-emerald-700 dark:text-emerald-400',
    borderAccent: 'hover:border-emerald-500',
    orderWeight: 1,
  },
  train: {
    label: 'محطة قطار لهفيم - رهط',
    shortLabel: 'محطة القطار',
    shieldBg: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
    badgeBg: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    badgeText: 'text-amber-700 dark:text-amber-400',
    borderAccent: 'hover:border-amber-500',
    orderWeight: 2,
  },
  beersheva: {
    label: 'بئر السبع ومستشفى سوروكا',
    shortLabel: 'بئر السبع / سوروكا',
    shieldBg: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
    badgeBg: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    badgeText: 'text-blue-700 dark:text-blue-400',
    borderAccent: 'hover:border-blue-500',
    orderWeight: 3,
  },
  intercity: {
    label: 'بين المدن والبلدات',
    shortLabel: 'بين المدن',
    shieldBg: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
    badgeBg: 'bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
    badgeText: 'text-purple-700 dark:text-purple-400',
    borderAccent: 'hover:border-purple-500',
    orderWeight: 4,
  },
};

export const INITIAL_RAHAT_BUSES: RahatBusLine[] = [
  {
    id: 'bus-1',
    lineNumber: '1',
    routeType: 'internal',
    title: 'خط داخلي - المركز التجاري والأحياء المركزية',
    fromStation: 'المركز التجاري - البلدية',
    toStation: 'حي 7 - الدوار الرئيسي',
    mainStops: [
      'المركز التجاري - السوق البلدي',
      'بلدية رهط وصندوق المرضى',
      'حي 1 - المدرسة الثانوية',
      'حي 3 - المركز الجماهيري',
      'حي 7 - الشارع الرئيسي',
    ],
    firstBus: '06:00',
    lastBus: '22:00',
    frequencyMinutes: 20,
    scheduleTimes: [],
    weekendNote: 'الجمعة حتى 15:00 • السبت يبدأ بعد خروج السبت',
    operator: 'جاليم (Galim)',
    platformOrStop: 'محطة المركز التجاري (رصيف أ)',
    priceILS: '5.5 ₪',
    durationMinutes: 22,
    isActive: true,
    isPinned: true,
    showOnHome: true,
    customOrder: 1,
    alertNote: 'يمر عبر العيادات الطبية ومبنى البلدية كل 20 دقيقة',
  },
  {
    id: 'bus-2',
    lineNumber: '2',
    routeType: 'internal',
    title: 'خط داخلي - الأحياء الجنوبية والمنطقة الصناعية',
    fromStation: 'المركز التجاري رهط',
    toStation: 'المنطقة الصناعية رهط',
    mainStops: [
      'المركز التجاري رهط',
      'حي 4 - قرب المسجد',
      'حي النهضة والمدارس',
      'مدخل ضاحية 1',
      'المنطقة الصناعية رهط',
    ],
    firstBus: '06:00',
    lastBus: '21:40',
    frequencyMinutes: 20,
    scheduleTimes: [],
    weekendNote: 'الجمعة حتى 14:40 • السبت يبدأ 20:00',
    operator: 'جاليم (Galim)',
    platformOrStop: 'محطة المركز التجاري (رصيف ب)',
    priceILS: '5.5 ₪',
    durationMinutes: 25,
    isActive: true,
    isPinned: false,
    showOnHome: true,
    customOrder: 2,
    alertNote: 'يخدم العاملين والمتسوقين في المنطقة الصناعية والأحياء الجنوبية',
  },
  {
    id: 'bus-3',
    lineNumber: '3',
    routeType: 'internal',
    title: 'خط داخلي - الأحياء الشمالية والضواحي',
    fromStation: 'المركز التجاري رهط',
    toStation: 'الأحياء الشمالية - حي السلام',
    mainStops: [
      'المركز التجاري رهط',
      'قصر الثقافة رهط',
      'حي الزهراء',
      'حي الباطن',
      'حي السلام - المحطة الشمالية',
    ],
    firstBus: '06:15',
    lastBus: '21:45',
    frequencyMinutes: 25,
    scheduleTimes: [],
    weekendNote: 'الجمعة حتى 15:00 • السبت يبدأ 20:00',
    operator: 'جاليم (Galim)',
    platformOrStop: 'محطة قصر الثقافة / المركز',
    priceILS: '5.5 ₪',
    durationMinutes: 20,
    isActive: true,
    isPinned: false,
    showOnHome: true,
    customOrder: 3,
    alertNote: 'يربط الأحياء الشمالية مباشرة بالمركز التجاري والمدارس',
  },
  {
    id: 'bus-4',
    lineNumber: '4',
    routeType: 'train',
    title: 'خط القطار السريع - رهط ↔ محطة قطار لهفيم-رهط',
    fromStation: 'رهط - المركز التجاري والأحياء',
    toStation: 'محطة قطار لهفيم - رهط',
    mainStops: [
      'المركز التجاري رهط',
      'الشارع الرئيسي - دوار البلدية',
      'ضاحية 1 - المدخل الشرقي',
      'مفرق لهفيم',
      'محطة قطار لهفيم - رهط (مدخل الأرصفة)',
    ],
    firstBus: '05:40',
    lastBus: '22:30',
    frequencyMinutes: 30,
    scheduleTimes: [],
    weekendNote: 'متناسق مع مواعيد وصول ومغادرة قطار تل أبيب وبئر السبع',
    operator: 'جاليم (Galim)',
    platformOrStop: 'ساحة محطة قطار لهفيم-رهط',
    priceILS: '5.5 ₪',
    durationMinutes: 15,
    isActive: true,
    isPinned: true,
    showOnHome: true,
    customOrder: 4,
    alertNote: 'مواعيد الحافلة منسقة مع أوقات انطلاق القطار نحو المركز والشمال',
  },
  {
    id: 'bus-5',
    lineNumber: '5',
    routeType: 'internal',
    title: 'خط داخلي - التوسعة الجنوبية وحي التقوى',
    fromStation: 'التوسعة الجنوبية رهط',
    toStation: 'المركز التجاري والعيادات',
    mainStops: [
      'التوسعة الجنوبية - الضواحي الجديدة',
      'حي التقوى',
      'كلية القاسمي / المجمع التعليمي',
      'صندوق المرضى المركزي',
      'المركز التجاري رهط',
    ],
    firstBus: '06:10',
    lastBus: '21:30',
    frequencyMinutes: 25,
    scheduleTimes: [],
    weekendNote: 'الجمعة حتى 14:30 • السبت مساءً',
    operator: 'جاليم (Galim)',
    platformOrStop: 'دوار التوسعة الجنوبية',
    priceILS: '5.5 ₪',
    durationMinutes: 24,
    isActive: true,
    isPinned: false,
    showOnHome: true,
    customOrder: 5,
    alertNote: 'خط مباشر من أحياء التوسعة الجنوبية إلى مركز المدينة',
  },
  {
    id: 'bus-42',
    lineNumber: '42',
    routeType: 'beersheva',
    title: 'الخط الرئيسي - رهط ↔ سوروكا ↔ بئر السبع',
    fromStation: 'رهط - الأحياء والمركز التجاري',
    toStation: 'بئر السبع - المحطة المركزية',
    mainStops: [
      'رهط - المركز التجاري',
      'الشارع الرئيسي - مخرج رهط',
      'مفرق لهفيم / غورال',
      'مستشفى سوروكا - البوابة الرئيسية',
      'جامعة بن غوريون',
      'المحطة المركزية بئر السبع',
    ],
    firstBus: '05:30',
    lastBus: '23:15',
    frequencyMinutes: 15,
    scheduleTimes: [],
    weekendNote: 'الجمعة حتى 16:00 • السبت يبدأ 19:30 بتردد عالٍ',
    operator: 'جاليم (Galim)',
    platformOrStop: 'المحطة المركزية بئر السبع - رصيف 4',
    priceILS: '12.5 ₪',
    durationMinutes: 30,
    isActive: true,
    isPinned: true,
    showOnHome: true,
    customOrder: 6,
    alertNote: 'الخط الأكثر استخداماً؛ يتوقف مباشرة أمام مستشفى سوروكا والجامعة',
  },
  {
    id: 'bus-43',
    lineNumber: '43',
    routeType: 'beersheva',
    title: 'رهط (التوسعة والأحياء الجنوبية) ↔ بئر السبع',
    fromStation: 'رهط - التوسعة الجنوبية',
    toStation: 'بئر السبع - المحطة المركزية',
    mainStops: [
      'رهط - التوسعة الجنوبية',
      'ضاحية 1 - المدخل الجنوبي',
      'المنطقة الصناعية عيدان هنيغف',
      'مستشفى سوروكا',
      'المحطة المركزية بئر السبع',
    ],
    firstBus: '05:45',
    lastBus: '22:45',
    frequencyMinutes: 20,
    scheduleTimes: [],
    weekendNote: 'الجمعة حتى 15:45 • السبت يبدأ 19:45',
    operator: 'جاليم (Galim)',
    platformOrStop: 'المحطة المركزية بئر السبع - رصيف 5',
    priceILS: '12.5 ₪',
    durationMinutes: 28,
    isActive: true,
    isPinned: true,
    showOnHome: true,
    customOrder: 7,
    alertNote: 'مخرج سريع عبر المحور الجنوبي مباشرة إلى سوروكا وبئر السبع',
  },
  {
    id: 'bus-47',
    lineNumber: '47',
    routeType: 'train',
    title: 'رهط ↔ عيدان هنيغف ↔ قطار لهفيم ↔ بئر السبع',
    fromStation: 'رهط - الأحياء الشرقية',
    toStation: 'قطار لهفيم / بئر السبع',
    mainStops: [
      'رهط - الأحياء الشرقية',
      'منطقة التشغيل عيدان هنيغف',
      'محطة قطار لهفيم - رهط',
      'مستشفى سوروكا',
      'بئر السبع المركزية',
    ],
    firstBus: '06:00',
    lastBus: '22:00',
    frequencyMinutes: 30,
    scheduleTimes: [],
    weekendNote: 'يعمل طوال أيام الأسبوع وفق جدول القطار',
    operator: 'جاليم (Galim)',
    platformOrStop: 'محطة قطار لهفيم / عيدان هنيغف',
    priceILS: '12.5 ₪',
    durationMinutes: 32,
    isActive: true,
    isPinned: false,
    showOnHome: true,
    customOrder: 8,
    alertNote: 'يخدم طلاب وعاملي عيدان هنيغف والمسافرين عبر القطار',
  },
  {
    id: 'bus-63',
    lineNumber: '63',
    routeType: 'intercity',
    title: 'خط البلدات - رهط ↔ اللقية ↔ حورة ↔ كسيفة',
    fromStation: 'رهط - المركز التجاري',
    toStation: 'حورة / كسيفة',
    mainStops: [
      'رهط - المركز التجاري',
      'مفرق لهفيم',
      'مدخل اللقية الرئيسي',
      'مفرق شوكت',
      'حورة - المركز',
      'كسيفة',
    ],
    firstBus: '06:30',
    lastBus: '20:30',
    frequencyMinutes: 45,
    scheduleTimes: [],
    weekendNote: 'الجمعة حتى 14:30',
    operator: 'جاليم (Galim)',
    platformOrStop: 'محطة المركز التجاري رهط',
    priceILS: '12.5 ₪',
    durationMinutes: 40,
    isActive: true,
    isPinned: false,
    showOnHome: false,
    customOrder: 9,
    alertNote: 'يربط مدينة رهط ببلدات النقب المجاورة بدون الحاجة لدخول بئر السبع',
  },
  {
    id: 'bus-469',
    lineNumber: '469',
    routeType: 'intercity',
    title: 'الخط السريع - رهط / لهفيم ↔ تل أبيب والمركز',
    fromStation: 'مدخل رهط / مفرق لهفيم',
    toStation: 'تل أبيب - المحطة المركزية',
    mainStops: [
      'مدخل رهط - مفرق لهفيم',
      'شارع 6 السريع',
      'مفرق الرملة / اللد',
      'تل أبيب - ههاغانا',
      'المحطة المركزية تل أبيب',
    ],
    firstBus: '06:00',
    lastBus: '21:30',
    frequencyMinutes: 40,
    scheduleTimes: [],
    weekendNote: 'الجمعة حتى 15:00 • السبت مساءً بتردد مكثف',
    operator: 'متروبولين (Metropoline)',
    platformOrStop: 'مفرق لهفيم - محطة الاتجاه الشمالي',
    priceILS: '27.0 ₪',
    durationMinutes: 75,
    isActive: true,
    isPinned: false,
    showOnHome: true,
    customOrder: 10,
    alertNote: 'سفر سريع عبر شارع 6 مباشرة نحو منطقة المركز وتل أبيب',
  },
];

export function parseBusNumber(lineNumber: string): number {
  const cleaned = String(lineNumber || '').trim();
  const match = cleaned.match(/\d+/);
  return match ? parseInt(match[0], 10) : 99999;
}

function timeToMinutes(hhmm: string): number {
  const parts = String(hhmm || '06:00').split(':');
  const h = parseInt(parts[0] || '6', 10);
  const m = parseInt(parts[1] || '0', 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return 360;
  return h * 60 + m;
}

function minutesToTime(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export interface NextDepartureInfo {
  isRunningNow: boolean;
  minutesLeft: number | null;
  nextTimeText: string;
  statusLabel: string;
  upcomingTimes: string[];
}

export function getNextDepartureInfo(
  bus: RahatBusLine,
  nowDate: Date = new Date()
): NextDepartureInfo {
  if (!bus.isActive) {
    return {
      isRunningNow: false,
      minutesLeft: null,
      nextTimeText: '--:--',
      statusLabel: 'متوقف مؤقتاً',
      upcomingTimes: [],
    };
  }

  const firstMins = timeToMinutes(bus.firstBus);
  const lastMins = timeToMinutes(bus.lastBus);
  const currentMins = nowDate.getHours() * 60 + nowDate.getMinutes();

  let allDepartures: number[] = [];
  if (Array.isArray(bus.scheduleTimes) && bus.scheduleTimes.length > 0) {
    allDepartures = bus.scheduleTimes
      .map((t) => timeToMinutes(t))
      .sort((a, b) => a - b);
  } else {
    const step = Math.max(5, Number(bus.frequencyMinutes) || 20);
    for (let t = firstMins; t <= lastMins; t += step) {
      allDepartures.push(t);
    }
  }

  const upcoming = allDepartures.filter((t) => t >= currentMins);
  if (upcoming.length > 0) {
    const nextMin = upcoming[0];
    const diff = nextMin - currentMins;
    const isBeforeStart = currentMins < firstMins - 30;
    return {
      isRunningNow: !isBeforeStart,
      minutesLeft: diff,
      nextTimeText: minutesToTime(nextMin),
      statusLabel:
        diff === 0
          ? 'ينطلق الآن'
          : diff <= 60
          ? `ينطلق بعد ${diff} د (${minutesToTime(nextMin)})`
          : `الرحلة القادمة ${minutesToTime(nextMin)}`,
      upcomingTimes: upcoming.slice(0, 5).map((m) => minutesToTime(m)),
    };
  }

  return {
    isRunningNow: false,
    minutesLeft: null,
    nextTimeText: bus.firstBus,
    statusLabel: `أول رحلة غداً ${bus.firstBus}`,
    upcomingTimes: [bus.firstBus],
  };
}

export function sortRahatBuses(
  list: RahatBusLine[],
  mode: BusSortMode = 'number-asc',
  nowDate: Date = new Date()
): RahatBusLine[] {
  const copy = [...list];
  copy.sort((a, b) => {
    if (mode === 'number-asc') {
      const diff = parseBusNumber(a.lineNumber) - parseBusNumber(b.lineNumber);
      if (diff !== 0) return diff;
      return a.lineNumber.localeCompare(b.lineNumber);
    }

    if (mode === 'type-then-number') {
      const wA = BUS_ROUTE_TYPE_META[a.routeType]?.orderWeight ?? 99;
      const wB = BUS_ROUTE_TYPE_META[b.routeType]?.orderWeight ?? 99;
      if (wA !== wB) return wA - wB;
      return parseBusNumber(a.lineNumber) - parseBusNumber(b.lineNumber);
    }

    if (mode === 'next-departure') {
      const infoA = getNextDepartureInfo(a, nowDate);
      const infoB = getNextDepartureInfo(b, nowDate);
      const minA = infoA.minutesLeft ?? 99999;
      const minB = infoB.minutesLeft ?? 99999;
      if (minA !== minB) return minA - minB;
      return parseBusNumber(a.lineNumber) - parseBusNumber(b.lineNumber);
    }

    // 'custom' mode: pinned first, then customOrder, then bus number
    if (a.isPinned !== b.isPinned) {
      return Number(b.isPinned) - Number(a.isPinned);
    }
    const orderA = Number.isFinite(a.customOrder) ? a.customOrder : 999;
    const orderB = Number.isFinite(b.customOrder) ? b.customOrder : 999;
    if (orderA !== orderB) return orderA - orderB;
    return parseBusNumber(a.lineNumber) - parseBusNumber(b.lineNumber);
  });
  return copy;
}

const STORAGE_KEY = 'rahatpost_buses_lines_v2';
const SYNC_EVENT = 'rahatpost-buses-updated';

export function loadRahatBuses(): RahatBusLine[] {
  if (typeof window === 'undefined') return INITIAL_RAHAT_BUSES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_RAHAT_BUSES;
    const parsed = JSON.parse(raw) as RahatBusLine[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Fallback safely
  }
  return INITIAL_RAHAT_BUSES;
}

export function saveRahatBuses(list: RahatBusLine[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  } catch {
    // Ignore storage quota errors safely
  }
}

export function subscribeRahatBuses(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const handler = () => callback();
  window.addEventListener(SYNC_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(SYNC_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}
