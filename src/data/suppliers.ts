import type { Supplier } from '@/core/types';

export const SUPPLIERS: Supplier[] = [
  {
    id: 'sup-moscow', name: 'МосТорг Логистик', cityId: 'moscow',
    productIds: ['smartphone', 'laptop', 'kettle', 'multicooker', 'vacuum', 'heater',
      'soap', 'tp', 'detergent'],
    priceMultiplier: 1.0, leadTimeDays: 2, reliability: 0.96, minOrderQuantity: 10,
  },
  {
    id: 'sup-spb', name: 'НеваТрейд', cityId: 'spb',
    productIds: ['monitor', 'router', 'iron', 'hairdryer', 'blender', 'humidifier',
      'shampoo', 'flour', 'sugar'],
    priceMultiplier: 1.05, leadTimeDays: 3, reliability: 0.94, minOrderQuantity: 10,
  },
  {
    id: 'sup-yekat', name: 'УралСнаб', cityId: 'yekaterinburg',
    productIds: ['ssd', 'camera', 'drawing-tablet', 'microwave', 'toaster',
      'buckwheat', 'rice', 'salt'],
    priceMultiplier: 0.95, leadTimeDays: 4, reliability: 0.93, minOrderQuantity: 20,
  },
  {
    id: 'sup-nsk', name: 'СибирьГрупп', cityId: 'novosibirsk',
    productIds: ['headphones', 'smartwatch', 'heater', 'blender', 'iron',
      'buckwheat', 'flour', 'oil', 'detergent'],
    priceMultiplier: 0.9, leadTimeDays: 5, reliability: 0.91, minOrderQuantity: 20,
  },
  {
    id: 'sup-kazan', name: 'КазаньТорг', cityId: 'kazan',
    productIds: ['router', 'tablet', 'kettle', 'vacuum', 'microwave', 'humidifier',
      'soap', 'tp', 'rice'],
    priceMultiplier: 0.98, leadTimeDays: 3, reliability: 0.94, minOrderQuantity: 15,
  },
  {
    id: 'sup-rostov', name: 'ДонХоз', cityId: 'rostov',
    productIds: ['multicooker', 'toaster', 'iron', 'hairdryer',
      'flour', 'sugar', 'salt', 'oil', 'shampoo', 'tp'],
    priceMultiplier: 0.93, leadTimeDays: 4, reliability: 0.92, minOrderQuantity: 20,
  },
  {
    id: 'sup-vvo', name: 'ВостокИмпорт', cityId: 'vladivostok',
    productIds: ['smartphone', 'laptop', 'tablet', 'smartwatch', 'headphones',
      'monitor', 'ssd', 'camera', 'drawing-tablet'],
    priceMultiplier: 0.75, leadTimeDays: 7, reliability: 0.88, minOrderQuantity: 50,
  },
  {
    id: 'sup-klg', name: 'БалтикИмпорт', cityId: 'kaliningrad',
    productIds: ['smartphone', 'laptop', 'tablet', 'router', 'headphones',
      'camera', 'blender', 'vacuum'],
    priceMultiplier: 0.8, leadTimeDays: 5, reliability: 0.82, minOrderQuantity: 30,
  },
];

export function getSupplier(id: string): Supplier | undefined {
  return SUPPLIERS.find((s) => s.id === id);
}

export function getSuppliersForCity(cityId: string): Supplier[] {
  return SUPPLIERS.filter((s) => s.cityId === cityId);
}
