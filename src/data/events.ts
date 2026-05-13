import type { EventCategory, EventEffect, Severity } from '@/core/types';

export interface EventTemplate {
  id: string;
  category: EventCategory;
  title: string;
  description: string;
  severity: Severity;
  durationDays: number;
  baseEffects: EventEffect[];
}

export const EVENT_TEMPLATES: EventTemplate[] = [
  // natural
  {
    id: 'ev-snowstorm',
    category: 'natural',
    title: 'Снежный шторм',
    description: 'Сильный снегопад блокирует трассы на 2-3 дня.',
    severity: 3,
    durationDays: 3,
    baseEffects: [{ kind: 'speedMultiplier', value: 0.4 }],
  },
  {
    id: 'ev-flood',
    category: 'natural',
    title: 'Паводок',
    description: 'Затопление участков федеральных трасс.',
    severity: 4,
    durationDays: 7,
    baseEffects: [{ kind: 'speedMultiplier', value: 0.3 }],
  },
  {
    id: 'ev-heatwave',
    category: 'natural',
    title: 'Аномальная жара',
    description: 'Падает спрос на горячие напитки, растёт на холодильное оборудование.',
    severity: 2,
    durationDays: 10,
    baseEffects: [{ kind: 'demandMultiplier', value: 0.85 }],
  },
  {
    id: 'ev-icestorm',
    category: 'natural',
    title: 'Ледяной дождь',
    description: 'Гололёд резко увеличивает риск аварий и снижает скорость.',
    severity: 3,
    durationDays: 2,
    baseEffects: [{ kind: 'speedMultiplier', value: 0.5 }],
  },

  // political
  {
    id: 'ev-fx-spike',
    category: 'political',
    title: 'Скачок курса валют',
    description: 'Резкое ослабление рубля повышает закупочные цены импортных SKU.',
    severity: 4,
    durationDays: 14,
    baseEffects: [{ kind: 'priceMultiplier', value: 1.2 }],
  },
  {
    id: 'ev-sanctions',
    category: 'political',
    title: 'Новые санкции',
    description: 'Часть категорий A временно недоступна у привычных поставщиков.',
    severity: 5,
    durationDays: 21,
    baseEffects: [{ kind: 'priceMultiplier', value: 1.3 }],
  },
  {
    id: 'ev-fuel-tax',
    category: 'political',
    title: 'Рост акциза на топливо',
    description: 'Себестоимость перевозок увеличивается.',
    severity: 2,
    durationDays: 30,
    baseEffects: [{ kind: 'priceMultiplier', value: 1.1 }],
  },
  {
    id: 'ev-border-closure',
    category: 'political',
    title: 'Закрытие погранперехода',
    description: 'Калининградское направление временно заблокировано.',
    severity: 5,
    durationDays: 5,
    baseEffects: [{ kind: 'blockRoute', target: 'kgd', value: 1 }],
  },

  // operational
  {
    id: 'ev-driver-strike',
    category: 'operational',
    title: 'Забастовка водителей',
    description: 'Доступно меньше водителей, скорость доставок падает.',
    severity: 3,
    durationDays: 4,
    baseEffects: [{ kind: 'speedMultiplier', value: 0.7 }],
  },
  {
    id: 'ev-warehouse-fire',
    category: 'operational',
    title: 'Пожар на складе',
    description: 'Часть стока повреждена, нужно восстановление.',
    severity: 5,
    durationDays: 1,
    baseEffects: [{ kind: 'damage', value: 0.15 }],
  },
  {
    id: 'ev-it-outage',
    category: 'operational',
    title: 'Сбой WMS',
    description: 'Складские операции замедляются на сутки.',
    severity: 2,
    durationDays: 1,
    baseEffects: [{ kind: 'speedMultiplier', value: 0.8 }],
  },
  {
    id: 'ev-demand-spike',
    category: 'operational',
    title: 'Маркетинговый всплеск',
    description: 'Партнёр запустил рекламу — спрос временно вырос.',
    severity: 1,
    durationDays: 7,
    baseEffects: [{ kind: 'demandMultiplier', value: 1.4 }],
  },
];
