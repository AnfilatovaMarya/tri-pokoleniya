# Три поколения — вёрстка главной страницы

Статическая вёрстка (HTML + CSS + JS) утверждённого варианта главной страницы,
подготовленная для натяжки на **1С-Битрикс**. Фронтенд полностью отделён от бэкенда:
весь контент лежит в HTML, скрипты отвечают только за поведение, сборка не нужна.

## Структура

```
tri-pokoleniya/
├── index.html                 главная (с пометками, где header.php / footer.php и какие компоненты)
├── services.html, news.html, reviews.html   временные страницы-заглушки разделов
├── assets/
│   ├── fonts/                 Manrope Variable (woff2: кириллица, латиница, греческий)
│   ├── videos/                hero.mp4, gen-x / gen-y / gen-z.mp4
│   └── images/
│       ├── common/            logo.png, favicon.png — общие для всех страниц
│       ├── home/              фото главной в WebP (несколько размеров для srcset), map.svg
│       └── icons/ui.svg       SVG-спрайт всех иконок
├── style/
│   ├── style.css              точка входа главной: common.css + pages/home/home.css
│   ├── stub.css               точка входа страниц-заглушек: common.css + pages/stub/stub.css
│   ├── common.css             общее для всех страниц: base, fonts, components, utilities
│   ├── base/                  variables, reset, typography, layout, animations, utilities
│   ├── fonts/fonts.css        @font-face
│   ├── components/            переиспользуемые блоки: кнопки, шапка, меню, list-row, вкладки, форма, модалки…
│   └── pages/
│       ├── home/
│       │   ├── home.css       подключает секции по порядку и mobile.css
│       │   ├── sections/      секции главной: hero, generations, centers, directions, tour… (общие + десктоп)
│       │   └── mobile.css     раскладка <1100px (телефоны и планшеты) для всех секций главной
│       └── stub/stub.css      страницы-заглушки
├── tools/floor_svg.py         генератор изометрической схемы этажа (Python 3, без зависимостей)
├── package.json               одна команда: сборка js/script.preview.js для просмотра с диска
└── js/
    ├── script.js              точка входа (ES-модуль): импортирует и запускает initX()
    ├── script.preview.js      та же логика одним файлом — только для открытия с диска (генерируется)
    ├── components/            по файлу на компонент
    ├── utils/                 dom ($, $$), media (брейкпоинт, reduced motion), frame (общий rAF),
    │                          scroll (отступ шапки, плавная прокрутка), viewport, typograph, phone-mask
    └── validate/              form-validation.js
```

## Запуск

**Просто посмотреть** — откройте `index.html` двойным кликом. Браузер не запускает ES-модули
с диска, поэтому в этом случае страница сама подключает `js/script.preview.js` — ту же логику одним файлом.
Карта при этом показывается картинкой.

**Для разработки** — через локальный сервер (работают ES-модули из `js/`):

```bash
cd tri-pokoleniya
python3 -m http.server 8080      # или: npx serve .
# открыть http://localhost:8080
```

После правок в `js/` обновите файл для просмотра с диска: `npm install && npm run build:preview`.
На сервере и в Битриксе `script.preview.js` не используется — его можно удалить.

## Принципы вёрстки

- **Методология — БЭМ**: `block__element--modifier` (`.hero__lead`, `.btn--header`, `.center-row__title`).
  Классы `is-*` — состояния, которые ставит JS (`is-open`, `is-visible`, `is-stuck`).
- **JS-хуки — только data-атрибуты** (`data-tabs`, `data-modal-open="modal-cem"`, `data-direction="…"`).
  Стилевые классы можно переименовывать, не ломая скрипты.
- **Единицы.** `1rem = 10px` макета. На десктопе (≥1100px) корневой размер шрифта
  = ширина окна / 180, поэтому страница пропорционально повторяет макет 1800px
  (см. `style/base/variables.css`). На планшете и телефоне (<1100px) `1rem = 10px`, своя раскладка.
- **Сетка.** Поля 80px (`--gutter`), шаг колонки 149px (`--col`). Основной контент начинается
  с 3-й линии — класс `.content`.
- **Адаптив.** Общие компоненты (`style/components/`) держат мобильную версию в своём файле
  (блок `@media (max-width: 1099.98px)`). Секции главной: общие и десктопные правила — в `sections/`,
  раскладка <1100px — в `pages/home/mobile.css`, сгруппирована по секциям в том же порядке.
  Отдельного `tablet.css` нет: планшеты 768–1099px используют мобильную раскладку, как в макете.
- **Без JS** страница остаётся рабочей: контент виден сразу (анимации включает класс `.js` на `<html>`),
  ссылки — обычные якоря, легенда схемы этажа — обычные кнопки.
- **Иконки** — из SVG-спрайта `assets/images/icons/ui.svg`, который встроен в начало `<body>`:
  `<svg class="icon"><use href="#arrow-right"></use></svg>`, цвет — `currentColor`.
  В шаблоне Битрикса спрайт выводится в `header.php` из файла.
- **Типограф** (`js/utils/typograph.js`) ставит неразрывные пробелы после коротких слов и перед тире —
  в том числе для текстов, которые придут из админки.

## Натяжка на Битрикс

### Шаблон сайта

Рекомендуемое размещение: `/local/templates/tri_pokoleniya/`. Папки `assets/`, `style/`, `js/`
копируются в шаблон как есть. В `index.html` комментариями отмечены границы:

