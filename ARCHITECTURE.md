# Архитектура MemeHub (модель C4)

## Уровень 1 — Context (Контекст)

Система MemeHub обслуживает пользователей браузера: публикация мемов, лайки и просмотр статистики. Внешних систем нет — всё замкнуто внутри платформы.

```mermaid
flowchart TB
    User["Пользователь<br/>(браузер)"]
    System["MemeHub<br/>Платформа публикации мемов<br/>и сбора статистики"]
    User -->|"HTTP: регистрация, публикация,<br/>лайки, просмотр статистики"| System
```

## Уровень 2 — Container (Контейнеры)

Система разделена на 3 микросервиса и базу данных. Каждый сервис — отдельный контейнер со своей ответственностью. Фронтенд (статика) раздаётся сервисом memes-service, отдельного frontend-сервиса нет.

```mermaid
flowchart TB
    User["Пользователь<br/>(браузер)"]
    subgraph MemeHub["MemeHub System (Docker network: memehub-network)"]
        Auth["auth-service<br/>Node.js/Express :3001<br/>Регистрация, вход, выдача JWT"]
        Memes["memes-service<br/>Node.js/Express :3002<br/>CRUD мемов, лайки,<br/>раздача фронтенда"]
        Stats["stats-service<br/>Node.js/Express :3003<br/>Приём событий, агрегация статистики"]
        DB[("PostgreSQL 16 :5432<br/>volume: db_data<br/>users, memes, likes, stats_events")]
    end
    User -->|"GET / (HTML/JS)"| Memes
    User -->|"POST /auth/register, /auth/login"| Auth
    User -->|"CRUD /memes"| Memes
    User -->|"GET /stats/*"| Stats
    Memes -->|"POST /events<br/>(meme_created, meme_liked, ...)"| Stats
    Auth -->|"SQL"| DB
    Memes -->|"SQL"| DB
    Stats -->|"SQL"| DB
```

**Взаимодействие сервисов:** memes-service при создании/обновлении/удалении мема и лайке отправляет HTTP-запрос `POST /events` в stats-service. Если stats-service недоступен, основная операция не ломается (неблокирующее взаимодействие).

## Уровень 3 — Component (Компоненты memes-service)

```mermaid
flowchart TB
    subgraph MemesService["memes-service"]
        Server["server.js<br/>Express: CORS, JSON,<br/>static (public), SPA fallback"]
        Routes["routes/memes.js<br/>GET/POST/PUT/DELETE /memes<br/>POST /memes/:id/like"]
        MW["middleware/auth.js<br/>Проверка JWT (JWT_SECRET)"]
        Notify["notifyStats()<br/>HTTP-клиент → stats-service"]
        Pool["db.js<br/>pg.Pool (UTF8)"]
    end
    Server --> Routes
    Routes --> MW
    Routes --> Notify
    Routes --> Pool
    Notify -->|"POST /events"| Stats["stats-service :3003"]
    Pool -->|"SQL"| DB[("PostgreSQL")]
```

**Компоненты stats-service:** `routes/stats.js` (приём событий `POST /events`, агрегации `GET /stats/overview`, `/stats/memes/top`, `/stats/users/activity`), `db.js` (pg.Pool), таблица `stats_events` (JSONB).

## Таблица сервисов

| Сервис | Порт | Ответственность |
|--------|------|-----------------|
| auth-service | 3001 | Регистрация, вход, JWT |
| memes-service | 3002 | CRUD мемов, лайки, раздача фронтенда |
| stats-service | 3003 | Сбор событий, статистика |
| db | 5432 | PostgreSQL 16, хранение данных (volume db_data) |