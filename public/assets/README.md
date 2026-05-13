# Папка assets

Сюда складываются графические и звуковые ассеты, загружаемые Phaser-сценами через
относительные пути (`/assets/...`).

## Структура

- `isometric/` — изометрические тайлы Kenney (склад, дороги, здания)
  - `kenney_car-kit/`
  - `kenney_city-kit-roads/`
  - `kenney_isometric-buildings/`
- `characters/` — спрайты и портреты NPC (грузчики, водители, клиенты)
- `icons/` — иконки событий, типов транспорта, продуктов
- `ui/` — логотипы, рамки, баннеры главного меню

## Источники

| Папка / файл                  | Источник                       | Лицензия |
| ----------------------------- | ------------------------------ | -------- |
| `isometric/kenney_*`          | https://kenney.nl/             | CC0 1.0  |
| `ui/logo.png`                 | внутренняя разработка          | All rights reserved |
| `characters/npc-loader.png`   | внутренняя разработка          | All rights reserved |
| `icons/event-storm.png`       | внутренняя разработка          | All rights reserved |

## Конвенции

- Не коммитим бинарные ассеты > 5 МБ — складываем во внешний CDN/Google Drive и
  документируем здесь ссылку.
- Имена файлов — kebab-case, латиница: `loader-portrait-01.png`.
- Спрайтшиты сопровождаем JSON-атласом (TexturePacker или Free TexturePacker).
