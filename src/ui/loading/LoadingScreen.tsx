import { useEffect, useState } from 'react';

const TIPS = [
  '💡 Используйте EOQ для оптимизации заказов — это снижает издержки на 20-40%',
  '💡 ABC-анализ показывает, какие 20% товаров приносят 80% выручки',
  '💡 Калининград — самый рискованный поставщик, но и самый дешёвый',
  '💡 Шторм в Балтике может парализовать морские маршруты на дни',
  '💡 Быстрая реакция на события сохраняет контракты',
  '💡 Страховой запас спасает при срывах поставок',
  '💡 Зонирование склада по ABC сокращает время сборки заказа',
];

export function LoadingScreen({ isVisible }: { isVisible: boolean }) {
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    if (!isVisible) return;
    const interval = setInterval(
      () => setTipIndex((i) => (i + 1) % TIPS.length),
      2500,
    );
    return () => clearInterval(interval);
  }, [isVisible]);

  return (
    <div
      aria-hidden={!isVisible}
      className={`fixed inset-0 z-[200] flex flex-col items-center justify-center bg-brand-cream transition-opacity duration-500 ${
        isVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <img
        src="/assets/ui/logo.png"
        alt="Trucks&Troubles"
        className="h-32 w-32 animate-pulse object-contain"
        draggable={false}
      />
      <h2 className="mt-6 text-2xl font-bold text-brand-blue">
        Trucks&amp;Troubles
      </h2>
      <div className="mt-8 h-2 w-64 overflow-hidden rounded-full bg-brand-blue/10">
        <div className="loading-bar-fill h-full w-1/3 rounded-full bg-brand-orange" />
      </div>
      <p className="mt-8 min-h-[3rem] max-w-md text-center text-sm italic text-brand-blue/70">
        {TIPS[tipIndex]}
      </p>
    </div>
  );
}
