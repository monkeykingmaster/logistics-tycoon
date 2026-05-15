# Trucks&Troubles

> *Где каждая фура — приключение.*

Браузерный логистический тайкун в стиле *Game Dev Tycoon*, посвящённый
российской логистике. Цель — играбельное демо к **19 мая 2026** для инвесторов и пилотных
вузов.

## Стек

- **Vite 5** + **React 18** + **TypeScript 5** (strict)
- **Phaser 3.86** — изометрический рендер склада и карты
- **Zustand 4** — глобальное состояние
- **Tailwind CSS 3** + **shadcn/ui** — интерфейс
- **Recharts** — графики кабинета преподавателя
- **i18next** — локализация (RU по умолчанию, EN-заготовка)
- **Faker.js**, **idb-keyval**, **date-fns**, **nanoid**, **lucide-react**, **clsx**, **tailwind-merge**

## Требования

- **Node.js 20+** (использовали 22.17.0)
- **pnpm 9+** (`npm install -g pnpm`)
- Windows / macOS / Linux

## Установка и запуск

```bash
pnpm install
pnpm dev
```

Приложение откроется на http://localhost:5173.

## Скрипты

| Скрипт            | Что делает                                            |
| ----------------- | ----------------------------------------------------- |
| `pnpm dev`        | Запуск Vite dev-сервера с HMR                         |
| `pnpm build`      | Type-check + production-сборка в `dist/`              |
| `pnpm preview`    | Превью собранного билда                               |
| `pnpm typecheck`  | Только проверка типов (`tsc --noEmit`)                |
| `pnpm lint`       | ESLint                                                |
| `pnpm format`     | Prettier по `src/**/*`                                |

## Структура

```
trucks-and-troubles/
├── public/
│   ├── assets/           # графика (Kenney и пр.)
│   └── locales/          # переводы i18next (ru, en)
├── src/
│   ├── game/             # Phaser-сцены и обёртка
│   ├── ui/               # React-компоненты, экраны, shadcn/ui
│   ├── core/             # игровая логика (движково-независимая)
│   ├── store/            # Zustand-стор и сохранения IndexedDB
│   ├── data/             # статические данные (товары, города, события)
│   └── lib/              # утилиты, i18n
├── docs/
│   ├── GDD.md            # Game Design Document
│   ├── ARCHITECTURE.md   # архитектурные решения
│   └── PROGRESS.md       # дневник разработки
└── package.json
```

## Документация

- [Game Design Document](docs/GDD.md) — полное описание игровых систем
- [Architecture](docs/ARCHITECTURE.md) — принятые архитектурные решения
- [Progress log](docs/PROGRESS.md) — дневник разработки по дням

## Лицензия

Внутренняя разработка. Лицензия будет выбрана к релизу демо.
