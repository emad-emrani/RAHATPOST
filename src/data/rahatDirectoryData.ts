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
  dailyOffer?: string;
  phone: string;
  whatsapp: string;
  hours: string;
  description: string;
  wazeUrl?: string;
}

export const INITIAL_RAHAT_BUSINESSES: RahatBusiness[] = [
  {
    id: 'biz-1',
    name: 'مطعم ومشاوي الأصيل',
    category: 'مطاعم ومقاهي',
    neighborhood: 'حي 1 - المركز التجاري',
    logoUrl: '/logos/alaseel.png',
    brandColor: '#d97706',
    isOpen: true,
    isVip: true,
    showOnHome: true,
    dailyOffer: 'خصم 15% على وجبات العائلات اليوم',
    phone: '08-9912345',
    whatsapp: '972501234567',
    hours: '10:00 - 23:30',
    description: 'أشهى المشاوي الشرقية والوجبات السريعة في قلب مدينة رهط.'
  },
  {
    id: 'biz-2',
    name: 'سوبرماركت النور',
    category: 'تسوق وتموين',
    neighborhood: 'حي 7 - الشارع الرئيسي',
    logoUrl: '/logos/alnoor.png',
    brandColor: '#059669',
    isOpen: true,
    isVip: false,
    showOnHome: true,
    dailyOffer: 'عروض خاصة على الخضار والفواكه الطازجة',
    phone: '08-9923456',
    whatsapp: '972521234567',
    hours: '07:30 - 22:00',
    description: 'جميع المواد التموينية والمنزلية بأسعار منافسة وخدمة توصيل.'
  },
  {
    id: 'biz-3',
    name: 'مركز التقنية للهواتف',
    category: 'إلكترونيات وصيانة',
    neighborhood: 'المركز التجاري - السوق البلدي',
    logoUrl: '/logos/techcenter.png',
    brandColor: '#2563eb',
    isOpen: true,
    isVip: true,
    showOnHome: true,
    dailyOffer: 'فحص مجاني وصيانة فورية لجميع الأجهزة',
    phone: '08-9934567',
    whatsapp: '972541234567',
    hours: '09:00 - 21:00',
    description: 'بيع وصيانة الهواتف الذكية، الحواسيب وجميع الإكسسوارات الأصلية.'
  },
  {
    id: 'biz-4',
    name: 'مخبز وحلويات الشام',
    category: 'مخابز وحلويات',
    neighborhood: 'حي 4 - قرب المسجد',
    logoUrl: '/logos/alsham.png',
    brandColor: '#dc2626',
    isOpen: false,
    isVip: false,
    showOnHome: true,
    dailyOffer: 'كنافة نابلسية طازجة يومياً بعد العصر',
    phone: '08-9945678',
    whatsapp: '972531234567',
    hours: '06:00 - 20:00',
    description: 'مخبوزات طازجة، معجنات وحلويات شرقية وغربية لكافة المناسبات.'
  }
];
