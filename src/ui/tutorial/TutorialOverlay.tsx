import { useEffect, useLayoutEffect, useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { Button } from '@/ui/components/button';
import { cn } from '@/lib/utils';
import type { ActiveView } from '@/core/types';

interface TutorialStep {
  id: string;
  targetSelector: string;
  title: string;
  description: string;
  arrowDirection: 'top' | 'bottom' | 'left' | 'right';
  highlight?: boolean;
  /** Force a particular view before this step renders. */
  requireView?: ActiveView;
  /** Force build-mode on/off before this step renders. */
  requireBuildMode?: boolean;
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'welcome',
    targetSelector: '[data-tutorial="hud"]',
    title: '👋 Добро пожаловать!',
    description:
      'Это панель управления. Здесь дата, баланс, стоимость компании и скорость. У вас 12 игровых месяцев, чтобы построить логистическую империю стоимостью 50 млн ₽.',
    arrowDirection: 'top',
  },
  {
    id: 'view-tabs',
    targetSelector: '[data-tutorial="view-tabs"]',
    title: '🏭 Два главных вида',
    description:
      'Склад — управление товарами и стеллажами. Карта России — отправки и поставщики. Переключайтесь клавишами W (склад) и M (карта).',
    arrowDirection: 'top',
  },
  {
    id: 'warehouse-rack',
    targetSelector: '[data-tutorial="build-rack"]',
    title: '🧱 Стеллажи = вместимость',
    description:
      'Один стеллаж хранит 20 паллет. Это вся ёмкость склада — если паллеты не помещаются, они «торчат снаружи» и каждый день платишь штраф за переполнение. Хочешь хранить больше товара — строй ещё стеллажи.',
    arrowDirection: 'left',
    highlight: true,
    requireView: 'warehouse',
    requireBuildMode: true,
  },
  {
    id: 'warehouse-dock',
    targetSelector: '[data-tutorial="build-dock"]',
    title: '🚛 Док разгрузки = пропускная способность',
    description:
      'Каждый док обрабатывает одну фуру за 12 игровых часов. Если все доки заняты — следующая поставка стоит в очереди и приходит позже. Один док пускает ~2 фуры в день. Доки можно ставить только по краю склада (фура должна подъехать снаружи).',
    arrowDirection: 'left',
    highlight: true,
    requireView: 'warehouse',
    requireBuildMode: true,
  },
  {
    id: 'warehouse-zones',
    targetSelector: '[data-tutorial="build-zone-a"]',
    title: '🟥 Зоны A/B/C = скидка на отгрузку',
    description:
      'Красим пол под категорию товара: зона A для дорогих/важных, B для средних, C для массовых. Каждая клетка зоны → −2% к стоимости доставки товаров этой категории (потолок −20%). 10 клеток зоны A = экономия 20% на отгрузке каждого A-товара.',
    arrowDirection: 'left',
    highlight: true,
    requireView: 'warehouse',
    requireBuildMode: true,
  },
  {
    id: 'procurement',
    targetSelector: '[data-tutorial="procurement-btn"]',
    title: '🛒 Шаг 1. Закупка',
    description:
      'Откройте «Закупки» и закажите что-нибудь у поставщика. Владивосток — дёшево, но 7 дней пути. Москва — мгновенно. Помечайте Priority-A товары для приоритета.',
    arrowDirection: 'right',
    highlight: true,
  },
  {
    id: 'contracts',
    targetSelector: '[data-tutorial="contracts-btn"]',
    title: '📋 Шаг 2. Контракты — выручка',
    description:
      'Города заказывают товары. Принимай → отгружай → получай оплату. ВАЖНО: обычные контракты дают 2-4 дня, а поставщик везёт 3-7 дней. Это значит: ХРАНИ ЗАПАС НА СКЛАДЕ. Без запаса успеешь только стартовые (8-9 дн) и редкие premium (rep > 75).',
    arrowDirection: 'right',
    highlight: true,
  },
  {
    id: 'forecaster',
    targetSelector: '[data-tutorial="warehouse-legend"]',
    title: '📊 Шаг 2½. Что закупать сейчас',
    description:
      'На складе всегда видна оранжевая панель «Что закупить» — это твой главный гид. Она показывает, какого товара тебе не хватит для будущих контрактов. Закупаешь по этому списку — выполняешь контракты вовремя.',
    arrowDirection: 'right',
    highlight: true,
    requireView: 'warehouse',
    requireBuildMode: false,
  },
  {
    id: 'hr',
    targetSelector: '[data-tutorial="hr-btn"]',
    title: '👥 Шаг 3. Кадры решают всё',
    description:
      'Здесь нанимаете грузчиков, водителей, менеджеров, аналитиков. Без свободного водителя отправка грузов невозможна. Аналитик включает EOQ-подсказки.',
    arrowDirection: 'right',
    highlight: true,
  },
  {
    id: 'fleet',
    targetSelector: '[data-tutorial="fleet-btn"]',
    title: '🚛 Шаг 4. Парк',
    description:
      'Каждый рейс требует свободной фуры. Износ накапливается с каждой поездкой. При condition < 30% — поломки в пути. Покупайте, ремонтируйте, расширяйте.',
    arrowDirection: 'right',
    highlight: true,
  },
  {
    id: 'tools',
    targetSelector: '[data-tutorial="tools-btn"]',
    title: '📐 Шаг 5. Образовательные инструменты',
    description:
      'EOQ-калькулятор, ABC/XYZ-анализ, расчёт страхового запаса. Это не украшение — это математика, которая реально снижает издержки.',
    arrowDirection: 'right',
    highlight: true,
    requireBuildMode: false,
  },
  {
    id: 'warehouse-selector',
    targetSelector: '[data-tutorial="warehouse-selector"]',
    title: '🏗 Шаг 6. Несколько складов',
    description:
      'Клик на этой пилюле переключает активный склад. Открыть новый склад можно через карту: кликните по городу → «Открыть склад здесь». Малый/средний/большой пресет.',
    arrowDirection: 'bottom',
    highlight: true,
  },
  {
    id: 'reputation',
    targetSelector: '[data-tutorial="reputation-badge"]',
    title: '⭐ Шаг 7. Репутация',
    description:
      'Стартуете на 50. Каждый выполненный контракт растит её, проваленный — режет. При rep > 75 открываются premium-контракты (×1.4 цена). При rep < 30 — только дешёвые.',
    arrowDirection: 'bottom',
    highlight: true,
  },
  {
    id: 'final',
    targetSelector: '[data-tutorial="hud"]',
    title: '🎯 Готовы стартовать!',
    description:
      'Цель: 50 млн ₽ стоимости за 12 месяцев. Закупай → принимай контракты → отгружай вовремя → расти репутацию → открывай новые склады. Удачи!',
    arrowDirection: 'top',
  },
];

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function TutorialOverlay() {
  const isActive = useGameStore((s) => s.tutorial.isActive);
  const currentStep = useGameStore((s) => s.tutorial.currentStep);
  const next = useGameStore((s) => s.nextTutorialStep);
  const prev = useGameStore((s) => s.prevTutorialStep);
  const skip = useGameStore((s) => s.skipTutorial);
  const finish = useGameStore((s) => s.finishTutorial);
  const setActiveView = useGameStore((s) => s.setActiveView);
  const enterBuildMode = useGameStore((s) => s.enterBuildMode);
  const exitBuildMode = useGameStore((s) => s.exitBuildMode);

  const [targetRect, setTargetRect] = useState<Rect | null>(null);

  const step = TUTORIAL_STEPS[currentStep];

  // C.1: when a step enters with requireView / requireBuildMode flags, force
  // the UI into that state so the highlighted DOM element actually exists.
  useEffect(() => {
    if (!isActive || !step) return;
    const state = useGameStore.getState();
    if (step.requireView && state.activeView !== step.requireView) {
      setActiveView(step.requireView);
    }
    if (step.requireBuildMode === true && !state.buildMode.isActive) {
      enterBuildMode();
    } else if (step.requireBuildMode === false && state.buildMode.isActive) {
      exitBuildMode();
    }
  }, [isActive, currentStep, step, setActiveView, enterBuildMode, exitBuildMode]);

  useLayoutEffect(() => {
    if (!isActive || !step) {
      setTargetRect(null);
      return;
    }
    function measure() {
      const el = document.querySelector(step!.targetSelector) as HTMLElement | null;
      if (!el) {
        setTargetRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setTargetRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    }
    measure();
    const onResize = () => measure();
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, true);
    const interval = setInterval(measure, 400);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize, true);
      clearInterval(interval);
    };
  }, [isActive, currentStep, step]);

  useEffect(() => {
    if (!isActive) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        skip();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        if (currentStep >= TUTORIAL_STEPS.length - 1) finish();
        else next();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (currentStep > 0) prev();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isActive, currentStep, next, prev, skip, finish]);

  if (!isActive || !step) return null;

  const isLast = currentStep >= TUTORIAL_STEPS.length - 1;
  const tooltipPos = computeTooltipPosition(targetRect, step.arrowDirection);

  return (
    <div className="pointer-events-auto fixed inset-0 z-[100]">
      {/* Dimming layer with cutout over target */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full">
        <defs>
          <mask id="tutorial-cutout">
            <rect width="100%" height="100%" fill="white" />
            {targetRect && (
              <rect
                x={targetRect.left - 6}
                y={targetRect.top - 6}
                width={targetRect.width + 12}
                height={targetRect.height + 12}
                rx={12}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgba(0,0,0,0.55)"
          mask="url(#tutorial-cutout)"
        />
      </svg>

      {targetRect && step.highlight && (
        <div
          className="pointer-events-none absolute rounded-xl ring-4 ring-brand-orange/80 ring-offset-2 ring-offset-brand-orange/40 animate-pulse"
          style={{
            top: targetRect.top - 6,
            left: targetRect.left - 6,
            width: targetRect.width + 12,
            height: targetRect.height + 12,
          }}
        />
      )}

      {/* Tooltip card */}
      <div
        className={cn(
          'absolute max-w-sm rounded-2xl border border-brand-blue/10 bg-white p-5 shadow-2xl',
        )}
        style={{ top: tooltipPos.top, left: tooltipPos.left }}
      >
        <div className="text-xs font-semibold uppercase tracking-wider text-brand-blue/50">
          Шаг {currentStep + 1} из {TUTORIAL_STEPS.length}
        </div>
        <h3 className="mt-1 text-lg font-bold text-brand-blue">{step.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-brand-blue/80">{step.description}</p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={skip}>
            Пропустить
          </Button>
          <div className="flex gap-2">
            {currentStep > 0 && (
              <Button variant="outline" size="sm" onClick={prev}>
                ← Назад
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => {
                if (isLast) finish();
                else next();
              }}
            >
              {isLast ? 'Готово 🎉' : 'Далее →'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function computeTooltipPosition(
  rect: Rect | null,
  direction: TutorialStep['arrowDirection'],
): { top: number; left: number } {
  if (!rect) {
    // Fallback: center
    return { top: window.innerHeight / 2 - 100, left: window.innerWidth / 2 - 180 };
  }
  const CARD_W = 360;
  const CARD_H = 200;
  const GAP = 16;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let top = 0;
  let left = 0;
  switch (direction) {
    case 'top':
      top = rect.top + rect.height + GAP;
      left = rect.left + rect.width / 2 - CARD_W / 2;
      break;
    case 'bottom':
      top = rect.top - CARD_H - GAP;
      left = rect.left + rect.width / 2 - CARD_W / 2;
      break;
    case 'right':
      top = rect.top + rect.height / 2 - CARD_H / 2;
      left = rect.left + rect.width + GAP;
      break;
    case 'left':
      top = rect.top + rect.height / 2 - CARD_H / 2;
      left = rect.left - CARD_W - GAP;
      break;
  }
  // Clamp to viewport
  top = Math.max(GAP, Math.min(vh - CARD_H - GAP, top));
  left = Math.max(GAP, Math.min(vw - CARD_W - GAP, left));
  return { top, left };
}
