export const TABS = [
  { id: 'dashboard', label: 'መነሻ' },
  { id: 'new-order', label: 'አዲስ ትዕዛዝ' },
  { id: 'orders', label: 'ትዕዛዞች' },
  { id: 'reports', label: 'ወርሃዊ ሂሳብ' },
];

export const GARMENT_CATEGORIES = {
  KEMIS: 'የሴት ሀበሻ ቀሚስ',
  MEN_SUIT: 'የወንድ ሀገር ልብስ (ሸሚዝ እና ሱሪ)',
  WEDDING_TIBEB: 'የሰርግ እና ፕሮግራም ጥለት',
};

export const GARMENT_CATEGORY_OPTIONS = [
  {
    value: GARMENT_CATEGORIES.KEMIS,
    label: 'የሴት ሀበሻ ቀሚስ',
    shortLabel: 'የሴት ሀበሻ ቀሚስ',
    defaultGender: 'ሴት',
    image: '/images/habesha-kemis.jpg',
  },
  {
    value: GARMENT_CATEGORIES.MEN_SUIT,
    label: 'የወንድ ሀገር ልብስ (ሸሚዝ እና ሱሪ)',
    shortLabel: 'የወንድ የሀገር ልብስ',
    defaultGender: 'ወንድ',
    image: '/images/habesha-men.jpg',
  },
  {
    value: GARMENT_CATEGORIES.WEDDING_TIBEB,
    label: 'የሰርግ እና ፕሮግራም ጥለት',
    shortLabel: 'የሰርግ እና ፕሮግራም ጥለት',
    defaultGender: 'ሴት',
    image: '/images/habesha-kemis.jpg',
  },
];

export const KEMIS_MEASUREMENTS = [
  { key: 'shoulder', label: 'ትከሻ' },
  { key: 'chest', label: 'ደረት' },
  { key: 'waist', label: 'ወገብ' },
  { key: 'hip', label: 'ዳሌ' },
  { key: 'sleeve_length', label: 'የእጅጌ ቁመት' },
  { key: 'arm_circumference', label: 'የእጅ ዙሪያ' },
  { key: 'full_length', label: 'የቀሚስ ሙሉ ቁመት' },
];

export const MEN_SHIRT_MEASUREMENTS = [
  { key: 'shirt_shoulder', label: 'ትከሻ' },
  { key: 'shirt_chest', label: 'ደረት' },
  { key: 'shirt_stomach', label: 'ሆድ' },
  { key: 'shirt_sleeve_length', label: 'የእጅጌ ቁመት' },
  { key: 'shirt_cuff', label: 'የእጅ ዙሪያ (ካፍ)' },
  { key: 'shirt_collar', label: 'አንገት (ኮሌታ)' },
  { key: 'shirt_length', label: 'የሸሚዝ ቁመት' },
];

export const MEN_TROUSER_MEASUREMENTS = [
  { key: 'trouser_waist', label: 'ወገብ' },
  { key: 'trouser_hip', label: 'ዳሌ' },
  { key: 'trouser_thigh', label: 'ጭን' },
  { key: 'trouser_leg_opening', label: 'እግር ዙሪያ' },
  { key: 'trouser_length', label: 'የሱሪ ቁመት' },
];

export const ORDER_STATUSES = [
  'አልተጀመረም',
  'እየተሰፋ ነው',
  'አልቋል',
  'ተረክቧል',
];

export const STATUS_FILTERS = ['ሁሉም', ...ORDER_STATUSES];

export const NEXT_STATUS_MAP = {
  'አልተጀመረም': 'እየተሰፋ ነው',
  'እየተሰፋ ነው': 'አልቋል',
  'አልቋል': 'ተረክቧል',
  'ተረክቧል': null,
};

export const STATUS_STYLES = {
  'አልተጀመረም': {
    badge: 'bg-[#FAF6F0] text-[#78716C] border border-[#EAE2D6]',
    dot: 'bg-[#78716C]',
  },
  'እየተሰፋ ነው': {
    badge: 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]',
    dot: 'bg-[#B45309]',
  },
  'አልቋል': {
    badge: 'bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]',
    dot: 'bg-[#15803D]',
  },
  'ተረክቧል': {
    badge: 'bg-[#15803D] text-white border border-[#15803D]',
    dot: 'bg-white',
  },
};

export const MEASUREMENT_CM_OPTIONS = Array.from(
  { length: 101 },
  (_, index) => 20 + index
);

export const AMHARIC_MONTHS = [
  'ጥር (1)',
  'የካቲት (2)',
  'መጋቢት (3)',
  'ሚያዝያ (4)',
  'ግንቦት (5)',
  'ሰኔ (6)',
  'ሐምሌ (7)',
  'ነሐሴ (8)',
  'መስከረም (9)',
  'ጥቅምት (10)',
  'ኅዳር (11)',
  'ታኅሣሥ (12)',
];
