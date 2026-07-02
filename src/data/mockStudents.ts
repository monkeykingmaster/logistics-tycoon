/**
 * Deterministic synthetic student data for the Teacher Cabinet demo.
 *
 * All randomness goes through a seeded PRNG so the same seed produces the
 * same class on every reload. The "Regenerate" button in Settings calls
 * `generateMockStudents(Date.now())` to break determinism on demand.
 */

export type Performance = 'top' | 'average' | 'struggling';

export interface MockError {
  type:
    | 'no_eoq'
    | 'no_safety_stock'
    | 'wrong_supplier'
    | 'overflow'
    | 'late_response'
    | 'wrong_route_mode'
    | 'overordering'
    | 'understocking';
  description: string;
  gameDateInSession: string;
  severityImpact: number;
}

export interface MockSession {
  id: string;
  date: string;
  scenarioName: string;
  outcome: 'victory' | 'bankruptcy' | 'incomplete';
  finalValuation: number;
  monthsPlayed: number;
  decisionsCount: number;
  mistakesCount: number;
  avgReactionTimeSec: number;
  formulasUsed: { eoq: number; abcxyz: number; safetyStock: number };
  eventsTotal: number;
  eventsHandledWell: number;
  errorLog: MockError[];
  durationMinutes: number;
}

export interface MockStudent {
  id: string;
  firstName: string;
  lastName: string;
  patronymic: string;
  avatarColor: string;
  groupId: string;
  studentBookNumber: string;
  email: string;
  enrollDate: string;
  performance: Performance;
  sessions: MockSession[];
  currentGrade: number;
  totalPlaytimeMinutes: number;
  lastActiveDate: string;
}

// --- Seeded RNG ---
function mulberry32(seed: number) {
  let s = seed >>> 0;
  return function rng(): number {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)] as T;
}

function range(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min);
}

function intRange(rng: () => number, min: number, max: number): number {
  return Math.floor(range(rng, min, max + 1));
}

// --- Russian name pools ---
const FIRST_NAMES_M = [
  'Александр', 'Дмитрий', 'Максим', 'Иван', 'Никита',
  'Артём', 'Михаил', 'Кирилл', 'Егор', 'Андрей',
];
const FIRST_NAMES_F = [
  'Анастасия', 'Мария', 'Елена', 'Виктория', 'Полина',
  'София', 'Дарья', 'Анна', 'Алиса', 'Ксения',
];
const LAST_NAMES_M = [
  'Иванов', 'Петров', 'Смирнов', 'Кузнецов', 'Соколов',
  'Попов', 'Лебедев', 'Козлов', 'Новиков', 'Морозов',
];
const LAST_NAMES_F = [
  'Иванова', 'Петрова', 'Смирнова', 'Кузнецова', 'Соколова',
  'Попова', 'Лебедева', 'Козлова', 'Новикова', 'Морозова',
];
const PATRONYMICS_M = [
  'Александрович', 'Дмитриевич', 'Иванович', 'Сергеевич', 'Андреевич',
];
const PATRONYMICS_F = [
  'Александровна', 'Дмитриевна', 'Ивановна', 'Сергеевна', 'Андреевна',
];

const AVATAR_COLORS = [
  '#FF8B3D', '#2B4570', '#52B788', '#E63946',
  '#FFD166', '#9B5DE5', '#00BBF9', '#F15BB5',
  '#06D6A0', '#118AB2', '#EF476F', '#073B4C',
];

const SCENARIO_NAMES = [
  'Базовый сценарий: первый месяц',
  'Логистический кризис 2024',
  'Сезонный пик: Новый год',
  'Санкционный шок',
  'Расширение в Сибирь',
];

const ERROR_TEMPLATES: Record<MockError['type'], (qty: number, product: string) => string> = {
  no_eoq: (q, p) => `Заказал ${q} ${p} без расчёта EOQ — переплатил за хранение`,
  no_safety_stock: (_q, p) => `Не создал страховой запас по ${p}, попал в дефицит при срыве поставки`,
  wrong_supplier: (_q, p) => `Выбрал дальнего поставщика для ${p} вместо местного — потерял 5 дней`,
  overflow: () => 'Превысил вместимость склада на 12 паллет, штраф 12 000 ₽/день',
  late_response: () => 'Реагировал на событие 45+ минут — потерял 3 контракта',
  wrong_route_mode: (q, p) => `Отправил ${q} ${p} грузовиком там, где ж/д была вдвое дешевле`,
  overordering: (q, p) => `Заказал ${q} ед. ${p} — заморозил 2.5M ₽ на 30 дней`,
  understocking: (q, p) => `Заказал всего ${q} ед. ${p} — потерял контракт на 1.8M ₽`,
};

