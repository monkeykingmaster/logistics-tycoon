# Progress Log

Дневник разработки. Каждая запись — итог одного промпта или одной сессии.

## Day 1 — 2026-05-13 — Prompt 0: Bootstrap

**Длительность:** одна сессия Claude Code.

### Что сделано

- Установлены **Node.js 22.17.0**, **pnpm 11.1.1** (через `npm install -g pnpm`).
- Создан Vite 5 + React 18 + TypeScript 5 проект в `D:\LogisticsTycoon`.
- Установлены все зависимости из стека: Phaser 3.86, Zustand 4, Tailwind 3,
  shadcn/ui компоненты (Button, Card, Dialog, Tabs, Progress, Tooltip, Badge),
  Recharts, Lucide React, i18next, Faker.js, idb-keyval, date-fns, nanoid,
  clsx, tailwind-merge, tailwindcss-animate.
- Настроены:
  - Tailwind с брендовой палитрой (cream, orange, blue, red, green) и
    CSS-переменными shadcn.
  - shadcn/ui-компоненты добавлены вручную (минуя интерактивный wizard).
  - ESLint, Prettier, tsconfig (`strict: true`,
    `noUncheckedIndexedAccess: true`).
  - i18next с RU/EN-ресурсами, RU по умолчанию.
- Создана полная структура папок согласно ТЗ.
- Написан **Game Design Document** (`docs/GDD.md`) — 16 разделов, > 280 строк.
- Написан **ARCHITECTURE.md** — принципы слоёв, схема, открытые вопросы.
- Написан **README.md** с инструкциями.
- Создан минимальный играющий билд:
  - Phaser-сцена `MenuScene` с фоновой анимацией (плавающие 🚚📦🏭) и
    заголовком (на Day 2 переименован в `TRUCKS&TROUBLES`).
  - React-меню поверх с тремя кнопками (Новая игра / Продолжить / Кабинет
    преподавателя), реализованными через shadcn `Button`.
  - Экраны-заглушки `GameScreen` и `TeacherCabinet` с кнопкой «Назад в меню».
- Перенесены пользовательские ассеты:
  - `kenney_car-kit`, `kenney_city-kit-roads`, `kenney_isometric-buildings`
    → `public/assets/isometric/`
  - `logo Trucks&Troubles.png` → `public/assets/ui/logo.png`
  - `NPC loader's photo.png` → `public/assets/characters/npc-loader.png`
  - `The storm event icon.png` → `public/assets/icons/event-storm.png`
- `pnpm typecheck` проходит без ошибок.
- `pnpm dev` поднимает приложение на http://localhost:5173.
- Инициализирован git, первый коммит: `feat: project bootstrap and initial main menu`.

### Что НЕ сделано (по плану)

- Не реализован игровой цикл (Промпт 1).
- Не реализована логика склада (Промпт 2).
- Не реализована карта России (Промпт 3).
- Не настроены unit-тесты (Промпт 7).

### Трудности

- **pnpm 11.1.1 + ignored builds.** По умолчанию pnpm блокирует postinstall у
  esbuild и возвращает exit 1. Решено: добавлен `dangerously-allow-all-builds=true`
  в `.npmrc` + поле `pnpm.onlyBuiltDependencies: ["esbuild"]` в `package.json`.
- **`pnpm create vite`** в новых версиях изменил CLI-парсинг — отказался от
  скаффолдера и собрал `package.json` и конфиги вручную, что оказалось быстрее.
- **`tsc` подхватывал `vite.config.ts`** из основного `tsconfig.json` и
  конфликтовал с `tsconfig.node.json`. Исправлено: убран `vite.config.ts`
  из `include` главного `tsconfig`.

### Что дальше

- **Prompt 1 — 2026-05-14:** игровой цикл, тикер времени, экономика, базовый HUD.

## Day 2 — 2026-05-14 — Prompt 1: Core loop & rebrand

### Что сделано

- **Ребрендинг в Trucks&Troubles.** Заголовок, тег `<title>`, `package.json#name`,
  README, GDD, MenuScene, локали (RU/EN). Слоган «Где каждая фура — приключение».
- **Архитектурный инвариант:** вся симуляция (время, деньги, статус) — в
  Zustand-сторе с middleware `immer` + `subscribeWithSelector`. Phaser получает
  только рендеринг через переключение сцен; React UI подписан на стор хуками.
