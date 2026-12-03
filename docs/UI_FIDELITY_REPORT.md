# UI Fidelity & Interaction Polish · 3 декабря 2026

[Открыть каталог компонентов](http://localhost:5173/dev/components) · [Галерея до и после](ui-fidelity/comparison.html)

## Источники и границы приёмки

Сценарии и смысл показателей проверялись по [карте v6](UserFlow/INVESTMENT_DSS_FULL_APP_PAGE_STRUCTURE_RU_v6.md). На [холсте Stitch](https://stitch.google.com/projects/3074576870307553433) проверены каталог фреймов Flow 01–07 и визуальное оформление MK-01. [Figma-пилот PT-02](https://www.figma.com/design/mtk0FTxCIRAhwq3P8jcyVU?node-id=17-128) использует тёмную тему и прежний набор вкладок. Для основной навигации применено более позднее решение Stitch с пятью разделами. Ссылки из design/WORKFLOW.md на DESIGN.md и components.md сейчас ведут к отсутствующим файлам.

## Изменения интерфейса и дизайн-системы

- **Рынок.** На MK-01 поле поиска содержит лупу, сортировка находится рядом с фильтрами, над строками есть подсказка о свайпе. Действие избранного также доступно кнопкой. Котировки, даты и доступность фильтров определяет API.
- **Навигация и формы.** Плавающая нижняя панель с выделением выбранного раздела. Кнопки возврата получили отдельную область нажатия. Исправлена зависимость стилей чекбоксов экспорта от порядка посещения страниц. При прямом открытии отчёта раньше чекбоксы растягивались на ширину формы.
- **Иконки.** Общий Icon использует локальные векторные файлы Phosphor Regular и варианты Fill для выбранных состояний. Размеры 16, 20 и 24 CSS px. Стиль линий задан оригинальными SVG. [Библиотека и лицензия](../design/system/icons/README.md)
- **Выбор и окна.** Сохранены нативные select, dialog и семантика форм. Браузеры с base-select получают оформленное меню, отметку выбора, поворот индикатора и переход при закрытии. В остальных движках открытый выбор оформляет платформа. Диалог поддерживает Escape и возврат фокуса.
- **Движение.** Сводка отслеживает смещение указателя, отличает горизонтальный свайп от прокрутки и фиксирует номер карточки в URL. В онбординге направление смены шага зависит от движения вперёд или назад. Используются CSS и Pointer Events. Длительности токенов 100, 150, 220, 300 и 400 мс. Для reduced motion они обнуляются. Денежные значения остаются читаемыми во время перехода.
- **Каталог.** Семь разделов доступны по прямой ссылке в dev-режиме. Можно менять размер и доступность кнопок, выбирать состояния полей, открывать окна, просматривать очередь уведомлений, изменять риск и тему. Модуль загружается через условный lazy import.

## Использованные навыки

| Навык | Применение |
|---|---|
| investment-dss-design | Карта v6, иконки, разделение рыночных данных и виртуальной оценки |
| figma-design-to-code | Получение контекста и изображения пилота PT-02 |
| design-taste-frontend, impeccable | Иерархия MK-01, размеры целей, проверка отрисованных форм |
| emil-design-eng, animate | Выбор длительности, движение колоды и диалогов |
| review-animations, remove-animations | Проверка направления, отключение переходов при reduced motion |

## Проверенные экраны

PASS в колонке браузера означает, что состояние открыто в Chromium и проверена ширина страницы. Для отдельной попиксельной приёмки нужен зафиксированный кадр макета с сопоставимыми данными. Галерея показывает фактический первый viewport приложения на тестовом API. Случайные идентификаторы и адрес тестового аккаунта могут отличаться между запусками.

| Экран или состояние | Фрейм | Браузер | Попиксельная приёмка | Сравнение |
|---|---|---|---|---|
| Вход по корневому адресу | HM-00 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#01) |
| Знакомство | OB-02 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#02) |
| Авторизация | AUTH-01 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#03) |
| Восстановление доступа | AUTH-02 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#04) |
| Условия использования | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#05) |
| Конфиденциальность | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#06) |
| Сумма и срок | RP-01 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#07) |
| Профиль | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#08) |
| Параметры | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#09) |
| Уведомления | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#10) |
| Язык приложения | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#11) |
| Данные и методика | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#12) |
| Ограничения сервиса | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#13) |
| Главная | HM-01 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#14) |
| Дневная сводка | HM-00 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#15) |
| Настройка анализа | AI-01 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#16) |
| Результат анализа | AI-04 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#17) |
| Альтернативы | AI-05 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#18) |
| Объяснение | EX-01 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#19) |
| Факторы модели | EX-02 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#20) |
| Источники | EX-03 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#21) |
| Неопределённость | AI-06 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#22) |
| Допущения | AI-07 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#23) |
| Прогноз и факт | RH-03 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#24) |
| Содержание PDF | RE-01 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#25) |
| Предпросмотр PDF | RE-02 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#26) |
| Скачать PDF | RE-03 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#27) |
| Качество источников | DATA-01 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#28) |
| Методика модели | MODEL-01 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#29) |
| Качество стратегии | PROOF-01 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#30) |
| Рынок | MK-01 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#31) |
| Карточка актива | AS-01 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#32) |
| Список портфелей | PT-01 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#33) |
| Обзор портфеля | PT-02 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#34) |
| Версия портфеля | PT-07 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#35) |
| История портфеля | PT-07 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#36) |
| Наблюдение | SIM-01 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#37) |
| Настройка оптимизации | OP-01 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#38) |
| Сравнение вариантов | OP-02 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#39) |
| Импорт | IMPORT-01 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#40) |
| Alpaca Paper | CONNECT-01 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#41) |
| История рекомендаций | RH-01 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#42) |
| Снимок решения | RH-02 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#43) |
| События | ALERT-01 | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#44) |
| Страница не найдена | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#45) |
| Раскрытый список бирж | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#market-select) |
| Загрузка инструментов | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#market-loading) |
| Ошибка получения рынка | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#market-error) |
| Пустой поиск | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#market-empty) |
| Переименование портфеля | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#portfolio-rename) |
| Позиции | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#portfolio-holdings) |
| Риск портфеля | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#portfolio-risk) |
| Диверсификация | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#portfolio-diversification) |
| Атрибуция результата | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#portfolio-attribution) |
| Риск актива | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#asset-risk) |
| Оценка модели | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#asset-model) |
| Показатели актива | — | PASS | NOT TESTED | [Пара](ui-fidelity/comparison.html#asset-fundamentals) |

## Компоненты и состояния

Статус относится к отображению в браузере. Специализированные сочетания всех вариантов с клавиатурой, hover и screen reader требуют отдельной приёмки.

| Компонент | Состояния или раздел | Отрисовка |
|---|---|---|
| ActionLink | [Каталог](http://localhost:5173/dev/components) | PASS |
| AppBar | [Каталог](http://localhost:5173/dev/components) | PASS |
| Badge | [Каталог](http://localhost:5173/dev/components) | PASS |
| BottomNav | [Каталог](http://localhost:5173/dev/components) | PASS |
| Button | [Каталог](http://localhost:5173/dev/components) | PASS |
| CachedDataNotice | [Каталог](http://localhost:5173/dev/components) | PASS |
| Choice | [Каталог](http://localhost:5173/dev/components) | PASS |
| ChoiceGroup | [Каталог](http://localhost:5173/dev/components) | PASS |
| DataRow | [Каталог](http://localhost:5173/dev/components) | PASS |
| Disclosure | [Каталог](http://localhost:5173/dev/components) | PASS |
| Icon | [Каталог](http://localhost:5173/dev/components) | PASS |
| IconButton | [Каталог](http://localhost:5173/dev/components) | PASS |
| MoneyField | [Каталог](http://localhost:5173/dev/components) | PASS |
| Notice | [Каталог](http://localhost:5173/dev/components) | PASS |
| Overlay | [Каталог](http://localhost:5173/dev/components) | PASS |
| PercentField | [Каталог](http://localhost:5173/dev/components) | PASS |
| PrimaryNavigation | [Каталог](http://localhost:5173/dev/components) | PASS |
| Progress | [Каталог](http://localhost:5173/dev/components) | PASS |
| SelectField | [Каталог](http://localhost:5173/dev/components) | PASS |
| Sheet | [Каталог](http://localhost:5173/dev/components) | PASS |
| Skeleton | [Каталог](http://localhost:5173/dev/components) | PASS |
| Slider | [Каталог](http://localhost:5173/dev/components) | PASS |
| StatusPanel | [Каталог](http://localhost:5173/dev/components) | PASS |
| Stepper | [Каталог](http://localhost:5173/dev/components) | PASS |
| StickyActions | [Каталог](http://localhost:5173/dev/components) | PASS |
| Table | [Каталог](http://localhost:5173/dev/components) | PASS |
| Tabs | [Каталог](http://localhost:5173/dev/components) | PASS |
| TextArea | [Каталог](http://localhost:5173/dev/components) | PASS |
| TextField | [Каталог](http://localhost:5173/dev/components) | PASS |
| Toast | [Каталог](http://localhost:5173/dev/components) | PASS |
| ToggleButton | [Каталог](http://localhost:5173/dev/components) | PASS |
| Tone | [Каталог](http://localhost:5173/dev/components) | PASS |
| ChartPlaceholder | [Каталог](http://localhost:5173/dev/components) | PASS |
| DailyBrief | [Каталог](http://localhost:5173/dev/components) | PASS |
| DataAvailability | [Каталог](http://localhost:5173/dev/components) | PASS |
| DecisionCard | [Каталог](http://localhost:5173/dev/components) | PASS |
| ForecastComparison | [Каталог](http://localhost:5173/dev/components) | PASS |
| Holdings | [Каталог](http://localhost:5173/dev/components) | PASS |
| ModelFactors | [Каталог](http://localhost:5173/dev/components) | PASS |
| OptimizationSummary | [Каталог](http://localhost:5173/dev/components) | PASS |
| PortfolioAllocation | [Каталог](http://localhost:5173/dev/components) | PASS |
| PortfolioSummary | [Каталог](http://localhost:5173/dev/components) | PASS |
| PriceChart | [Каталог](http://localhost:5173/dev/components) | PASS |
| Provenance | [Каталог](http://localhost:5173/dev/components) | PASS |
| ReportSummary | [Каталог](http://localhost:5173/dev/components) | PASS |
| RiskBudget | [Каталог](http://localhost:5173/dev/components) | PASS |
| RiskMetric | [Каталог](http://localhost:5173/dev/components) | PASS |
| StressScenario | [Каталог](http://localhost:5173/dev/components) | PASS |
| Icon | [Каталог](http://localhost:5173/dev/components) | PASS |

## Адаптивность, доступность и визуальная регрессия

Для маршрутов использованы эмуляция iPhone 13 и desktop Chromium 1440 × 900. Навигация, фильтры и портфель дополнительно проверялись при ширине 320, 375, 390, 430, 768 и 1440 px. Axe проверял открытую панель фильтров на крайних ширинах. Функциональные тесты проверяют Escape, удержание и возврат фокуса, изменение выбора, синтезированные touch-события, восстановление после ошибки и повторные действия. Проверка на физическом iPhone, VoiceOver и Safari остаётся открытой.

Playwright сравнивает 6 контрольных PNG на macOS в двух профилях Chromium. Это регрессия относительно текущей реализации. Результаты тестов относятся к локальному API. Для повторной съёмки укажите абсолютный путь в DSS_SCREENSHOT_DIR и запустите routes-and-layout и visual-states. Для проверки контрольных PNG запустите visual-regression без --update-snapshots.

## Оставшиеся расхождения

- Полное геометрическое сравнение каждого кадра Stitch остаётся открытым. Экспорт проекта был запрошен, но пригодный локальный архив получить не удалось. В каталоге есть дополнительные состояния AUTH-03–05, у текущего сервиса восстановления подтверждён только запрос по email.
- Состав и расположение блоков PT-02 отличаются от тёмного Figma-пилота. Актуальный источник для навигации — более поздний Stitch. Значения отсутствующих финансовых метрик в сравнении показаны как недоступные.
- Нативный календарь и резервный системный picker зависят от браузера. Условно монтируемая панель Sheet закрывается сразу. Полная проверка exit-анимации, движения индикатора вкладок и сохранения прокрутки на всех переходах остаётся открытой.

## Технические проверки

| Проверка | Итог |
|---|---|
| ESLint, TypeScript, production build | PASS |
| Vitest | PASS · 7 тестов |
| Полный прогон Playwright перед последней корректировкой рынка | PASS · 54 теста |
| Дополнительные состояния рынка и портфеля | PASS · 2 теста |
| Повтор после финальной правки рынка и панели навигации | PASS · 10 тестов, включая 6 сравнений PNG и выборочную проверку axe |
| Исходная версия | Маршруты PASS в обоих профилях. В отдельном тесте состояний Escape закрывал и панель рынка при работе с нативным списком. В итоговой версии сценарий проходит. |
| Попиксельная приёмка всего проекта относительно Stitch | NOT TESTED |

Галерея содержит 114 пар снимков. При точном сравнении RGB совпали 2 пар. Различия включают правки интерфейса и динамические поля тестовых аккаунтов.
