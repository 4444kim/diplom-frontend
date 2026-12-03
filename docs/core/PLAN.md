# План фронтенда Investment DSS

План переписывания `apps/web` под [архитектуру фронтенда](architecture.md). Как работает система — [PROJECT_PLAN.md](../../../docs/PROJECT_PLAN.md), ручки — [план бэкенда](../../../backend/docs/core/PLAN.md), экраны — [карта v6](../UserFlow/INVESTMENT_DSS_FULL_APP_PAGE_STRUCTURE_RU_v6.md).

## 1. Решение

Текущий код — прототип на тестовом сервере: логика лежит в страницах, состояние сессии — в учебном модуле, стили — без Tailwind. Он переписывается с нуля в `apps/web` по новой архитектуре. Тексты, сценарии и найденные в QA краевые случаи переносятся из прототипа и карты v6.

| Что | Как |
| --- | --- |
| Сборка | Vite, TypeScript strict, pnpm, алиас `@` |
| Роутинг | React Router 7, ленивые страницы, guard-маршруты |
| Данные | TanStack Query, клиент `shared/api/http.ts`, типы из OpenAPI бэкенда |
| Формы | React Hook Form + Zod |
| Клиентское состояние | Zustand: access-токен в памяти, черновик анкеты |
| UI | Tailwind CSS 4, компоненты shadcn/ui в `shared/ui`, токены в `shared/styles` |
| Графики | Apache ECharts через `shared/charts/EChart.tsx` |
| Тесты | Vitest + Testing Library, Playwright на настоящем `api` |

## 2. Маршруты и экраны

| Раздел | Маршрут | Экраны v6 | Модуль |
| --- | --- | --- | --- |
| Запуск | `/` | OB-01 | `auth` |
| Знакомство | `/welcome` | OB-02/03 | `onboarding` |
| Вход | `/auth`, `/auth/reset`, `/auth/reset/confirm` | AUTH-01 | `auth` |
| Правовые | `/legal/terms`, `/legal/privacy` | — | страницы |
| Анкета | `/setup/amount`, `/setup/risk` | RP-01, RP-02 | `risk-profile` |
| Главная | `/home`, `/brief` | HM-01, HM-02, HM-00 | `home` |
| Рынок | `/market`, `/market/:ticker` | MK-01, MK-02, MK-03, AS-01…04 | `market` |
| AI-анализ | `/analysis`, `/analysis/new`, `/analysis/history` | AI-01, RH-01 | `analysis` |
| Расчёт | `/analysis/:runId` | AI-02, AI-04, AI-08, SY-07, AssetQuickView, RH-02 | `analysis` |
| Объяснения | `/analysis/:runId/explain/:view` | EX-01, EX-02, EX-03, AI-06, AI-07 | `analysis` |
| Альтернативы и исход | `/analysis/:runId/alternatives`, `/analysis/:runId/outcome` | AI-05, RH-03 | `analysis` |
| Отчёт | `/reports/new?run=`, `/reports/:reportId` | RE-01, RE-02, RE-03 | `report` |
| Портфель | `/portfolios`, `/portfolios/:portfolioId` | PT-01, PT-02…06 | `portfolio` |
| Версии и наблюдение | `/portfolios/:portfolioId/versions`, `/portfolio-versions/:versionId`, `/portfolios/:portfolioId/observation` | PT-07, SIM-01 | `portfolio` |
| Оптимизация | `/portfolios/:portfolioId/optimize`, `/optimizations/:runId` | OP-01, OP-02, OP-03 | `optimization` |
| Импорт | `/imports/new`, `/imports/:importId` | IMPORT-01 | `imports` |
| События | `/events` | ALERT-01 | `alerts` |
| Профиль | `/profile`, `/profile/parameters`, `/profile/notifications`, `/profile/methodology`, `/profile/privacy`, `/profile/limitations` | PR-01, PR-02, RP-10, PR-04, PR-03, MODEL-01, DATA-01, PR-06, PR-07 | `account`, `alerts`, `market` |

Нижняя навигация: Главная, Рынок, Портфель, AI-анализ, Профиль.

## 3. Состояния

| Состояние v6 | Где | Как |
| --- | --- | --- |
| SY-01 Загрузка | Каждый экран с данными | Скелетон по форме будущего контента |
| SY-02 Нет данных | Списки, графики | Пустое состояние с действием |
| SY-03 Данные устарели | Рынок, портфель, главная | Плашка с датой данных из `data_sources` |
| SY-04 Нет сети | Глобально | Баннер офлайна, кеш остаётся на экране, действия с повтором |
| SY-05 Ошибка API | Каждый запрос | `ErrorState` с повтором и `request_id` |
| SY-06 ML недоступна | Расчёт | Статус `FAILED` с кодом `ML_UNAVAILABLE`, повтор запуска |
| SY-07 Не хватает истории | Расчёт | Экран с перечнем инструментов без данных и возвратом к форме |
| SY-08 Конфликт параметров | Анкета, расчёт | Ошибка поля по `field_path`, возврат к нужному шагу |

## 4. Этапы

| Этап | Что делается | Готово, когда |
| --- | --- | --- |
| 1. Каркас | Vite, Tailwind, shadcn, токены, `http.ts`, генерация типов, QueryClient, роутер, оболочка с навигацией, ErrorBoundary | Сборка, линт и типы проходят |
| 2. Сессия | Вход, регистрация, refresh при старте, синхронизация вкладок, guard-маршруты, восстановление пароля | e2e: вход, прямая ссылка после входа, выход во второй вкладке |
| 3. Анкета | RP-01, RP-02, сохранение черновика между шагами, изменение параметров | Unit на схемы, e2e на первый вход |
| 4. Анализ | AI-01, ожидание с опросом статуса, результат, отказ, нехватка данных, отмена, история, объяснения, исход | e2e: полный цикл до сохранения портфеля |
| 5. Рынок | Список с фильтрами в URL, избранное, карточка с графиком и вкладками | e2e: фильтры переживают перезагрузку |
| 6. Портфель | Список, обзор с графиком, позиции, риск, диверсификация, атрибуция, переименование, архив, версии, наблюдение | e2e: оценка и версии |
| 7. Оптимизация | Цель, ожидание, «Было / Предложено», сохранение | e2e: новая версия |
| 8. Главная и сводка | Главная, колода сводки со свайпом, события, уведомления | e2e: сводка один раз в день |
| 9. Отчёт и импорт | Выбор разделов, предпросмотр, скачивание, импорт CSV с исправлением строк | e2e: PDF и импорт |
| 10. Профиль | Параметры, методика и источники, конфиденциальность, ограничения | e2e: экспорт и удаление аккаунта |

## 5. Проверки

- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
- `pnpm test:e2e` — мобильный Chromium на `api`, Postgres, Redis и тестовом ML.
- Ширины 320, 375, 768 и 1440 px без горизонтальной прокрутки, тач-цели от 44 px.
- axe-проверка ключевых экранов.

## 6. Не входит

- Alpaca Paper (CONNECT-01) — после технической проверки на бэкенде.
- Финансовые показатели эмитента (AS-06) и качество стратегии (PROOF-01) — нет источника и экспериментов.
- Языки KZ и EN — нужны переводы.