- **Игровой тикер.** `GameClock` (`src/core/time/GameClock.ts`) — синглтон с
  `setSpeed` (`paused | normal | fast | ultra`). При скорости N: `setInterval`
  с шагом `TICK_INTERVAL_MS / N`. Зовёт `useGameStore.getState().tick()`.
- **Экономика.** `calculateDailyExpenses(state)` —
  офис + склад + коммуналка + з/п грузчиков (~7 667 ₽/день при 2 рабочих).
  `calculateCompanyValuation(state)` = cash + активы − долги.
- **Победа/поражение.** Победа: ≥ 50M ₽ к концу 12-го месяца. Поражение:
  баланс < −500 000 ₽ дольше 7 дней подряд. Модалка `GameOverModal` с
  итоговой статистикой и кнопками «Сыграть снова» / «В главное меню».
- **Сохранения.** `idb-keyval`, ключ `trucks-troubles-save-v1`,
  версионирование (`SAVE_VERSION = 1`). `Date` ↔ ISO-строки. Автосейв в полночь
  каждого игрового дня + ручной из меню паузы.
- **HUD** (`src/ui/components/HUD.tsx`): дата + месяц, цветной баланс,
  стоимость компании с прогрессом к цели, контролы скорости.
- **SpeedControls** — 4 кнопки (`Pause | Play | FastForward | Rabbit`),
  активная подсвечена `brand-orange`, tooltips через Radix.
- **PauseMenu** на Esc или клику «Меню» в HUD: Resume / Save / Settings (disabled
  с тултипом) / Exit. Подтверждение выхода через `AlertDialog`.
- **Toasts.** `sonner` интегрирован, обёртка `Toaster` в `ui/components/sonner.tsx`,
  слушатель `ToastContainer` подписан на `store.toasts[]` и резолвит i18n-ключи
  через `react-i18next`. Поддержка параметров и литералов.
- **Хоткеи.** `Esc` — пауза-меню, `Space` — пауза/продолжить,
  `1/2/3` — нормальная/ускоренная/максимальная скорость.
- **Главное меню.** Кнопка «Продолжить» активна, если есть сохранение
  (`hasSaveOnDisk` обновляется на mount). «Новая игра» при наличии сохранения
  показывает `AlertDialog` с подтверждением.
- **Phaser-сцена `GameScene`** — заглушка с изометрической сеткой 10×10,
  заголовком «Москва, главный офис» и анимированной фурой 🚚.
  `PhaserGame` переключает сцены по `currentScreen` (`MenuScene` ↔ `GameScene`).

### Архитектурные решения

- **Toast в сторе — это i18n-ключ + params, не строка.** Так стор остаётся
  движково-независимым; разрешение строк происходит в `ToastContainer` через
  `react-i18next`. Поле `rawDescription` опционально позволяет передать
  готовую строку.
- **Один Phaser-инстанс на всё приложение.** `PhaserGame` смонтирован на
  верхнем уровне App, переключение сцен — через `game.scene.start/stop`.
  Это снимает необходимость пересоздавать WebGL-контекст между экранами.
- **Глобальный `gameClock`-синглтон.** Он не хранит игровое время — только
  тикает. Все мутации `gameDate` живут в сторе. `GameScreen` дополнительно
  ставит clock на паузу, пока открыт `PauseMenu`, чтобы не накапливать тики.
- **immer + subscribeWithSelector.** Удобный синтаксис мутаций + точные
  селекторы (`selectValuation`, `selectCurrentMonth`) для будущих графиков.

### Трудности

- **shadcn CLI падает на pnpm approve-builds.** На Windows + pnpm 11 wizard
  валится на esbuild-постинстолле. Решение: установить нужные radix-пакеты
  через `pnpm add`, а компоненты `alert-dialog` и `sonner` написать вручную
  по стандартным шаблонам shadcn.
- **Гонка между React-стейтом и singleton-clock.** Возможны двойные вызовы
  `gameClock.setSpeed` из стор-экшена и useEffect, но реализация идемпотентна
  (`if (this.speed === speed) return`).

### Что дальше

- **Prompt 2 — 2026-05-15:** изометрический склад на Phaser, drag&drop стеллажи,
  визуализация загруженности.
