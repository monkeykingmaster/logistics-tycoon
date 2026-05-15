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

## Day 3 — 2026-05-15 — Prompt 2: Warehouse module

### Что сделано

- **Изометрическая сцена 20×15.** Тайл 64×32 px, 300 floor-ромбов
  с тонкой обводкой #00000015. `gridToWorld` / `worldToGrid` в
  `src/core/warehouse/grid.ts` — стандартные iso-формулы.
- **Стартовый пресет** (`src/data/starterWarehouse.ts`): 5 стеллажей в
  кластере (3,3), (3,6), (3,9), (5,3), (5,6) + 1 док 2×2 в (17,12).
- **Камера.** Phaser bounds (−2000, −2000, 6000, 6000). WASD + стрелки,
  `CAMERA_PAN_SPEED * dt` для плавности. Колесо мыши — zoom 0.5×–2.0×
  через `Phaser.Math.Clamp`.
- **Hover-подсветка** — жёлтый ромб (#FFF3A3) с alpha-yoyo твином 600 ms
  на тайле под курсором.
- **Ghost preview.** В build-mode при выборе rack/dock рисуется
  футпринт-ромб (`drawFootprint`) зелёным `#52B788` если
  `canPlaceObject && cash >= cost`, иначе красным `#E63946`, альфа 0.6.
- **Z-order через depth.** Каждому placed object'у задаётся
  `setDepth(gridX + gridY + spec.w + spec.h)` — ближние перекрывают дальние.
- **Placement / remove.** Действия в сторе: `placeObject` (проверка границ +
  коллизий + кэша), `removeObject` (refund 50%), `paintTile`, `eraseTile`,
  `adjustPallets`. Toasts на каждое.
- **enterBuildMode / exitBuildMode.** Сохраняет `previousSpeed`, ставит
  паузу, при выходе восстанавливает. UI-сайдбар появляется условно
  по `buildMode.isActive`.
- **Capacity bar.** `getTotalCapacity`, `getOccupiedCapacity`, `getOverflow`,
  `hasDock` в `src/core/warehouse/capacity.ts`. Цвет: green<60%, orange
  60–85%, red >85%. Бейдж overflow с штрафом за день.
- **Overflow penalty.** В `calculateDailyExpenses` добавлен
  `getOverflow(wh) × PALLET_OVERFLOW_PENALTY_PER_DAY` (1000 ₽/день/паллет).
- **Per-warehouse rent.** Старый фиксированный `DAILY_EXPENSES.warehouseRent`
  заменён на сумму `wh.monthlyRent / DAYS_PER_MONTH` по всем складам.
- **Persist + migration.** В сохранение добавлены `warehouses` и
  `activeWarehouseId`. При загрузке отсутствующее поле подменяется
  на `createStarterWarehouse()` (graceful migration), `buildMode`
  всегда десериализуется в `isActive=false`.
- **Debug controls.** Кнопки ±1 / ±20 паллет — только в `import.meta.env.DEV`.
- **Хоткеи.** `B` — войти в build, `Esc` — выйти из build или открыть pause.
  В build-mode заблокированы speed-хоткеи 1/2/3/Space.
- **Window dev hook.** `window.__store = useGameStore` в DEV — для отладки.

### Архитектурные решения

- **Phaser-сцена — read-only.** `GameScene` подписывается на стор и
  перестраивает себя при изменении активного склада или buildMode.
  Все мутации (placement/remove/paint/erase) идут через store actions.
- **Ghost — отдельный overlayLayer с depth=15000.** Чтобы не возиться с
  `Graphics.tint` (которого нет), ghost полностью пересоздаётся каждый
  кадр перемещения с цветом валидности.
- **Footprint-only ghost.** Вместо рендера полного 3D-объекта в ghost'е
  показывается только цветной ромб-футпринт. Чище визуально, дешевле.
- **Subscribe selector + equalityFn.** GameScene слушает только нужные
  срезы стора (`{ warehouses, activeId }` и `buildMode`), сравнивает
  по reference — изменения в `cash`, `gameDate` и т.д. не вызывают
  перерисовку сцены.

### Сложности

- **z-order при ghost через depth.** `setDepth` в Phaser работает только
  внутри одной display list. Container используется как обёртка,
  но дочерние Graphics не наследуют depth — поэтому `overlayLayer` тоже
  получает свой `setDepth(10000)` чтобы перекрыть `objectLayer`.
- **Iso-формулы для 2-тайловых объектов** (rack 1×2, dock 2×2). Top-deck
  пришлось вручную вычислять с учётом не-квадратного футпринта.
- **`Graphics.tint` не существует** — пришлось пересоздавать ghost при
  смене цвета вместо обычного tint-перекраса.
- **Phaser input через DOM-эвенты** Phaser не реагирует на ручные
  `dispatchEvent(new PointerEvent('pointerdown'))`. Поэтому проверка
  placement в headless preview сделана через прямые вызовы
  `__store.placeObject(...)`.

### Заметки на Промпт 3 (карта России и маршруты)

- Понадобится отдельная Phaser-сцена `MapScene` или режим внутри `GameScene`
  с переключением через store (`activeView: 'warehouse' | 'map'`).
- Карта России — не изометрия, а плоская проекция. Текущие WASD-контролы
  переиспользуются. Tile-grid не нужен — точки городов из `data/cities.ts`.
- Vehicle-моделька как extending `PlacedObject`. Может быть worth завести
  `interface Vehicle { id; type; cargo: PlacedObject[]; route: City[]; }`.
- Сохранения — `warehouses` уже есть, добавится `vehicles` и `activeRoutes`.

## Day 4 — 2026-05-16 — Prompt 3: Russia map & transport routes

### Что сделано

- **8 городов с CityNode-схемой** (`src/data/cities.ts`): id, name, lat/lon,
  demandMultiplier, riskLevel (0-1), hasRail, hasPort, isPlayerHub.
  Москва — единственный hub (orange).
- **3 транспортных режима** (`src/data/transportModes.ts`): truck 60 км/ч·8 ₽/км·т·20 т,
  rail 50/3/60, sea 30/1.5/200. Иконки 🚛/🚂/🚢.
- **28 маршрутов автоматически** (`src/data/routes.ts`): все пары городов,
  truck везде кроме Калининград↔Владивосток, rail если у обоих hasRail,
  sea только Калининград↔СПб.
- **Гаверсинус + 1.4× road-factor** (`src/core/routing/distance.ts`).
- **Mercator-подобная плоская проекция** (`src/core/routing/mapProjection.ts`)
  с BB lat 41-65°N, lon 15-145°E → canvas 1600×700.
- **Чистые функции shipments** (`src/core/routing/shipments.ts`):
  calculateShipmentCost / Duration, createShipment, getShipmentProgress,
  isShipmentDue.
- **MapScene** (новая Phaser-сцена): полигональный силуэт России из 27
  опорных точек, ромбы городов с pulse-анимацией при hover, крона над
  Москвой, фоновые линии маршрутов с hit-полигонами для клика/hover,
  движущиеся 🚛 иконки между городами с прогрессом из gameDate.
- **PhaserGame switch** активной сцены по `currentScreen + activeView`:
  menu→MenuScene, game+warehouse→GameScene, game+map→MapScene.
- **UI**: ViewTabs с бейджем `📦 В пути: N`, CityModal (характеристики +
  список 7 маршрутов), RouteModal (таблица режимов + калькулятор тонн/режим +
  кнопка «Отправить груз»), ShipmentsList с прогресс-барами и DEBUG-кнопкой
  «🧪 Тестовая отправка Москва→СПб».
- **Store actions**: setActiveView, openCityModal/closeCityModal,
  openRouteModal/closeRouteModal, dispatchShipment с валидацией
  (mode availability, capacity, cash). tick() каждый игровой час проверяет
  isShipmentDue и переводит в delivered + toast.
- **Persist + migration**: shipments, activeView в saveGame snapshot;
  loadGame подменяет отсутствующие поля.
- **Хоткеи M / W** — переключение view.

### Расстояния от Москвы (road = haversine × 1.4)

| Город | км |
|-------|------|
| Москва | 0 |
| Санкт-Петербург | 888 |
| Казань | 1 006 |
| Ростов-на-Дону | 1 343 |
| Калининград | 1 524 |
| Екатеринбург | 1 984 |
| Новосибирск | 3 935 |
| Владивосток | 8 982 |

### Архитектурные решения

- **Один store — два view**. Phaser-инстанс глобальный, между сценами
  переключается через `game.scene.start/stop`. Состояние камер каждой сцены
  изолировано в `Phaser.Scene` instance — Phaser сохраняет zoom/scroll
  при `stop`-`start` пары.
- **Линии маршрутов как Graphics с Polygon hit-area**. Phaser `Graphics`
  по умолчанию не interactive — для клика и hover пришлось вручную
  построить тонкий 6px-полигон вокруг линии и зарегистрировать его
  через `setInteractive(polygon, Polygon.Contains)`.
- **Shipment progress = временная интерполяция**. Никаких тиков
  собственных — координата 🚛 = lerp(p1, p2, progress(ship, gameDate)).
  При ускорении игры (×3/×5) грузовики едут пропорционально быстрее.
- **dispatchShipment возвращает { ok, reason }**, чтобы UI мог не
  закрывать модалку при ошибке.

### Сложности и компромиссы

- **Силуэт России — 27 точек, упрощённый**. Не имеет морских деталей,
  Чукотки, Крыма, островов. Узнаваем как «большая трапеция СНГ» —
  для MVP достаточно. Подменить на SVG/GeoJSON можно в Промпте 7.
- **Камеры Phaser-сцен** сохраняют zoom/scroll по умолчанию между
  start/stop, но если игрок переключит view много раз — состояние
  может «отстать». Если это станет видно, в Промпте 7 сохранять
  scroll/zoom в стор.
- **Калининград↔Владивосток** теперь маршрут без доступных режимов:
  RouteModal показывает плашку «Прямого маршрута нет», кнопка
  «Отправить» скрыта.
- **Road factor 1.4** даёт Москва-СПб ≈ 888 км (реал ~700) —
  оверестимация на ~25%. Для игры не критично, но если нужен реализм
  в Промпте 4-5, можно ввести per-pair road factor.

### Подтверждение: смена view не теряет состояние

`PhaserGame` использует `game.scene.stop(prev); game.scene.start(target)`.
Phaser хранит state сцены (зум камеры, scrollX/Y, активные tweens)
в её instance. При повторном `start` всё возвращается. Я переключил
warehouse→map→warehouse в превью — оба вида восстанавливались
с правильным состоянием.