- `header.php` — от `<!DOCTYPE>` до комментария «header.php: конец» (шапка, мобильное меню, боковая навигация);
- `footer.php` — от «footer.php шаблона Битрикс: начало» до конца (подвал, кнопка мессенджеров, модальные окна).

Пути к файлам в шаблоне — через `SITE_TEMPLATE_PATH`. Спрайт иконок вывести в начале `<body>`:
`<?= file_get_contents($_SERVER["DOCUMENT_ROOT"] . SITE_TEMPLATE_PATH . "/assets/images/icons/ui.svg") ?>`.

Подключение стилей и скриптов:

```php
use Bitrix\Main\Page\Asset;
Asset::getInstance()->addCss(SITE_TEMPLATE_PATH . '/style/style.css');
Asset::getInstance()->addString('<script type="module" src="' . SITE_TEMPLATE_PATH . '/js/script.js"></script>');
```

`style.css` собирает файлы через `@import`. Для внутренних страниц подключается общий
`style/common.css` плюс файл стилей страницы (пример — `style/stub.css`); `style.css` главной
на внутренние страницы не подключается. Если включено объединение CSS в Битриксе,
можно вместо точки входа подключить файлы по одному через `addCss` в том же порядке, что в `@import`.

### Компоненты и инфоблоки

| Блок (data-block)  | Что подставить                                   | Поля / примечания |
|--------------------|--------------------------------------------------|-------------------|
| header             | `bitrix:menu` (top), телефон — включаемая область | ссылки «Взрослым/Детям» с `data-tab-link` переключают вкладки |
| mobile-menu        | `bitrix:menu` (mobile)                            | |
| hero               | включаемые области / свойства страницы           | видео и постер — файлы |
| generations        | `bitrix:news.list` или статичный блок             | буква, возраст (X/Y/Z), номер, видео, постер, заголовок, текст; Baby Boom и Alpha — `generations__item--minor` + `gen-card--minor` (только название и возраст вертикально; Baby Boom — у левой линии контента, Alpha — у правой); кадрирование видео — `--zoom`, `--focus`, `--origin` у `.gen-card__media` |
| tour               | включаемая область                                | изометрическая схема 4 этажа ЦЭМ (inline SVG, условная), легенда зон: `data-floor-target` ↔ `data-floor-zone` |
| directions         | `bitrix:news.list`, инфоблок «Направления»        | два раздела: взрослое / детское; `data-direction` = название |
| centers            | `bitrix:news.list`, инфоблок «Центры компетенций» | название, анонс, иконка (id символа спрайта), фото превью (`data-preview`) |
| stats              | включаемая область                                | `data-count` — число для анимации |
| doctors            | `bitrix:news.list`, инфоблок «Врачи»              | фото, ФИО, специальность, возраст пациентов, направление; первые 4 видимы, остальные листаются |
| diagnostics        | `bitrix:news.list`, инфоблок «Диагностика»        | |
| symptoms           | `bitrix:news.list`, инфоблок «Симптомы»           | |
| booking            | `bitrix:form.result.new` или свой ajax-обработчик | поля: `name`, `phone`, `who`, `direction`, `agree`; список направлений — из инфоблока |
| contacts, footer   | включаемые области, `bitrix:menu` (bottom)        | |
| modal-cem          | включаемая область                                | текст и ссылка на сайт ЦЭМ |

### Форма записи

Проверка полей — `js/validate/form-validation.js`, маска телефона — `js/utils/phone-mask.js`.
**Отправка на сервер не подключена**: допишите запрос в функции `sendBooking()`
в `js/components/booking-form.js` (там есть пример `fetch`). При успехе форма получает
класс `is-sent` и показывает «Спасибо!».

### Как добавить новый блок

1. Разметка в `index.html` (или в шаблоне компонента) с классами по БЭМ и `data-block="имя"`.
2. Стили — новый файл в `style/pages/home/sections/` (подключить в `home.css`, мобильные правила — в `mobile.css`)
   или в `style/components/` (подключить в `style/common.css`).
3. Поведение (если нужно) — модуль в `js/components/` с функцией `initИмя()`, импорт и вызов в `js/script.js`.
   Модуль должен ничего не делать, если его разметки нет на странице.

## Что ещё нужно сделать при интеграции

- Подключить отправку формы записи.
- Заменить демонстрационный контент: имена и фото врачей, списки направлений.
- Схема этажа в блоке «3D-тур» условная — заменить на реальную планировку 4 этажа ЦЭМ.
  Исходник — скрипт генерации изометрии (`tools/floor_svg.py`: `python3 tools/floor_svg.py > floor.svg`) или любой SVG
  с теми же классами `fp-*` и атрибутами `data-floor-zone`.
- Ссылки мессенджеров (Messenger, Telegram, ВКонтакте), политики обработки данных, лицензий — на реальные.
- Страницы `services.html`, `news.html`, `reviews.html` — заглушки, заменить разделами сайта.
- Поиск в шапке (`data-search`) — подключить `bitrix:search.title` или убрать кнопку.

## Поддержка браузеров

Последние версии Chrome, Safari, Firefox, Edge (ES-модули, CSS-переменные, `aspect-ratio`).
Баланс строк в заголовках (`text-wrap: balance`) — там, где браузер его поддерживает;
в остальных текст переносится обычно.
