export type BusRouteType = 'internal' | 'beersheva' | 'train' | 'intercity';

export type BusSortMode =
  | 'custom'
  | 'number-asc'
  | 'next-departure'
  | 'type-then-number';

export interface BusStopPoint {
  name: string;
  lat: number;
  lng: number;
  offsetMinutes: number;
}

export interface RahatBusLine {
  id: string;
  lineNumber: string;
  routeType: BusRouteType;
  title: string;
  fromStation: string;
  toStation: string;
  mainStops: string[];
  stopCoordinates?: BusStopPoint[];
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
  shieldText: string;
  badgeBg: string;
  borderAccent: string;
  orderWeight: number;
}

// Unified Rahat Post Yellow (#ECC94B / #FACC15) & White (#FFFFFF) + Dark Slate (#1E293B) Theme
export const BUS_ROUTE_TYPE_META: Record<BusRouteType, BusRouteTypeStyle> = {
  internal: {
    label: 'خطوط رهط الداخلية',
    shortLabel: 'داخلي رهط',
    shieldBg: 'linear-gradient(135deg, #ECC94B 0%, #F59E0B 100%)',
    shieldText: '#0F172A',
    badgeBg: 'bg-[#FEF3C7] text-slate-900 border-[#FDE68A] dark:bg-amber-950/60 dark:text-[#ECC94B] dark:border-amber-800',
    borderAccent: 'hover:border-[#ECC94B]',
    orderWeight: 1,
  },
  train: {
    label: 'محطة قطار لهفيم - رهط',
    shortLabel: 'محطة القطار',
    shieldBg: 'linear-gradient(135deg, #FACC15 0%, #D97706 100%)',
    shieldText: '#0F172A',
    badgeBg: 'bg-amber-50 text-amber-950 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    borderAccent: 'hover:border-[#ECC94B]',
    orderWeight: 2,
  },
  beersheva: {
    label: 'بئر السبع ومستشفى سوروكا',
    shortLabel: 'بئر السبع / سوروكا',
    shieldBg: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)',
    shieldText: '#ECC94B',
    badgeBg: 'bg-slate-100 text-slate-900 border-slate-300 dark:bg-slate-800 dark:text-[#ECC94B] dark:border-slate-700',
    borderAccent: 'hover:border-[#ECC94B]',
    orderWeight: 3,
  },
  intercity: {
    label: 'بين المدن والبلدات',
    shortLabel: 'بين المدن',
    shieldBg: 'linear-gradient(135deg, #ECC94B 0%, #CA8A04 100%)',
    shieldText: '#0F172A',
    badgeBg: 'bg-[#FEF9C3] text-slate-900 border-[#FDE047] dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800',
    borderAccent: 'hover:border-[#ECC94B]',
    orderWeight: 4,
  },
};

