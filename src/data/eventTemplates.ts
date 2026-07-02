import type { EventTemplate } from '@/core/types';

/**
 * Event catalog. Targets that depend on runtime context (e.g. "all routes
 * touching city X") leave `ids: []` and set `routesToCity` — the runtime
 * (eventScheduler.applyEventEffects) expands them at trigger time.
 */
export const EVENT_TEMPLATES: EventTemplate[] = [
  // === NATURAL (4) ===
  {
    id: 'storm_baltic',
    category: 'natural',
    baseSeverity: 3,
    emoji: '🌊',
    title: 'Шторм в Балтийском море',
    description:
      'Сильный шторм закрыл морские маршруты в Балтике. Сухогрузы стоят на рейде. Морские отправки Калининград↔СПб приостановлены на несколько дней.',
    newsHeadline: '🌊 Шторм в Балтике блокирует морские маршруты',
    effects: [
      {
        type: 'route_block',
        target: { type: 'route', ids: ['spb-kaliningrad', 'kaliningrad-spb'] },
        magnitude: 1,
        durationDays: 3,
      },
    ],
    weight: 10,
  },
  {
    id: 'winter_siberia',
    category: 'natural',
    baseSeverity: 2,
    emoji: '❄️',
    title: 'Аномальные морозы в Сибири',
    description:
      'Температура опустилась до −45°C в районе Новосибирска и Екатеринбурга. Фуры идут медленнее, дороги обледенели, увеличиваются простои.',
    newsHeadline: '❄️ Морозы −45°C: маршруты в Сибирь замедлены',
    effects: [
      {
        type: 'route_delay',
        target: { type: 'route', ids: [], routesToCity: ['novosibirsk', 'yekaterinburg'] },
        magnitude: 0.3,
        durationDays: 5,
      },
    ],
    weight: 8,
  },
  {
    id: 'flood_volga',
    category: 'natural',
    baseSeverity: 4,
    emoji: '🌧️',
    title: 'Паводок в Поволжье',
    description:
      'Весенний паводок затопил подъездные пути к складам в Казани. Часть складских мощностей не функционирует. Маршруты через Казань замедлены.',
    newsHeadline: '🌧️ Паводок в Казани, частичная блокировка складов',
    effects: [
      {
        type: 'capacity_loss',
        target: { type: 'warehouse', ids: [], routesToCity: ['kazan'] },
        magnitude: 0.3,
        durationDays: 7,
      },
      {
        type: 'route_delay',
        target: { type: 'route', ids: [], routesToCity: ['kazan'] },
        magnitude: 0.2,
        durationDays: 5,
      },
    ],
    weight: 6,
  },
  {
    id: 'fog_caucasus',
    category: 'natural',
    baseSeverity: 2,
    emoji: '🌫️',
    title: 'Густой туман на Кавказе',
    description:
      'Туман снизил видимость на трассе М-4 Дон. Грузоперевозки в Ростов идут медленнее.',
    newsHeadline: '🌫️ Туман на М-4, доставка в Ростов замедлена',
    effects: [
      {
        type: 'route_delay',
        target: { type: 'route', ids: [], routesToCity: ['rostov'] },
        magnitude: 0.25,
        durationDays: 4,
      },
    ],
    weight: 9,
  },

  // === POLITICAL (4) ===
  {
    id: 'sanctions_electronics',
    category: 'political',
    baseSeverity: 4,
    emoji: '🚫',
    title: 'Новые санкции на электронику',
    description:
      'Введены ограничения на импорт электроники. Закупочные цены товаров категории A выросли по всем поставщикам.',
    newsHeadline: '🚫 Санкции: электроника подорожала',
    effects: [
      {
        type: 'price_increase',
        target: { type: 'category', ids: ['A'] },
        magnitude: 0.15,
        durationDays: 10,
      },
    ],
    weight: 5,
  },
  {
    id: 'customs_kaliningrad',
    category: 'political',
    baseSeverity: 3,
    emoji: '🛂',
    title: 'Усиленный таможенный контроль',
    description:
      'Калининград перешёл на усиленный режим таможенных проверок. Грузы из эксклава задерживаются и менее надёжны.',
    newsHeadline: '🛂 Усиленная таможня: задержки в Калининграде',
    effects: [
      {
        type: 'supplier_delay',
        target: { type: 'supplier', ids: ['sup-klg'] },
        magnitude: 3,
        durationDays: 7,
      },
      {
        type: 'reliability_drop',
        target: { type: 'supplier', ids: ['sup-klg'] },
        magnitude: 0.15,
        durationDays: 7,
      },
    ],
    weight: 6,
  },
  {
    id: 'devaluation',
    category: 'political',
    baseSeverity: 4,
    emoji: '💰',
    title: 'Девальвация рубля',
    description:
      'Рубль ослаб на 10%. Цены на импортные товары через Владивосток и Калининград выросли.',
    newsHeadline: '💰 Рубль упал, импорт подорожал на 10%',
    effects: [
      {
        type: 'price_increase',
        target: { type: 'supplier', ids: ['sup-vvo', 'sup-klg'] },
        magnitude: 0.1,
        durationDays: 14,
      },
    ],
    weight: 4,
  },
  {
    id: 'govcontract',
    category: 'political',
    baseSeverity: 3,
    emoji: '🤝',
    title: 'Предложение государственного контракта',
    description:
      'Министерство предлагает срочный контракт на поставку техники. 5 000 000 ₽ авансом, но поставщики на неделю переориентируются на госзаказ. В случае отказа — деньги не получите, но и обязательств нет.',
    newsHeadline: '🤝 Госконтракт на 5 млн ₽',
    effects: [],
    choices: [
      {
        id: 'accept',
        label: 'Принять (+2 500 000 ₽, поставщики менее надёжны 7 дн)',
        description: 'Мгновенный доход, но цепочки поставок страдают.',
        effects: [
          {
            type: 'instant_revenue',
            target: { type: 'all' },
            magnitude: 2_500_000,
            durationDays: 0,
          },
          {
            type: 'reliability_drop',
            target: { type: 'all' },
            magnitude: 0.1,
            durationDays: 7,
          },
        ],
      },
      {
        id: 'decline',
        label: 'Отклонить',
        description: 'Никаких эффектов.',
        effects: [],
      },
    ],
    weight: 3,
  },

  // === OPERATIONAL (4) ===
  {
    id: 'm7_accident',
    category: 'operational',
    baseSeverity: 2,
    emoji: '🚧',
    title: 'Авария на трассе М-7',
    description:
      'Серьёзное ДТП на М-7 между Москвой и Казанью. Объезд увеличивает время рейса.',
    newsHeadline: '🚧 Авария на М-7, МСК↔Казань замедлен',
    effects: [
      {
        type: 'route_delay',
        target: { type: 'route', ids: ['moscow-kazan', 'kazan-moscow'] },
        magnitude: 0.2,
        durationDays: 5,
      },
    ],
    weight: 9,
  },
  {
    id: 'truck_breakdown',
    category: 'operational',
    baseSeverity: 1,
    emoji: '⚙️',
    title: 'Поломка фуры',
    description: 'Один из ваших грузовиков сломался. Ремонт срочный.',
    newsHeadline: '⚙️ Поломка: списано 300 000 ₽ на ремонт',
    effects: [
      {
        type: 'instant_cost',
        target: { type: 'all' },
        magnitude: 300_000,
        durationDays: 0,
      },
    ],
    weight: 12,
  },
  {
    id: 'supplier_crisis',
    category: 'operational',
    baseSeverity: 3,
    emoji: '🏭',
    title: 'Поставщик на грани банкротства',
    description:
      'Один из ваших поставщиков испытывает финансовые трудности. Вы можете оказать поддержку (−2 000 000 ₽, он останется надёжным), либо игнорировать (он станет менее надёжным на 30 дней).',
    newsHeadline: '🏭 Поставщик в кризисе',
    effects: [],
    choices: [
      {
        id: 'support',
        label: 'Поддержать (−2 000 000 ₽, поставщик стабилен)',
        description: 'Сохраняет отношения.',
        effects: [
          {
            type: 'instant_cost',
            target: { type: 'all' },
            magnitude: 2_000_000,
            durationDays: 0,
          },
        ],
      },
      {
        id: 'ignore',
        label: 'Игнорировать (−20% надёжности на 30 дн)',
        description: 'Экономия сейчас, риски потом.',
        effects: [
          {
            type: 'reliability_drop',
            target: { type: 'supplier', ids: [] },
            magnitude: 0.2,
            durationDays: 30,
          },
        ],
      },
    ],
    weight: 5,
  },
  {
    id: 'warehouse_fire_nearby',
    category: 'operational',
    baseSeverity: 3,
    emoji: '🔥',
    title: 'Пожар на чужом складе',
    description:
      'Крупный пожар на складе конкурента вызвал дефицит товаров категории C. Цены подскочили — но и спрос на ваши товары вырос.',
    newsHeadline: '🔥 Дефицит на рынке: расходники растут в цене',
    effects: [
      {
        type: 'price_increase',
        target: { type: 'category', ids: ['C'] },
        magnitude: 0.2,
        durationDays: 10,
      },
      {
        type: 'demand_spike',
        target: { type: 'category', ids: ['C'] },
        magnitude: 1.5,
        durationDays: 10,
      },
    ],
    weight: 5,
  },
  {
    id: 'supplier_quality_issue',
    category: 'operational',
    baseSeverity: 3,
    emoji: '⚠️',
    title: 'Проблемы качества у поставщика',
    description:
      'Один из поставщиков срывает сроки и шлёт бракованные партии. Ближайшие 10 дней его доставки будут менее надёжными.',
    newsHeadline: '⚠️ Проблемы качества у одного из поставщиков',
    effects: [
      {
        type: 'reliability_drop',
        target: { type: 'supplier', ids: [] },
        magnitude: 0.15,
        durationDays: 10,
      },
    ],
    weight: 8,
  },
];

export function getEventTemplate(id: string): EventTemplate | undefined {
  return EVENT_TEMPLATES.find((t) => t.id === id);
}
