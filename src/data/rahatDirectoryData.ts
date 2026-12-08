export let DETECTED_DIRECTORY_PATH = '/directory';

export function resolveLiveNavPath(labelKeyword: string, fallbackPath: string): string {
  if (typeof document !== 'undefined') {
    const links = Array.from(document.querySelectorAll('nav a[href], a[href]'));
    for (const a of links) {
      const txt = (a.textContent || '').trim();
      const href = a.getAttribute('href') || '';
      if (txt === labelKeyword && href.startsWith('/')) {
        return href.split('?')[0];
      }
    }
  }
  return fallbackPath;
}

export interface RahatBusiness {
  id: string;
  name: string;
  category: string;
  neighborhood: string;
  logoUrl: string;
  brandColor: string;
  isOpen: boolean;
  isVip: boolean;
  showOnHome: boolean;
  dailyOffer: string;
  phone: string;
  whatsapp: string;
  hours: string;
  description: string;
  mapUrl: string;
  ownerPin: string;
}

export const RAHAT_CATEGORIES: string[] = [
  'الكل',
  'مطاعم ومقاهي',
  'تسوق وتموين',
  'إلكترونيات وصيانة',
  'مخابز وحلويات',
  'صحة وصيدليات',
  'أزياء وملابس',
  'خدمات ومهن',
];

export const RAHAT_NEIGHBORHOODS: string[] = [
  'كل المناطق',
  'المركز التجاري - السوق البلدي',
  'المنطقة الصناعية رهط',
  'ضاحية 1 - المدخل الرئيسي',
  'حي 1',
  'حي 4',
  'حي 7 - الشارع الرئيسي',
  'التوسعة الجنوبية',
];

export const INITIAL_RAHAT_BUSINESSES: RahatBusiness[] = [
  {
    id: 'biz-1',
    name: 'مطعم ومشاوي الأصيل',
    category: 'مطاعم ومقاهي',
    neighborhood: 'المركز التجاري - السوق البلدي',
    logoUrl: '',
    brandColor: '#d97706',
    isOpen: true,
    isVip: true,
    showOnHome: true,
    dailyOffer: 'خصم 15% على وجبات العائلات اليوم',
    phone: '08-9912345',
    whatsapp: '972501234567',
    hours: '10:00 - 23:30',
    description: 'أشهى المشاوي الشرقية والوجبات الطازجة في قلب مدينة رهط مع خدمة توصيل سريعة.',
    mapUrl: 'https://maps.google.com/?q=Rahat',
    ownerPin: '1234',
  },
  {
    id: 'biz-2',
    name: 'سوبرماركت النور',
    category: 'تسوق وتموين',
    neighborhood: 'حي 7 - الشارع الرئيسي',
    logoUrl: '',
    brandColor: '#059669',
    isOpen: true,
    isVip: true,
    showOnHome: true,
    dailyOffer: 'عروض خاصة على الخضار والفواكه الطازجة',
    phone: '08-9923456',
    whatsapp: '972521234567',
    hours: '07:30 - 22:30',
    description: 'جميع المواد التموينية والمنزلية بأسعار منافسة وجودة عالية.',
    mapUrl: 'https://maps.google.com/?q=Rahat',
    ownerPin: '1234',
  },
  {
    id: 'biz-3',
    name: 'مركز التقنية للهواتف',
    category: 'إلكترونيات وصيانة',
    neighborhood: 'المركز التجاري - السوق البلدي',
    logoUrl: '',
    brandColor: '#2563eb',
    isOpen: true,
    isVip: true,
    showOnHome: true,
    dailyOffer: 'فحص مجاني وحماية شاشة هدية مع كل صيانة',
    phone: '08-9934567',
    whatsapp: '972541234567',
    hours: '09:00 - 21:00',
    description: 'بيع وصيانة الهواتف الذكية، الحواسيب وجميع الإكسسوارات الأصلية بكفالة.',
    mapUrl: 'https://maps.google.com/?q=Rahat',
    ownerPin: '1234',
  },
  {
    id: 'biz-4',
    name: 'مخبز وحلويات الشام',
    category: 'مخابز وحلويات',
    neighborhood: 'حي 4',
    logoUrl: '',
    brandColor: '#dc2626',
    isOpen: false,
    isVip: false,
    showOnHome: true,
    dailyOffer: 'كنافة نابلسية ساخنة يومياً بعد العصر',
    phone: '08-9945678',
    whatsapp: '972531234567',
    hours: '06:00 - 21:00',
    description: 'مخبوزات طازجة ومعجنات وحلويات شرقية وغربية لجميع المناسبات.',
    mapUrl: 'https://maps.google.com/?q=Rahat',
    ownerPin: '1234',
  },
  {
    id: 'biz-5',
    name: 'صيدلية الشفاء رهط',
    category: 'صحة وصيدليات',
    neighborhood: 'ضاحية 1 - المدخل الرئيسي',
    logoUrl: '',
    brandColor: '#0d9488',
    isOpen: true,
    isVip: false,
    showOnHome: true,
    dailyOffer: 'خصم 20% على منتجات العناية بالبشرة',
    phone: '08-9956789',
    whatsapp: '972509876543',
    hours: '08:00 - 23:00',
    description: 'أدوية، مستحضرات طبية وتجميلية، واستشارات صيدلانية متكاملة.',
    mapUrl: 'https://maps.google.com/?q=Rahat',
    ownerPin: '1234',
  },
  {
    id: 'biz-6',
    name: 'بوتيك الأناقة للملابس',
    category: 'أزياء وملابس',
    neighborhood: 'المركز التجاري - السوق البلدي',
    logoUrl: '',
    brandColor: '#7c3aed',
    isOpen: true,
    isVip: false,
    showOnHome: true,
    dailyOffer: 'تشكيلة الموسم الجديد بأسعار افتتاحية',
    phone: '08-9967890',
    whatsapp: '972528765432',
    hours: '09:30 - 21:30',
    description: 'أحدث تشكيلات الملابس العصرية والأحذية لجميع أفراد العائلة.',
    mapUrl: 'https://maps.google.com/?q=Rahat',
    ownerPin: '1234',
  },
];

const STORAGE_KEY = 'rahatpost_directory_businesses_v2';
const SYNC_EVENT = 'rahatpost-directory-updated';

export function loadRahatBusinesses(): RahatBusiness[] {
  if (typeof window === 'undefined') return INITIAL_RAHAT_BUSINESSES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_RAHAT_BUSINESSES;
    const parsed = JSON.parse(raw) as RahatBusiness[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Fallback safely to initial data
  }
  return INITIAL_RAHAT_BUSINESSES;
}

export function saveRahatBusinesses(list: RahatBusiness[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  } catch {
    // Ignore storage quota errors safely
  }
}

export function subscribeRahatDirectory(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const handler = () => callback();
  window.addEventListener(SYNC_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(SYNC_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}