export let DETECTED_BUSES_PATH = '/buses_/stop/$stop';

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
    stopCoordinates: [
      { name: 'المركز التجاري - السوق البلدي', lat: 31.3925, lng: 34.7544, offsetMinutes: 0 },
      { name: 'بلدية رهط وصندوق المرضى', lat: 31.3948, lng: 34.7568, offsetMinutes: 5 },
      { name: 'حي 1 - المدرسة الثانوية', lat: 31.3976, lng: 34.7592, offsetMinutes: 10 },
      { name: 'حي 3 - المركز الجماهيري', lat: 31.4004, lng: 34.7615, offsetMinutes: 16 },
      { name: 'حي 7 - الشارع الرئيسي', lat: 31.4032, lng: 34.7642, offsetMinutes: 22 },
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
    stopCoordinates: [
      { name: 'المركز التجاري رهط', lat: 31.3925, lng: 34.7544, offsetMinutes: 0 },
      { name: 'حي 4 - قرب المسجد', lat: 31.3895, lng: 34.7521, offsetMinutes: 6 },
      { name: 'حي النهضة والمدارس', lat: 31.3864, lng: 34.7498, offsetMinutes: 12 },
      { name: 'مدخل ضاحية 1', lat: 31.3832, lng: 34.7535, offsetMinutes: 18 },
      { name: 'المنطقة الصناعية رهط', lat: 31.3798, lng: 34.7582, offsetMinutes: 25 },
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
    stopCoordinates: [
      { name: 'المركز التجاري رهط', lat: 31.3925, lng: 34.7544, offsetMinutes: 0 },
      { name: 'قصر الثقافة رهط', lat: 31.3956, lng: 34.7528, offsetMinutes: 5 },
      { name: 'حي الزهراء', lat: 31.3991, lng: 34.7512, offsetMinutes: 10 },
      { name: 'حي الباطن', lat: 31.4028, lng: 34.7495, offsetMinutes: 15 },
      { name: 'حي السلام - المحطة الشمالية', lat: 31.4065, lng: 34.7481, offsetMinutes: 20 },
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
    stopCoordinates: [
      { name: 'المركز التجاري رهط', lat: 31.3925, lng: 34.7544, offsetMinutes: 0 },
      { name: 'الشارع الرئيسي - دوار البلدية', lat: 31.3902, lng: 34.7605, offsetMinutes: 4 },
      { name: 'ضاحية 1 - المدخل الشرقي', lat: 31.3855, lng: 34.7712, offsetMinutes: 8 },
      { name: 'مفرق لهفيم', lat: 31.3752, lng: 34.7885, offsetMinutes: 12 },
      { name: 'محطة قطار لهفيم - رهط', lat: 31.3698, lng: 34.7978, offsetMinutes: 15 },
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
    stopCoordinates: [
      { name: 'رهط - المركز التجاري', lat: 31.3925, lng: 34.7544, offsetMinutes: 0 },
      { name: 'مخرج رهط الجنوبي', lat: 31.3812, lng: 34.7654, offsetMinutes: 6 },
      { name: 'مفرق لهفيم / غورال', lat: 31.3320, lng: 34.7890, offsetMinutes: 14 },
      { name: 'مستشفى سوروكا - البوابة الرئيسية', lat: 31.2589, lng: 34.8012, offsetMinutes: 23 },
      { name: 'جامعة بن غوريون', lat: 31.2622, lng: 34.7985, offsetMinutes: 26 },
      { name: 'المحطة المركزية بئر السبع', lat: 31.2435, lng: 34.7962, offsetMinutes: 30 },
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
    customOrder: 5,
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
    stopCoordinates: [
      { name: 'رهط - التوسعة الجنوبية', lat: 31.3820, lng: 34.7485, offsetMinutes: 0 },
      { name: 'ضاحية 1 - المدخل الجنوبي', lat: 31.3775, lng: 34.7560, offsetMinutes: 5 },
      { name: 'عيدان هنيغف', lat: 31.3680, lng: 34.7785, offsetMinutes: 10 },
      { name: 'مستشفى سوروكا', lat: 31.2589, lng: 34.8012, offsetMinutes: 22 },
      { name: 'المحطة المركزية بئر السبع', lat: 31.2435, lng: 34.7962, offsetMinutes: 28 },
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
    customOrder: 6,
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
    stopCoordinates: [
      { name: 'رهط - الأحياء الشرقية', lat: 31.3910, lng: 34.7630, offsetMinutes: 0 },
      { name: 'منطقة التشغيل عيدان هنيغف', lat: 31.3720, lng: 34.7820, offsetMinutes: 8 },
      { name: 'محطة قطار لهفيم - رهط', lat: 31.3698, lng: 34.7978, offsetMinutes: 14 },
      { name: 'مستشفى سوروكا', lat: 31.2589, lng: 34.8012, offsetMinutes: 26 },
      { name: 'بئر السبع المركزية', lat: 31.2435, lng: 34.7962, offsetMinutes: 32 },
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
    customOrder: 7,
    alertNote: 'يخدم طلاب وعاملي عيدان هنيغف والمسافرين عبر القطار',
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
    stopCoordinates: [
      { name: 'مدخل رهط - مفرق لهفيم', lat: 31.3752, lng: 34.7885, offsetMinutes: 0 },
      { name: 'شارع 6 - كريات غات', lat: 31.6080, lng: 34.7710, offsetMinutes: 22 },
      { name: 'مفرق الرملة / اللد', lat: 31.9310, lng: 34.8720, offsetMinutes: 48 },
      { name: 'تل أبيب - ههاغانا', lat: 32.0540, lng: 34.7845, offsetMinutes: 68 },
      { name: 'المحطة المركزية تل أبيب', lat: 32.0562, lng: 34.7795, offsetMinutes: 75 },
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
    customOrder: 8,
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

export interface LiveBusPositionSnapshot {
  stops: BusStopPoint[];
  progressRatio: number; // 0.0 to 1.0 along the route
  currentLat: number;
  currentLng: number;
  currentSegmentIndex: number;
  nextStopName: string;
  etaMinutesToNextStop: number;
  stationArrivalTimes: Array<{
    name: string;
    lat: number;
    lng: number;
    arrivalTime: string;
    minutesFromNow: number;
    passed: boolean;
    isNext: boolean;
  }>;
  vehicleCode: string;
  speedKmh: number;
}

export function buildBusStopPoints(bus: RahatBusLine): BusStopPoint[] {
  if (Array.isArray(bus.stopCoordinates) && bus.stopCoordinates.length >= 2) {
    return bus.stopCoordinates;
  }
  const names =
    Array.isArray(bus.mainStops) && bus.mainStops.length >= 2
      ? bus.mainStops
      : [bus.fromStation || 'نقطة الانطلاق', bus.toStation || 'الوجهة النهائية'];

  const totalDur = Math.max(10, Number(bus.durationMinutes) || 20);
  // Generate realistic Rahat GPS path if custom coordinates were not entered
  return names.map((name, idx) => {
    const ratio = names.length > 1 ? idx / (names.length - 1) : 0;
    return {
      name,
      lat: Number((31.3925 + (ratio - 0.5) * 0.022).toFixed(5)),
      lng: Number((34.7544 + (ratio - 0.5) * 0.028).toFixed(5)),
      offsetMinutes: Math.round(ratio * totalDur),
    };
  });
}

export function computeLiveBusTelemetry(
  bus: RahatBusLine,
  nowDate: Date = new Date(),
  animationPhaseOffset = 0
): LiveBusPositionSnapshot {
  const stops = buildBusStopPoints(bus);
  const totalDur = Math.max(10, Number(bus.durationMinutes) || 20);
  const dep = getNextDepartureInfo(bus, nowDate);
  const currentMins = nowDate.getHours() * 60 + nowDate.getMinutes();

  // Compute smooth progress along route based on real schedule + live second ticks
  const secProgress = (nowDate.getSeconds() + animationPhaseOffset) / 60;
  const freq = Math.max(10, Number(bus.frequencyMinutes) || 20);
  const cyclePos = ((currentMins % freq) + secProgress) / freq;
  const progressRatio = Math.min(0.96, Math.max(0.06, cyclePos));

  const elapsedAlongRoute = progressRatio * totalDur;
  let segIdx = 0;
  for (let i = 0; i < stops.length - 1; i++) {
    if (elapsedAlongRoute >= stops[i].offsetMinutes) {
      segIdx = i;
    }
  }

  const sStart = stops[segIdx];
  const sEnd = stops[Math.min(stops.length - 1, segIdx + 1)];
  const segSpan = Math.max(1, sEnd.offsetMinutes - sStart.offsetMinutes);
  const segLocal = Math.min(
    1,
    Math.max(0, (elapsedAlongRoute - sStart.offsetMinutes) / segSpan)
  );

  const currentLat = sStart.lat + (sEnd.lat - sStart.lat) * segLocal;
  const currentLng = sStart.lng + (sEnd.lng - sStart.lng) * segLocal;

  const baseDepartureMins =
    dep.minutesLeft !== null && dep.minutesLeft <= 15
      ? currentMins
      : Math.max(timeToMinutes(bus.firstBus), currentMins - Math.round(elapsedAlongRoute));

  let foundNext = false;
  const stationArrivalTimes = stops.map((st, idx) => {
    const arrMins = baseDepartureMins + st.offsetMinutes;
    const diff = arrMins - currentMins;
    const passed = idx <= segIdx && diff < 0;
    const isNext = !passed && !foundNext;
    if (isNext) foundNext = true;
    return {
      name: st.name,
      lat: st.lat,
      lng: st.lng,
      arrivalTime: minutesToTime(arrMins),
      minutesFromNow: Math.max(0, diff),
      passed,
      isNext,
    };
  });

  const nextStopObj =
    stationArrivalTimes.find((s) => s.isNext) ||
    stationArrivalTimes[stationArrivalTimes.length - 1];

  const numericCode = parseBusNumber(bus.lineNumber);
  const vehicleCode = `IL-${700 + (numericCode % 290)}-${10 + (numericCode % 89)}`;

  return {
    stops,
    progressRatio,
    currentLat,
    currentLng,
    currentSegmentIndex: segIdx,
    nextStopName: nextStopObj.name,
    etaMinutesToNextStop: Math.max(1, nextStopObj.minutesFromNow),
    stationArrivalTimes,
    vehicleCode,
    speedKmh: bus.routeType === 'intercity' ? 78 : bus.routeType === 'beersheva' ? 62 : 38,
  };
}

export function sortRahatBuses(
  list: RahatBusLine[],
  mode: BusSortMode = 'custom',
  nowDate: Date = new Date()
): RahatBusLine[] {
  const copy = [...list];
  copy.sort((a, b) => {
    if (mode === 'custom') {
      const orderA = Number.isFinite(a.customOrder) ? a.customOrder : 999;
      const orderB = Number.isFinite(b.customOrder) ? b.customOrder : 999;
      if (orderA !== orderB) return orderA - orderB;
      return parseBusNumber(a.lineNumber) - parseBusNumber(b.lineNumber);
    }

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

    const infoA = getNextDepartureInfo(a, nowDate);
    const infoB = getNextDepartureInfo(b, nowDate);
    const minA = infoA.minutesLeft ?? 99999;
    const minB = infoB.minutesLeft ?? 99999;
    if (minA !== minB) return minA - minB;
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
