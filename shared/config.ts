import type { Category, I18n } from './types';

/**
 * Dorixona sozlamalari. Bu yerdagi qiymatlarni o'zingiznikiga almashtiring
 * va qayta deploy qiling.
 */
export const STORE = {
  name: 'Farmaceftika',
  phone: '+998 90 000 00 00',
  address: {
    uz: "Toshkent sh., Amir Temur ko'chasi, 1",
    ru: 'г. Ташкент, ул. Амира Темура, 1',
    en: '1 Amir Temur St, Tashkent',
  } as I18n,
  hours: {
    uz: 'Har kuni 08:00 – 23:00',
    ru: 'Ежедневно 08:00 – 23:00',
    en: 'Daily 08:00 – 23:00',
  } as I18n,
  currency: 'UZS',
  /** Yetkazib berish narxi (so'm) */
  deliveryFee: 15000,
  /** Shu summadan boshlab yetkazib berish bepul (so'm) */
  freeDeliveryFrom: 200000,
  /** Minimal buyurtma summasi (so'm) */
  minOrder: 10000,
};

export const CATEGORIES: Category[] = [
  { id: 'pain', icon: 'pill', color: '#ef4444', name: { uz: "Og'riq va isitma", ru: 'Боль и температура', en: 'Pain & fever' } },
  { id: 'cold', icon: 'thermometer-snowflake', color: '#3b82f6', name: { uz: 'Shamollash va gripp', ru: 'Простуда и грипп', en: 'Cold & flu' } },
  { id: 'antibiotics', icon: 'shield-plus', color: '#8b5cf6', name: { uz: 'Antibiotiklar', ru: 'Антибиотики', en: 'Antibiotics' } },
  { id: 'vitamins', icon: 'sparkles', color: '#f59e0b', name: { uz: 'Vitaminlar', ru: 'Витамины', en: 'Vitamins' } },
  { id: 'digestive', icon: 'activity', color: '#10b981', name: { uz: "Oshqozon-ichak", ru: 'ЖКТ', en: 'Digestive' } },
  { id: 'heart', icon: 'heart-pulse', color: '#e11d48', name: { uz: 'Yurak va qon bosimi', ru: 'Сердце и давление', en: 'Heart & BP' } },
  { id: 'allergy', icon: 'flower', color: '#14b8a6', name: { uz: 'Allergiya', ru: 'Аллергия', en: 'Allergy' } },
  { id: 'kids', icon: 'baby', color: '#ec4899', name: { uz: 'Bolalar uchun', ru: 'Для детей', en: 'For kids' } },
  { id: 'devices', icon: 'stethoscope', color: '#64748b', name: { uz: 'Tibbiy buyumlar', ru: 'Медизделия', en: 'Medical supplies' } },
];