const PRODUCT_NAMES = [
  'смартфонов', 'ноутбуков', 'мониторов', 'роутеров', 'мультиварок',
  'утюгов', 'микроволновок', 'мешков муки', 'упаковок туалетной бумаги',
];

const TRANSLITERATE_MAP: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
  и: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
  с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh',
  щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

function transliterate(s: string): string {
  return s
    .toLowerCase()
    .split('')
    .map((c) => TRANSLITERATE_MAP[c] ?? c)
    .join('');
}

function computeGradeFromValuation(avgValuation: number, perf: Performance): number {
  if (perf === 'top') {
    return avgValuation >= 70_000_000 ? 5 : 4;
  }
  if (perf === 'struggling') {
    return avgValuation >= 25_000_000 ? 3 : 2;
  }
  if (avgValuation >= 55_000_000) return 5;
  if (avgValuation >= 40_000_000) return 4;
  if (avgValuation >= 25_000_000) return 3;
  return 2;
}

function generateError(
  rng: () => number,
  perf: Performance,
  gameDayOfSession: number,
): MockError {
  const types: Array<MockError['type']> = [
    'no_eoq', 'no_safety_stock', 'wrong_supplier', 'overflow',
    'late_response', 'wrong_route_mode', 'overordering', 'understocking',
  ];
  const type = pick(rng, types);
  const qty =
    type === 'overordering'
      ? intRange(rng, 500, 2000)
      : type === 'understocking'
        ? intRange(rng, 5, 30)
        : intRange(rng, 50, 500);
  const product = pick(rng, PRODUCT_NAMES);
  const baseImpact = perf === 'top' ? 50_000 : perf === 'average' ? 200_000 : 500_000;
  const impact = Math.round(baseImpact * (0.5 + rng() * 1.5));
  const gameDate = new Date(2026, 0, gameDayOfSession);
  return {
    type,
    description: ERROR_TEMPLATES[type](qty, product),
    gameDateInSession: gameDate.toISOString(),
    severityImpact: impact,
  };
}

function generateSession(
  rng: () => number,
  perf: Performance,
  sessionIndex: number,
  totalSessions: number,
  enrollDate: Date,
): MockSession {
  const valuationByPerf = {
    top: () => intRange(rng, 60_000_000, 90_000_000),
    average: () => intRange(rng, 30_000_000, 55_000_000),
    struggling: () => intRange(rng, 5_000_000, 25_000_000),
  };
  const mistakesByPerf = {
    top: () => intRange(rng, 1, 3),
    average: () => intRange(rng, 4, 8),
    struggling: () => intRange(rng, 8, 15),
  };
  const reactionByPerf = {
    top: () => Math.round(range(rng, 30, 90)),
    average: () => Math.round(range(rng, 90, 180)),
    struggling: () => Math.round(range(rng, 180, 300)),
  };
  const formulasByPerf = {
    top: () => intRange(rng, 5, 10),
    average: () => intRange(rng, 2, 5),
    struggling: () => intRange(rng, 0, 2),
  };

  // Outcome distribution
  const outcomeRoll = rng();
  let outcome: MockSession['outcome'];
  if (perf === 'top') outcome = outcomeRoll < 0.85 ? 'victory' : outcomeRoll < 0.95 ? 'incomplete' : 'bankruptcy';
  else if (perf === 'average') outcome = outcomeRoll < 0.55 ? 'victory' : outcomeRoll < 0.85 ? 'incomplete' : 'bankruptcy';
  else outcome = outcomeRoll < 0.25 ? 'victory' : outcomeRoll < 0.55 ? 'incomplete' : 'bankruptcy';

  const finalValuation =
    outcome === 'bankruptcy'
      ? intRange(rng, -2_000_000, 5_000_000)
      : valuationByPerf[perf]();

  const monthsPlayed = outcome === 'incomplete' ? intRange(rng, 3, 9) : 12;
  const mistakesCount = mistakesByPerf[perf]();
  const errorLog: MockError[] = [];
  const targetErrors = Math.min(mistakesCount, intRange(rng, 3, 7));
  for (let i = 0; i < targetErrors; i++) {
    errorLog.push(generateError(rng, perf, intRange(rng, 5, 30 * monthsPlayed)));
  }

  // Session date relative to NOW: clustered in the last 30 days, with the
  // most recent session typically falling in the last 7 days so the
  // "sessions this week" dashboard metric is non-zero on first paint.
  void enrollDate;
  const now = new Date();
  const daysAgo = totalSessions > 0
    ? Math.max(0, Math.round(30 * (1 - (sessionIndex + 1) / totalSessions)) + intRange(rng, 0, 3))
    : 0;
  const date = new Date(now);
  date.setDate(date.getDate() - daysAgo);
  date.setHours(intRange(rng, 9, 20), intRange(rng, 0, 59), 0, 0);

  return {
    id: `sess-${sessionIndex}-${Math.floor(rng() * 1e9)}`,
    date: date.toISOString(),
    scenarioName: pick(rng, SCENARIO_NAMES),
    outcome,
    finalValuation,
    monthsPlayed,
    decisionsCount: intRange(rng, 40, 200),
    mistakesCount,
    avgReactionTimeSec: reactionByPerf[perf](),
    formulasUsed: {
      eoq: formulasByPerf[perf](),
      abcxyz: Math.max(0, formulasByPerf[perf]() - 1),
      safetyStock: Math.max(0, formulasByPerf[perf]() - 2),
    },
    eventsTotal: intRange(rng, 8, 20),
    eventsHandledWell:
      perf === 'top'
        ? intRange(rng, 7, 18)
        : perf === 'average'
          ? intRange(rng, 4, 12)
          : intRange(rng, 1, 6),
    errorLog,
    durationMinutes: intRange(rng, 25, 90),
  };
}

