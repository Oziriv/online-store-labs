# Online Store — лабораторные работы

Учебный backend интернет-магазина на **Node.js, Express и Sequelize**: CRUD для всех сущностей, загрузка изображений, JWT-аутентификация, активация аккаунта по ссылке из письма, запуск через Docker Compose и финальная миграция на **TypeScript + чистую архитектуру**.

> **О варианте.** В исходных документах папки `WEB` нет таблицы вариантов и нет упоминания варианта 10, поэтому реализована общая постановка задания «Online store».

## Содержание

- [Быстрый запуск](#быстрый-запуск)
- [Сервисы и доступы](#сервисы-и-доступы)
- [Локальный запуск без Docker](#локальный-запуск-без-docker)
- [Архитектура](#архитектура)
- [Модель данных](#модель-данных)
- [API](#api)
- [Права доступа](#права-доступа)
- [Загрузка файлов](#загрузка-файлов)
- [Тесты и сборка](#тесты-и-сборка)
- [Сопоставление с лабораторными работами](#сопоставление-с-лабораторными-работами)
- [Переменные окружения](#переменные-окружения)

## Быстрый запуск

Требуется установленный Docker Engine / Docker Desktop с плагином Compose.

```bash
docker compose up --build -d
docker compose ps
docker compose logs -f app
```

После запуска:

| Сервис | Адрес | Назначение |
|---|---|---|
| Online Store API | <http://localhost:3000> | Express-приложение |
| Health check | <http://localhost:3000/health> | Проверка приложения и подключения к БД |
| Adminer | <http://localhost:8080> | Просмотр и редактирование БД |
| Mailpit | <http://localhost:8025> | Все письма: активация аккаунта и восстановление пароля |
| MySQL | `localhost:3307` | Проброшенный порт БД для внешних клиентов |

Остановка:

```bash
docker compose down
# Остановить и удалить тома с БД и загруженными файлами:
docker compose down -v
```

### Сервисы и доступы

**Adminer** открывается по адресу <http://localhost:8080>. Параметры входа:

| Параметр | Значение по умолчанию |
|---|---|
| Система | MySQL |
| Сервер | `db` |
| Пользователь | `online_store` |
| Пароль | `online_store` |
| База данных | `online_store` |

**Демо-администратор** создаётся при старте, если включён `SEED_DEMO=true`:

- email: `admin@online-store.local`
- пароль: `Admin12345`

Эти значения предназначены только для локального учебного запуска. Для чего-либо кроме локальной проверки задайте свои значения в `.env` (см. [Переменные окружения](#переменные-окружения)); `.env` не коммитится в репозиторий.

При первом старте автоматически создаются 5 демонстрационных товаров в трёх категориях. Пароли хранятся только в виде хеша bcrypt, а письма активации в Docker-стеке попадают в Mailpit.

## Локальный запуск без Docker

Требуется Node.js 20+ и любой доступный MySQL. Для быстрой локальной проверки без MySQL можно использовать SQLite.

```bash
cp .env.example .env
# Windows PowerShell: Copy-Item .env.example .env
npm install
npm run dev
```

В `.env.example` по умолчанию указан MySQL (`DB_DIALECT=mysql`). Для SQLite измените в `.env`:

```env
DB_DIALECT=sqlite
DB_STORAGE=./online-store.sqlite
```

При пустом `SMTP_HOST` письма не отправляются во внешний SMTP: используется development-транспорт, ссылка печатается в лог сервера и возвращается в поле `activationUrl` / `resetUrl` ответа (в `production` ссылки в ответе скрываются). Для реальной почты заполните `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`.

Production-сборка:

```bash
npm run build
npm start
```

## Архитектура

Финальная версия находится в ветке `main` и использует чистую архитектуру:

```text
HTTP → routes → middlewares → controllers → services → repositories → Sequelize → MySQL/SQLite
                                      ↓
                                    DTO → JSON
```

- **controllers** — только разбор запроса и формирование ответа, без SQL и JWT.
- **services** — бизнес-логика: проверка входных данных, хеширование пароля, JWT, активация, загрузка файлов, пересчёт суммы заказа.
- **repositories** — единственный слой, который обращается к моделям Sequelize.
- **dto** — безопасное представление сущностей; пароли, `activationLink` и `resetToken` никогда не попадают в ответ.
- **middlewares** — проверка JWT, ролей, обработка ошибок и 404.
- **models** — классы Sequelize с типизированными атрибутами и связями; таблицы создаются через `sequelize.sync()`, вручную SQL не выполняется.

```text
src/
├── app.ts                  # сборка Express-приложения
├── index.ts                # точка входа, подключение к БД, sync, seed, graceful shutdown
├── bootstrap/seed.ts       # администратор и демонстрационные данные
├── config/
│   ├── env.ts              # типизированные переменные окружения
│   └── db.ts               # экземпляр Sequelize
├── controllers/            # по контроллеру на сущность
├── dto/                    # UserDto, CategoryDto, ProductDto, ReviewDto, OrderDto, OrderItemDto
├── errors/AppError.ts
├── middlewares/
│   ├── authMiddleware.ts
│   ├── checkRoleMiddleware.ts
│   └── errorMiddleware.ts
├── models/index.ts         # User, Category, Product, Review, Order, OrderItem
├── repositories/           # работа с Sequelize
├── routes/                 # Router для каждой сущности
├── services/               # UserService, CategoryService, ProductService, ... MailService, UploadService
├── types/                  # env.d.ts, express.d.ts, auth.ts
├── utils/                  # asyncHandler, валидация
└── scripts/seed.ts         # ручной запуск seed
tests/api.test.ts           # интеграционные тесты API
docker-labs/                # отдельные упражнения по Docker (лабораторные 1–2)
```

## Модель данных

### Схема базы данных

![Схема базы данных Online Store: 6 таблиц, ключи и связи](docs/database-schema.png)

На схеме показана итоговая структура БД: таблицы, первичные (`PK`), внешние (`FK`) и уникальные (`UK`) ключи, а также связи «один ко многим». Диаграмма соответствует финальной TypeScript-версии приложения и базе `online_store`.

Схема соответствует документу Express Lab 2; поле `role` добавлено в `users` в соответствии с руководством по TypeScript для разграничения прав, а `resetToken` назван так, как в схеме БД.

```text
users (1) ──── (N) reviews (N) ──── (1) products
  │                                         │
  │                                         ├── (N) order_items ── (N) orders
  │                                         └── (1) categories
  └──── (N) orders ──── (N) order_items
```

| Таблица | Поля |
|---|---|
| `users` | `id`, `email` (unique), `password`, `first_name`, `last_name`, `avatar`, `activationLink`, `activated`, `resetToken`, `role` |
| `categories` | `id`, `name`, `description` |
| `products` | `id`, `name`, `image`, `description`, `price` DECIMAL(12,2), `category_id`, `stock_quantity` |
| `reviews` | `id`, `product_id`, `user_id`, `text` |
| `orders` | `id`, `user_id`, `date`, `amount` DECIMAL(12,2), `status` |
| `order_items` | `id`, `order_id`, `product_id`, `price_at_a_time` DECIMAL(12,2), `quantity` |

Статусы заказа: `pending`, `paid`, `shipped`, `delivered`, `cancelled`. При создании, изменении или удалении позиции заказа сумма `orders.amount` пересчитывается автоматически. Удаление заказа или пользователя каскадно удаляет связанные записи; при удалении категории товары остаются с `category_id = NULL`.

## API

Базовый URL: `http://localhost:3000/api`. Тело JSON-запросов — `application/json`, загрузка файлов — `multipart/form-data`. После успешного создания ресурса возвращается `201` и заголовок `Location`.

### Аутентификация и пользователи

| Метод и путь | Доступ | Назначение |
|---|---|---|
| `POST /users/registration` | публично | Регистрация; поля `email`, `password`, `first_name`, `last_name`; необязательный файл `avatar`. Возвращает `user`, JWT `token` и сообщение; в dev без SMTP — `activationUrl` |
| `POST /users/login` | публично | Вход по `email` и `password`; для неактивированного аккаунта — `403` |
| `GET /users/activate/:link` | публично | Активация аккаунта по ссылке из письма; повторный переход идемпотентен |
| `POST /users/forgot-password` | публично | Письмо со ссылкой сброса пароля; в dev без SMTP возвращается `resetUrl` |
| `POST /users/reset-password/:token` | публично | Новый пароль в поле `password`; токен одноразовый |
| `GET /users/check` | USER, ADMIN | Проверка JWT |
| `GET /users/me` | USER, ADMIN | Текущий профиль |
| `GET /users` | ADMIN | Список пользователей (только DTO) |
| `GET /users/:id` | владелец или ADMIN | Профиль пользователя |
| `PUT`, `PATCH /users/:id` | владелец или ADMIN | Изменение `email`, `first_name`, `last_name`, `password` |
| `PUT`, `PATCH /users/:id/avatar` | владелец или ADMIN | Загрузка аватара в поле `avatar`; старый загруженный файл удаляется |
| `DELETE /users/:id` | владелец или ADMIN | Удаление профиля |

### Каталог

Для `categories` и `products` чтение публичное, а создание/изменение/удаление требует роли `ADMIN`:

| Метод и путь | Назначение |
|---|---|
| `GET /categories`, `GET /categories/:id` | Список и карточка категории |
| `POST /categories` | Создать категорию: `name`, `description` |
| `PUT`, `PATCH /categories/:id` | Изменить категорию |
| `DELETE /categories/:id` | Удалить категорию |
| `GET /products`, `GET /products/:id` | Список и карточка товара |
| `POST /products` | Создать товар: `name`, `description`, `price`; необязательно `category_id`, `stock_quantity`, `image` или файл `image` |
| `PUT`, `PATCH /products/:id` | Изменить товар; `multipart/form-data` поддерживает файл `image` |
| `DELETE /products/:id` | Удалить товар и его загруженное изображение |

Примеры:

```bash
curl -X POST http://localhost:3000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@online-store.local","password":"Admin12345"}'

curl -X POST http://localhost:3000/api/products \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -F "name=Новый товар" -F "description=Описание" -F "price=1999.50" -F "stock_quantity=5" \
  -F "image=@./image.png"
```

### Отзывы

| Метод и путь | Доступ | Описание |
|---|---|---|
| `GET /reviews`, `GET /reviews/:id` | публично | Чтение |
| `POST /reviews` | USER, ADMIN | `product_id`, `text`; автор берётся из JWT |
| `PUT`, `PATCH /reviews/:id` | автор или ADMIN | Изменить `text` |
| `DELETE /reviews/:id` | автор или ADMIN | Удалить отзыв |

### Заказы

| Метод и путь | Доступ | Описание |
|---|---|---|
| `GET /orders` | USER, ADMIN | Пользователь видит только свои заказы, администратор — все |
| `POST /orders` | USER, ADMIN | `amount`, `date`, `status` необязательны; обычный пользователь создаёт только заказ на себя со статусом `pending` |
| `GET /orders/:id` | владелец или ADMIN | Карточка заказа |
| `PUT`, `PATCH /orders/:id` | ADMIN | Изменить `user_id`, `date`, `amount`, `status` |
| `DELETE /orders/:id` | ADMIN | Удалить заказ вместе с позициями |

### Позиции заказа

Все маршруты `/order-items` доступны только `ADMIN`:

| Метод и путь | Описание |
|---|---|
| `GET /order-items`, `GET /order-items/:id` | Чтение позиций |
| `POST /order-items` | `order_id`, `product_id`, `price_at_a_time`, `quantity` (по умолчанию 1) |
| `PUT`, `PATCH /order-items/:id` | Изменить позицию; сумма заказа пересчитывается |
| `DELETE /order-items/:id` | Удалить позицию; сумма заказа пересчитывается |

## Права доступа

| Роль | Возможности |
|---|---|
| Гость | Просмотр категорий, товаров, отзывов; регистрация, вход, активация, восстановление пароля |
| `USER` | Всё выше + свой профиль и аватар, создание заказов на себя и просмотр своих заказов, создание отзывов и управление своими отзывами |
| `ADMIN` | Все операции CRUD, управление каталогом, заказами, позициями и пользователями; назначение ролей через API невозможно — администратор создаётся через seed |

JWT передаётся в заголовке `Authorization: Bearer <token>`. Пароль хешируется алгоритмом bcrypt (`bcryptjs` — совместимая с `bcrypt` pure-JS реализация без нативной сборки). JWT доступа живёт 10 часов (настраивается `JWT_EXPIRES_IN`), токен сброса пароля — 1 час и становится недействительным после использования.

## Загрузка файлов

- Аватар пользователя: поле `avatar`; изображение товара: поле `image`.
- Допустимы JPEG, PNG, WebP и GIF; размер ограничен `UPLOAD_MAX_BYTES` (по умолчанию 5 МБ).
- Проверяются MIME-тип и сигнатура файла; произвольные файлы с расширением `.png` отклоняются.
- Файлы сохраняются в `UPLOAD_DIR` (по умолчанию `./uploads`, в Docker — `/app/uploads` в томе `uploads_data`) со случайным именем; ссылка вида `/uploads/...` записывается в поле `avatar` или `image`.
- Статика раздаётся Express по маршруту `/uploads`. Файлы по умолчанию: `/uploads/default-avatar.svg` и `/uploads/default-product.svg`.

## Тесты и сборка

```bash
npm run typecheck   # строгая проверка TypeScript
npm run build       # компиляция src → dist
npm test            # интеграционные тесты API (SQLite в памяти)
```

Тесты проверяют: здоровье сервиса, регистрацию и активацию, DTO без секретов, JWT, роли, восстановление пароля, CRUD всех сущностей, загрузку и статическую раздачу изображений, проверку сигнатур файлов, владение отзывами, пересчёт суммы заказа, каскадное удаление и основные ошибочные сценарии. Используется встроенный `node:test`, `supertest` и SQLite; для тестов не нужны Docker или MySQL.

## Сопоставление с лабораторными работами

История Git сохранена поэтапно. Посмотреть этап можно через `git switch --detach <тег>`, вернуться в финальную версию — `git switch main`.

| Документ | Тег / каталог | Что сделано |
|---|---|---|
| Express. Лабораторная работа №1 | `lab-1-express-array` | Node.js + Express, массив товаров, CRUD (`GET/POST/PUT/PATCH/DELETE /api/products`), валидация, 404/400 |
| Express. Лабораторная работа №2 | `lab-2-sequelize-crud` | Sequelize + MySQL, модели `users`, `categories`, `products`, `reviews`, `orders`, `order_items` по схеме БД, связи, роутеры и классы-контроллеры с CRUD для каждой сущности |
| Express. Лабораторная работа №3 | `lab-3-uploads-jwt`, `docker-compose-stack` | Загрузка аватаров и изображений товаров в `uploads`, статическая раздача `/uploads`, JWT-вход/регистрация, хеширование паролей, активация по ссылке из письма, Docker Compose |
| Лабораторная работа 1 (Docker) | `docker-labs/lab1/README.md` | Упражнения: версии Docker, образы, контейнеры, порты, очистка |
| Лабораторная работа 2 (Docker) | `docker-labs/lab2/` | Flask-приложение, базовый и оптимизированный `Dockerfile`, `.dockerignore`, multi-stage сборка Go-приложения |
| TypeScript_Migration_Guide | `main` | Полная миграция на TypeScript: `tsconfig.json`, модели-классы, типизация `env` и `Request.user`, DTO, слои controller → service → repository, middleware проверки ролей и ошибок, скрипты `dev`/`build`/`start` |

Дополнительно в `main` в `docker-compose.yml` включены MySQL, Adminer, Mailpit и volume для загруженных файлов. Исходные документы из папки `WEB` в репозиторий не копировались.

## Переменные окружения

Полный список — в [`.env.example`](.env.example). Основные:

| Переменная | По умолчанию | Назначение |
|---|---|---|
| `PORT`, `HOST` | `3000`, `0.0.0.0` | Адрес HTTP-сервера |
| `APP_URL` | `http://localhost:3000` | Внешний адрес для ссылок активации и сброса пароля |
| `PRIVATEKEY` | — (обязательна) | Секрет JWT доступа |
| `RESET_PASSWORD_KEY` | — (обязательна) | Секрет JWT сброса пароля |
| `JWT_EXPIRES_IN` | `10h` | Время жизни JWT доступа |
| `DB_DIALECT` | `mysql` | `mysql` или `sqlite` |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | `127.0.0.1`, `3306`, `online_store`, `online_store`, `online_store` | Подключение к MySQL |
| `DB_STORAGE` | `:memory:` | Файл SQLite при `DB_DIALECT=sqlite` |
| `UPLOAD_DIR`, `UPLOAD_MAX_BYTES` | `./uploads`, `5242880` | Каталог и лимит загрузок |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | почта не настроена | Реальный SMTP; без `SMTP_HOST` используется dev-транспорт |
| `SEED_DEMO` | `false` | Создать демо-категории и товары при старте |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | — | Создать/подтвердить администратора при старте |
| `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD` | `online_store`, `online_store`, `online_store`, `online_store_root` | Только для `docker-compose.yml` |
| `APP_PORT`, `ADMINER_PORT`, `MAILPIT_UI_PORT`, `DB_HOST_PORT` | `3000`, `8080`, `8025`, `3307` | Проброс портов Compose |

## Примечания по безопасности

Репозиторий учебный. Значения секретов и паролей по умолчанию подходят только для локального запуска. Перед развёртыванием задайте собственные `PRIVATEKEY`, `RESET_PASSWORD_KEY`, пароли БД и администратора, отключите демо-данные и настройте реальный SMTP. CORS в учебном проекте открыт для всех источников; для production его следует ограничить списком доверенных фронтендов.
