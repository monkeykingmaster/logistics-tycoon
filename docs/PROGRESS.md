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
    заголовком `LOGISTICS TYCOON` оранжевым на кремовом.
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