export function generateMockStudents(seed = 42): MockStudent[] {
  const rng = mulberry32(seed);
  const students: MockStudent[] = [];

  const distribution: Performance[] = [
    ...Array(4).fill('top'),
    ...Array(12).fill('average'),
    ...Array(4).fill('struggling'),
  ] as Performance[];
  // Shuffle distribution so positions in list vary
  for (let i = distribution.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = distribution[i]!;
    distribution[i] = distribution[j]!;
    distribution[j] = tmp;
  }

  const enrollDate = new Date('2023-09-01T00:00:00.000Z');

  for (let i = 0; i < 20; i++) {
    const isMale = rng() < 0.5;
    const firstName = pick(rng, isMale ? FIRST_NAMES_M : FIRST_NAMES_F);
    const lastName = pick(rng, isMale ? LAST_NAMES_M : LAST_NAMES_F);
    const patronymic = pick(rng, isMale ? PATRONYMICS_M : PATRONYMICS_F);
    const groupId = i < 10 ? 'Л-21-1' : 'Л-21-2';
    const perf = distribution[i]!;

    const sessionsCount = intRange(rng, 3, 5);
    const sessions: MockSession[] = [];
    for (let s = 0; s < sessionsCount; s++) {
      sessions.push(generateSession(rng, perf, s, sessionsCount, enrollDate));
    }

    const validSessions = sessions.filter((s) => s.outcome !== 'incomplete');
    const avgValuation =
      validSessions.length > 0
        ? validSessions.reduce((sum, s) => sum + s.finalValuation, 0) / validSessions.length
        : 0;
    const currentGrade = computeGradeFromValuation(avgValuation, perf);
    const totalPlaytime = sessions.reduce((s, x) => s + x.durationMinutes, 0);
    const lastSession = sessions[sessions.length - 1]!;

    students.push({
      id: `stu-${i + 1}`,
      firstName,
      lastName,
      patronymic,
      avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length]!,
      groupId,
      studentBookNumber: `21${String(i + 1).padStart(4, '0')}-Л`,
      email: `${transliterate(lastName)}.${transliterate(firstName)}@university.edu`,
      enrollDate: '2023-09-01',
      performance: perf,
      sessions,
      currentGrade,
      totalPlaytimeMinutes: totalPlaytime,
      lastActiveDate: lastSession.date,
    });
  }

  return students;
}

/** Daily activity for the last 30 days, aggregated across students. */
export function buildDailyActivity(
  students: MockStudent[],
): Array<{ date: string; sessions: number }> {
  const today = new Date();
  const days: Array<{ date: string; sessions: number }> = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    days.push({ date: key, sessions: 0 });
  }
  const map = new Map(days.map((d) => [d.date, d]));
  // Distribute sessions deterministically across the last 30 days
  let rngSeed = 1234567;
  function rng() {
    rngSeed = (rngSeed * 9301 + 49297) % 233280;
    return rngSeed / 233280;
  }
  for (const s of students) {
    for (let i = 0; i < s.sessions.length; i++) {
      const dayOffset = Math.floor(rng() * 30);
      const targetDate = new Date(today);
      targetDate.setDate(targetDate.getDate() - dayOffset);
      const key = targetDate.toISOString().slice(0, 10);
      const entry = map.get(key);
      if (entry) entry.sessions += 1;
    }
  }
  return days;
}
