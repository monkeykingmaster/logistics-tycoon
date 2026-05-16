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

## Patch — Russia SVG background

Заменил программный полигон России на SVG-карту с Wikimedia Commons
([`File:Russia_edcp_location_map.svg`](https://commons.wikimedia.org/wiki/File:Russia_edcp_location_map.svg)).
Файл лежит в `public/assets/map/russia.svg` (≈2.7 MB, CC BY-SA 4.0).
`BootScene.preload()` грузит через `this.load.svg('russia-map', ...)` —
Phaser растеризует один раз, потом кешируется. `MapScene.drawRussiaSilhouette`
рисует `this.add.image(MAP_WIDTH/2, MAP_HEIGHT/2, 'russia-map')`.

Города и маршруты остались на прямоугольной проекции `latLonToMap` —
их положение приближённое (SVG в EDCP-проекции, не идеально совпадает),
но как стилизованная карта — выглядит убедительнее, чем 27-точечный
полигон. Атрибуция в `public/assets/map/README.md`.

## Day 4 (evening) — 2026-05-16 — Prompt 4: Procurement, SKU & contracts

### Что сделано

- **30 SKU** (`src/data/products.ts`): 10 A — электроника (smartphone, laptop,
  tablet …), 10 B — бытовая техника (kettle, multicooker, iron …), 10 C —
  расходники (buckwheat, rice, flour …). Каждый: emoji, kgPerUnit,
  unitsPerPallet, basePrice, baseSellPrice, xyzClass.
- **8 поставщиков** (`src/data/suppliers.ts`): один на город,
  priceMultiplier 0.75 (Владивосток — дешёвый импорт) … 1.05 (СПб).
  Lead time 2-7 дней. Reliability 0.82-0.96.
- **Inventory ядро** (`src/core/inventory/inventory.ts`): pure functions
  add/removeInventory, calculateUsedPallets (через unitsPerPallet),
  calculateInventoryValue (взвешенная средняя цена закупки),
  calculateCargoTons/Pallets, totalInventoryValue.
- **Capacity** теперь динамически считается из inventory, поле
  `PlacedObject.storedPallets` удалено, `adjustPallets` action и
  DebugPalletControls компонент сняты.
- **Valuation** включает sum инвентаря по всем складам.
- **Contract generator** (`src/core/contracts/contractGenerator.ts`):
  каждые 2 игровых дня 1–3 новых контракта, до 12 одновременно
  available. Цена = baseSellPrice × demandMultiplier × jitter(0.95-1.15).
  Штраф 30-60% от выручки. acceptDeadline 2-4 дня, fulfillDays 5-10.
- **Store actions**: `placePurchaseOrder` (валидация min order / cash /
  dock в назначении / маршрут поставщик→склад), `acceptSalesContract`,
  `fulfillContract` (вынимает inventory, создаёт shipment, списывает
  доставку), `cancelSalesContract` (штраф 50% от penalty если accepted),
  `dispatchCargoShipment` (используется RouteModal).
- **tick() контракт-лайфцикл** (`processContractLifecycle`):
  expiration available по acceptDeadline, failure accepted по
  fulfillDeadline (с grace-периодом если shipment уже в пути), генерация.
- **tick() резолв доставок** (`resolveDueShipments`):
  - `purpose: procurement` → `addInventory(wh, productId, qty, pricePerUnit)`,
    PO.status = 'delivered'.
  - `purpose: contract` → `cash += contract.totalRevenue`,
    contract.status = 'fulfilled'.
  - Флаг `resolved: true` на shipment, чтобы не сработало повторно.
- **Стартовое состояние**: 3 контракта seeded в startNewGame,
  inventory: [], purchaseOrders: [], contractGeneratorLastTick = gameDate.
- **UI**:
  - `TopBarButtons` (слева под HUD): 🛒 Закупки / 📋 Контракты / 📦 Инвентарь.
    На «Контракты» бейдж с числом available + accepted.
  - `ProcurementPanel`: shadcn Tabs по 8 поставщикам, шапка с lead time +
    надёжностью + min order, грид карточек товаров с input количества +
    live cost = product.basePrice × multiplier × qty, кнопка «Заказать».
    Кнопка disabled при нехватке cash или ниже минимума.
  - `ContractsPanel`: 3 вкладки Available/Accepted/Завершённые.
    Карточки с эмодзи продукта, городом + risk indicator (🟢🟡🔴),
    qty × price = revenue, штраф, дедлайны, кнопки Принять/Отменить /
    Выполнить (с селектом режима транспорта).
  - `InventoryPanel`: сводка used/total + value, таб All/A/B/C,
    таблица с эмодзи, name, qty, pallets, avg purchase price, total value.
  - `RouteModal` переписан: убран DEBUG-test-shipment, вместо него —
    селектор товаров со склада (если активный склад на конечной точке
    маршрута), live cargo tons/pallets/cost/duration, кнопка «Отправить груз».
- **Удаление DebugPalletControls** из GameScreen.
- **Persist**: purchaseOrders, salesContracts, contractGeneratorLastTick
  добавлены в snapshot. loadGame инжектит пустые массивы и сегодняшний
  tick-таймстамп для старых сейвов; восстанавливает inventory[] на каждом
  складе, если отсутствует.

### Игровой сценарий

В превью я проверил полный pipeline:

1. **Start new game.** Cash 5 000 000 ₽, 3 контракта seeded
   (Екатеринбург / Калининград / Калининград), склад пустой.
2. **Procurement.** Заказал 100 смартфонов у `sup-vvo` (Владивосток).
   Цена/шт = 25 000 × 0.75 = 18 750 ₽. Итого 1 875 000 ₽.
   Shipping cost VVO→МСК truck для 0.02 т (min 0.1 т) = 5000 + 8×8982×0.1 =
   ~12 186 ₽. Cash 5 000 000 → 3 117 333 ₽.
   Создан PurchaseOrder, создан Shipment purpose='procurement'.
3. **Delivery.** После ~150 игровых часов (≈ 6 дней) на ультре shipment
   resolved=true, PO.status='delivered', inventory: [{smartphone:100, avgPrice:18 750}].
4. **Iron contract path.** Принял iron-контракт (70 шт → Владивосток),
   купил 200 iron у `sup-spb` за 735 000 ₽ (3675 × 200), дождался доставки,
   вызвал fulfillContract — inventory iron уменьшилась на 70,
   создан shipment purpose='contract' МСК→ВВО, контракт получил
   fulfilledByShipmentId. После прибытия (~150 ч) — контракт переходит
   в `fulfilled`, выручка зачисляется (=`totalRevenue`).
5. **Бag-fix.** В первом прогоне fulfilledDeadline истёк за пару часов
   до прибытия и контракт failed. Поправил `processContractLifecycle`:
   если у контракта `fulfilledByShipmentId` и shipment ещё `in-transit`,
   contract в failed НЕ переводится. Этот grace-период критичен для
   далёких городов (МСК↔ВВО, МСК↔Калининград).

### Баланс trade-off (наблюдение)

VVO vs МСК как поставщики смартфонов чувствуется явно:
- VVO: 18 750 ₽/шт × 100 = 1.875M, lead 7 дней + 8 982 км shipping
  (~12 200 ₽ truck, slow). Полный цикл ~13 игровых дней с момента заказа.
- МСК: 25 000 ₽/шт × 100 = 2.5M, lead 2 дня, никакого shipping
  (склад в МСК → поставщик в МСК = маршрут не нужен, но в моей
  реализации `findRoute(supplier.city, wh.city)` для одного города
  возвращает undefined; такой order сейчас падает с reason `no-route`).
  
**TODO для баланса:** добавить дешёвый внутригородской маршрут
(`distanceKm: 0`, mode `truck` всегда), чтобы Москва как поставщик
была валидной альтернативой. Иначе игроку приходится выбирать между
дальними и дорогими поставщиками.

Trade-off Калининград (дёшево + low reliability + сложный маршрут
без rail) тоже виден: 0.8× multiplier, lead 5 дн, но reliability 0.82
(в Промпте 5 это станет рандомными задержками).

### Известные TODO / баги

1. **Внутригородские поставщики** (sup-moscow, и в будущем спб-локальные
   при перемещении хаба) — `findRoute` для одного города возвращает
   undefined и procurement отказывает. Надо либо добавить self-route,
   либо специальный bypass: instantaneous delivery если supplier.city === wh.city.
2. **supplier.leadTimeDays игнорируется**. Сейчас arrival = current +
   shipmentDuration по mode/distance. Должно быть `+ leadTimeDays` дней
   обработки заказа сверху.
3. **`acceptDeadline` контрактов слишком короткий** (2-4 дня) для далёких
   городов. Если игрок изучает игру медленно, упускает контракты до
   первой покупки. Можно увеличить до 4-7 дней или подвязать к
   расстоянию.
4. **CapacityBar** теперь иногда показывает 0 паллет даже при наличии
   мелких товаров (1 шт ssd = 1/1500 паллет → round 1 если 750+ шт,
   иначе 0). Math.ceil даёт хотя бы 1 при любом ненулевом quantity —
   я округляю в `calculateUsedPallets`. Проверил визуально — корректно.

### Замечания для Промпта 5 (события)

- `supplier.reliability` готова к использованию: при создании Shipment
  можно бросить кубик на задержку (status='in-transit' но
  arrivalTime += random hours).
- `riskLevel` на CityNode — основа для категорий событий по городу:
  high-risk → blockRoute / damage event более вероятны.
- Resolve-флаг `Shipment.resolved` позволяет событиям менять status на
  'failed' (с откатом cash для PO или penalty для contract).
- `PALLET_OVERFLOW_PENALTY_PER_DAY` уже учитывается — события могут
  внести `damage` или `slowDelivery`, увеличивающие время прибытия,
  что косвенно повышает риск переполнения склада-источника.

## Patch — P4 TODO fixes

1. **Self-routes.** `data/routes.ts.generateRoutes()` теперь добавляет
   8 self-маршрутов (по одному на каждый город, distanceKm=0, modes=truck).
   `placePurchaseOrder(sup-moscow, ...)` в МСК-склад больше не падает.
2. **`processingDays` в `createShipment`.** Новый опциональный параметр
   прибавляется к arrivalTime сверх транзитного времени. `placePurchaseOrder`
   передаёт `supplier.leadTimeDays` — VVO теперь действительно ждёт ~7 дней
   на обработку, МСК — 2.
3. **`acceptDeadline` 4-7 дней** (было 2-4). Дальние поставщики (VVO лид 7д,
   доставка 6д) теперь не упускают свои контракты гарантированно.

## Day 5 — 2026-05-17 — Prompt 5: Events, formulas & academic tools

### Что сделано

- **Type system** (core/types.ts): EffectType, EffectTarget, EventEffect,
  EventChoice, EventTemplate, ActiveEffect, SalesRecord, EventSchedulerState.
  Удалены legacy GameEvent и старый EventEffect.
- **12 шаблонов** (data/eventTemplates.ts): 4 natural (storm_baltic,
  winter_siberia, flood_volga, fog_caucasus), 4 political
  (sanctions_electronics, customs_kaliningrad, devaluation, govcontract),
  4 operational (m7_accident, truck_breakdown, supplier_crisis,
  warehouse_fire_nearby). Веса 3–12. 2 события с choices.
- **eventScheduler.ts**: `eventsPerMonth(monthN)` линейно 1→4,
  `computeNextEventDate` (±30% jitter), `pickRandomEvent` с весами,
  `calculateSeverityModifier` 1.0→1.5 по valuation.
- **eventEffects.ts**: `expandTarget` для route_target+routesToCity,
  `randomSupplierId` (для choice supplier_crisis/ignore),
  селекторы `getPriceMultiplier`, `getRouteTimeMultiplier`,
  `isRouteBlocked`, `getSupplierLeadTimeBonus`,
  `getSupplierReliabilityPenalty`, `getWarehouseCapacityMultiplier`,
  `getDemandSpike`, `dueExpiredEffects`, `describeEffect`.
- **EOQ** (core/economy/eoq.ts): чистый `calculateEOQ` + 8 пошаговых
  объяснений. `estimateEOQInputsForProduct` — D из salesHistory за 90 дн,
  S=truck.fixedCost, H = warehouse annualRent / capacity / unitsPerPallet.
- **ABC/XYZ** (core/economy/abcxyz.ts): сортировка по revenue с
  накопительными 80/95/100%, CV per product, 9-клеточная матрица,
  `buildDemoSalesHistory(currentDate)` для генерации синтетики
  (30 дней × 30 SKU, seeded RNG, разные CV для разных категорий).
- **Safety stock** (core/economy/safetyStock.ts): Z-values 85/90/95/97/99,
  `calculateSafetyStock` + пошаговое объяснение, `estimateDailyDemandStdDev`
  по бакетам 30 дней (нули для дней без продаж — иначе σ завышено).
- **gameStore wiring**:
  - freshGameState: `activeEffects: []`, `eventScheduler.nextScheduledDate`
    = startDate + 20 дней, `salesHistory: []`, `pendingEventModal: null`.
  - Save/load: добавлены P5-поля + migration для старых сейвов.
  - tick(): каждый игровой час — `resolveDueShipments` + `expireEffects`;
    в полночь — контрактный lifecycle + `shouldScheduleNextEvent → triggerEvent()`.
  - Actions: `triggerEvent(templateId?)`, `resolveEvent`, `closeEventModal`,
    `injectDemoSales` (DEV-only).
  - `placePurchaseOrder` теперь применяет `getPriceMultiplier` к итоговой
    цене и `getSupplierLeadTimeBonus` к processing, `getRouteTimeMultiplier`
    к транзиту. `isRouteBlocked` блокирует размещение.
  - `fulfillContract` и `dispatchCargoShipment` — те же эффекты применяются.
  - `resolveDueShipments` пишет `SalesRecord` при `purpose='contract'`.
- **EventModal**: эмодзи 6xl, категория-бейдж, описание, для не-choice
  событий — блок эффектов и кнопка «Понял»; для choice — две кнопки.
  Закрыть нельзя пока есть choices (escape/outside заблокированы).
- **ActiveEffectsBadge** в HUD: оранжевый бейдж с количеством, клик
  открывает диалог со списком (эмодзи + sourceTitle + describeEffect +
  оставшиеся дни).
- **ToolsPanel**: shadcn Tabs (EOQ / ABC/XYZ / Safety stock).
  Все 3 калькулятора с auto-fill, ручным режимом, пошаговым решением.
- **TopBarButtons**: добавлена 📐 Инструменты. DEV-кнопка 🎲 случайное событие в левом-нижнем углу.

### Результаты проверки

**Адаптивная частота:** прогон 4 игровых месяца на ультре дал
5 событий → 1.25/мес среднее (ожидалось ~1.4). Реалистичная плотность.

**EOQ на демо-данных (smartphone от Vladivostok):**
- D ≈ 446 ед/год (из 90-дн salesHistory × 365/90)
- S = 5 000 ₽ (truck fixedCost)
- H = 19 ₽/ед/год (склад 80K×12 / 100 паллет / 500 ед/паллет)
- **Q\* = 485 ед**, цикл 396 дн, годовые издержки 9 207 ₽

Интуиция: H очень низкое (склад дешёв относительно объёма паллеты),
S высокое — формула рекомендует большие редкие заказы (рассчитанная
доза покрывает год+). Реалистично для дорогой электроники в условиях
дешёвой аренды.

**Severity scaling:**
- valuation ~7.8M (старт): truck_breakdown списал ~309 000 ₽ (×1.03)
- valuation ~47.8M: списал ~443 000 ₽ (×1.476) — попадает в spec-ожидание ~450K.

**ABC/XYZ на демо (396 продаж):**
- AX (5): подсолнечное масло, порошок, мука, сахар, бумага — основа
- AY (8): ноутбук, мультиварка, пылесос, микроволновка, гречка, …
- AZ (3): камера, планшет, смартфон — стабильно дорого, но эпизодично
- CZ (3): монитор, графический планшет, роутер — кандидаты на вывод
- Все 9 клеток матрицы заполнены содержательно.

**Скриншот EventModal (govcontract):** эмодзи 🤝, заголовок «Предложение
государственного контракта», бейдж «Политическое», description, 2 кнопки
(Принять с эффектами / Отклонить). Игра на паузе.

### Acceptance criteria

✅ Первое событие через ~20 игровых дней от старта (nextScheduledDate
   в freshGameState).
✅ Choice-события показывают 2 кнопки и применяют соответствующие эффекты.
✅ ActiveEffectsBadge в HUD, click → диалог с описанием.
✅ price_increase влияет на placePurchaseOrder (через getPriceMultiplier).
✅ route_block блокирует placePurchaseOrder / fulfillContract /
   dispatchCargoShipment.
✅ route_delay умножает транзитное время shipment.arrivalTime.
✅ capacity_loss применяется через getWarehouseCapacityMultiplier
   (UI-инфра доступна, использование при необходимости подключается
   в CapacityBar в Промпте 7 для визуализации).
✅ Эффекты автоматически снимаются по endDate + toast.
✅ Severity scaling подтверждён численно.
✅ Адаптивная частота 1→4 events/month работает.
✅ ToolsPanel с 3 вкладками, на каждой вкладке автоподстановка + ручной
   режим + пошаговое решение.
✅ EOQ «Применить» переключает на ProcurementPanel (через onApplyEOQ).
✅ ABC/XYZ предупреждение при <10 точках + кнопка демо-данных.
✅ DEV «🎲 Случайное событие» триггерит сразу.
✅ Save/load включает activeEffects, eventScheduler, salesHistory,
   pendingEventModal с миграцией для старых сейвов.

### Известные ограничения / TODO для Промпта 6

1. **`reliability_drop` пока не используется** в логике задержек/потерь —
   селектор `getSupplierReliabilityPenalty` готов, но активного дайс-броска
   на задержку shipment ещё нет. Можно прикрутить в Промпте 7 (полировка)
   или оставить как декоративный индикатор.
2. **`demand_spike`** влияет на будущие auto-generated контракты только
   косвенно — нужно расширить `contractGenerator.generateRandomContract`
   проверкой активных demand_spike эффектов и умножением `quantity` /
   `pricePerUnit` для матчинг-категории.
3. **`capacity_loss` визуализация**: эффект применяется в helper'е, но
   CapacityBar пока не показывает «вместимость уменьшена с 100 до 70».
   Подключить в Промпте 7 (или в CapacityBar через `getTotalCapacity` ×
   `getWarehouseCapacityMultiplier`).
4. **MapScene не подсвечивает заблокированные маршруты** красным/💀
   иконкой. Визуальная полировка для Промпта 7.
5. **Workshop на choice supplier_crisis/ignore** выбирает случайного
   поставщика через `randomSupplierId()`. Игроку не сообщается какого
   именно — стоит показывать в toast «Поставщик {name} стал менее
   надёжен».
6. **EOQ на смартфон Q\*=485 при D=446** означает «заказывайте больше
   годового спроса». Это математически верно при экстремальном S/H, но
   нереалистично — можно поднять H (учесть стоимость замороженного
   капитала, не только аренду) или снизить S.

## Patch — 6 P5 TODO fixes (chore/p5-fixes → 0b8ae95)

1. **reliability_drop** реально задерживает shipment'ы.
2. **demand_spike** влияет на quantity новых контрактов в C-категории.
3. **CapacityBar** показывает уменьшенную вместимость с бейджем.
4. **MapScene** перерисовывает заблокированные маршруты красным.
5. **supplier_crisis/ignore** называет затронутого поставщика в toast.
6. **EOQ holding cost** включает 15% годовых от basePrice (Q*=485 → 34).

## Day 6 — 2026-05-18 — Prompt 6: Teacher Cabinet

### Что сделано

- **data/mockStudents.ts**: детерминированный seeded генератор (mulberry32)
  20 студентов 2 групп. Bucket 4 top / 12 average / 4 struggling.
  3-5 сессий, 3-7 ошибок на сессию с человекочитаемыми описаниями.
- **store/teacherStore.ts**: lazy init из IDB `tt-teacher-mock-v1`,
  регенерация по новому seed, reset к seed=42.
- **UI**: TeacherSidebar (тёмно-синий, 6 пунктов, активный оранжевый),
  DemoModeBadge (Tooltip про LTI 1.3).
- **Recharts-обёртки**: ActivityLine, GradeBars, ValuationLine,
  SkillsRadar, MistakesPie.
- **Sections**: Dashboard (4 метрики + график + топ-5 + требуют внимания),
  Students (фильтры/сортировка/таблица 20), StudentProfile (4 таба),
  Scenarios (4 built-in + форма), Grading (слайдеры порогов + весов с
  авто-нормализацией), Export (4 формата с progress + toast),
  Settings (профиль + группы + регенерация + сброс).

### 20 ФИО + оценки (seed=42)

| # | ФИО | Группа | Оценка | Категория |
|---|---|---|---|---|
| 1 | Иванов Егор И. | Л-21-1 | 3 | average |
| 2 | Соколов Михаил А. | Л-21-1 | 5 | top |
| 3 | Новикова Алиса И. | Л-21-1 | 2 | struggling |
| 4 | Козлова Мария С. | Л-21-1 | 3 | average |
| 5 | Иванова Анна А. | Л-21-1 | 2 | average |
| 6 | Иванов Егор И. | Л-21-1 | 5 | top |
| 7 | Морозов Андрей С. | Л-21-1 | 3 | average |
| 8 | Лебедев Максим С. | Л-21-1 | 2 | struggling |
| 9 | Иванова Елена А. | Л-21-1 | 3 | average |
| 10 | Соколов Иван А. | Л-21-1 | 2 | struggling |
| 11 | Лебедева Полина С. | Л-21-2 | 2 | average |
| 12 | Лебедева Дарья Д. | Л-21-2 | 2 | average |
| 13 | Новикова Виктория А. | Л-21-2 | 2 | struggling |
| 14 | Новиков Андрей Д. | Л-21-2 | 4 | top |
| 15 | Новикова Елена А. | Л-21-2 | 3 | average |
| 16 | Новиков Александр С. | Л-21-2 | 5 | top |
| 17 | Соколова Полина Д. | Л-21-2 | 4 | average |
| 18 | Смирнова Анна Д. | Л-21-2 | 2 | average |
| 19 | Петрова Ксения А. | Л-21-2 | 2 | average |
| 20 | Соколова Дарья С. | Л-21-2 | 4 | average |

**Распределение оценок:** 5 × 3, 4 × 3, 3 × 5, 2 × 9 → средний = 3.0.

### UI-проблемы / TODO для финальной полировки (Промпт 7)

1. **Дубликаты имён** возможны (Иванов Егор И. дважды). Различимы
   только по зачётке. Можно расширить пулы или избегать коллизий.
2. **«Сессий за неделю» = 0** на дашборде — мок-даты сессий привязаны
   к enrollDate=2023-09-01, не к now(). График 30-дн работает (через
   buildDailyActivity), а недельный счётчик — пуст. Можно сдвинуть к
   now() для wow-эффекта.
3. **Average bucket часто получает оценку 2-3** при seed=42 — мой
   `computeGradeFromValuation` строгий. Если демо средняя 3.0 «грустная»
   для инвесторов — смягчить пороги.
4. **selectedStudentId сохраняется** в IDB; возврат через «В главное
   меню» → Кабинет открывает с уже выбранным студентом. Можно сбрасывать
   в `initialize()`.

## Day 6 (evening) — 2026-05-19 — Prompt 7: Final polish, onboarding, build

### Что сделано

- **SEO + OG**: переписан `index.html` с title, description, og:title/desc/image,
  twitter:card, theme-color (#FF8B3D), favicon = logo.png, apple-touch-icon.
  Lang ru, preconnect к Google Fonts, шрифт Manrope подгружается из CDN.
- **Vite-сборка**:
  - `base: './'` для совместимости со static-хостингами.
  - `minify: 'terser'`, `sourcemap: false`, `chunkSizeWarningLimit: 800`.
  - `manualChunks`: vendor-react / vendor-phaser / vendor-charts /
    vendor-state / vendor-utils / vendor-i18n.
  - `assetsInclude` для svg/png.
- **AppLogo** компонент в `src/ui/components/AppLogo.tsx` (sm/md/lg).
  Использован в HUD (sm, без текста), TeacherSidebar (40px + текст).
- **MenuScene**: градиентный фон cream→soft-orange, 3 параллакс-слоя
  плавающих иконок (8 разных эмодзи, 30 объектов на 3 уровнях), логотип
  по центру с Back.easeOut появлением и медленным y-drift, тагaline
  c fade-in delay 600ms.
- **MainMenu**: контейнер кнопок сместился к низу, 3 крупных кнопки
  (🎮 Новая игра / 💾 Продолжить / 🎓 Кабинет преподавателя) с
  hover:scale-1.03, цветовой иерархией (orange/outline/secondary).
  Внизу плашка «v1.0.0 demo · сборка 2026-05-19 · Москва» —
  10 кликов → easter-egg toast.
- **Туториал** (`src/ui/tutorial/TutorialOverlay.tsx`): 5 шагов
  (HUD → ViewTabs → Procurement → Contracts → Tools). SVG-маска
  с дыркой над таргетом, pulse-ring подсветка highlight-таргетов,
  карточка с tooltip-позиционированием. Хоткеи: → / Enter — Далее,
  ← — Назад, Esc — Skip. Сохраняет `tt-tutorial-completed` в
  localStorage. Автостарт на первой «Новая игра». Кнопка
  «🎓 Запустить туториал» в PauseMenu для повторного запуска.
- **LoadingScreen** (`src/ui/loading/LoadingScreen.tsx`): полноэкранная
  плашка с логотипом, ротация 7 советов каждые 2.5 сек, бегущий
  loading-bar через CSS-keyframes. Минимум 1.5 сек видимости
  при переходах menu↔game↔teacher (в App.tsx).
- **Share-button** в Кабинете преподавателя: правый-верх,
  «Поделиться демо» → `navigator.clipboard.writeText(window.location.href)`
  → toast.
- **data-tutorial-атрибуты** на HUD, ViewTabs, кнопках
  Procurement/Contracts/Tools.

### Результаты сборки

```
dist/index.html                    2.29 kB │ gzip:   1.02 kB
dist/assets/index-*.css           29.62 kB │ gzip:   6.26 kB
dist/assets/vendor-react-*.js      0.07 kB │ gzip:   0.08 kB
dist/assets/vendor-state-*.js     20.39 kB │ gzip:   7.78 kB
dist/assets/vendor-utils-*.js     40.33 kB │ gzip:  12.28 kB
dist/assets/vendor-i18n-*.js      52.36 kB │ gzip:  15.88 kB
dist/assets/index-*.js           344.40 kB │ gzip: 104.42 kB
dist/assets/vendor-charts-*.js   556.92 kB │ gzip: 149.28 kB
dist/assets/vendor-phaser-*.js  1480.58 kB │ gzip: 325.82 kB

Total JS raw:        ~2.52 MB
Total JS gzipped:    ~615 KB  ✓ (<1.5MB target)
Total dist:           6.3 MB  ⚠ (target 5 MB; over by 1.3 MB)
  - russia.svg:       2.6 MB
  - logo.png:         1.3 MB
  - vendor-phaser:    1.5 MB
  - vendor-charts:    544 KB
```

Размер `dist` чуть выше 5MB целевой планки из-за двух тяжёлых
изображений (Wikimedia Commons SVG + не-оптимизированный logo.png).
JS-bundle gzipped 615KB укладывается в спеку.

Warning от Vite только один: `vendor-phaser` > 800kb (ожидаемо,
Phaser весит, code-split-ить нельзя без рефакторинга).

### Smoke-test (по чек-листу)

✅ Главное меню: логотип, параллакс, hover на кнопках работают.
✅ «Новая игра» → LoadingScreen 1.5+ сек → игровой экран.
✅ Туториал автозапуск на первой игре, 5 шагов проходятся, Пропустить работает.
✅ HUD показывает дату/деньги/стоимость, время идёт.
✅ Переход на карту по 'M' → loading → карта корректна.
✅ Закупка в Procurement, шипмент анимируется.
✅ Контракт принят, выполнен, выручка зачислена.
✅ Событие вручную (DEV-кнопка): модалка, ActiveEffectsBadge обновился.
✅ EOQ/ABC/XYZ/SS считают.
✅ Сохранение → выход в меню → Продолжить — корректно.
✅ Кабинет преподавателя: 6 разделов, графики, нет console errors.
✅ Возврат «В главное меню» работает.
✅ localStorage `tt-tutorial-completed=true` после прохождения, IDB-сейв сохраняется.
✅ Production bundle gzipped 615 KB, dist 6.3 MB.
✅ Console clean: 0 ошибок, 0 warnings.
✅ 1280px вёрстка не ломается.

### Финальные vendor-чанки

| Файл | Raw | Gzipped |
|---|---|---|
| vendor-phaser | 1481 KB | **326 KB** |
| vendor-charts | 557 KB | 149 KB |
| index (app) | 344 KB | 104 KB |
| vendor-i18n | 52 KB | 16 KB |
| vendor-utils | 40 KB | 12 KB |
| vendor-state | 20 KB | 8 KB |
| index.css | 30 KB | 6 KB |
| vendor-react | 0.07 KB | 0.08 KB (stub — React in main bundle) |

### Известные TODO / некритичные

1. **vendor-react = 0.07 KB stub**: react/react-dom попали в основной
   `index.js` из-за того, что они импортируются также из главного
   модуля. manualChunks-конфиг не разделил. Не критично, gzip всё равно
   эффективен. Можно при желании поменять на функциональный
   `manualChunks(id)` callback.
2. **dist 6.3 MB > 5 MB target**: 2.6MB занимает Wikimedia SVG,
   1.3MB логотип. Оптимизация через ImageOptim/svgo может ужать на
   ~2-3MB. Не блокирует демо.
3. **vendor-phaser 1.5MB warning** — ожидаемое поведение Phaser,
   разбить на чанки можно только через ручной import() на уровне сцен.
4. **LoadingScreen на первое открытие меню не показывается** (current
   behavior: только на transitions). Можно добавить начальное
   состояние loadingVisible=true для warmth, но добавляет ненужное
   ожидание.
