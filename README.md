# MemeHub — микросервисная платформа мемов

Fullstack-приложение: фронтенд на Vanilla JS, три микросервиса на Node.js/Express и PostgreSQL 16. Всё запускается одной командой через Docker Compose.

## Сервисы

| Сервис | Порт | Ответственность |
|--------|------|-----------------|
| auth-service | 3001 | Регистрация, вход, выдача и проверка JWT |
| memes-service | 3002 | CRUD мемов, лайки + раздача фронтенда |
| stats-service | 3003 | Приём событий от memes-service, агрегация статистики |
| db | 5432 | PostgreSQL 16, данные в volume `db_data` |

Архитектура (C4: Context / Container / Component) описана в [ARCHITECTURE.md](ARCHITECTURE.md).

## Запуск

Из корневой папки проекта:

```powershell
docker compose up --build -d
```

- Сайт (фронтенд): **http://localhost:3002**
- Auth API: http://localhost:3001
- Memes API: http://localhost:3002/memes
- Stats API: http://localhost:3003

## Проверка контейнеров и логов

```powershell
docker compose ps
docker compose logs --tail=20
```

## Остановка

Сохранить данные (volume остаётся):

```powershell
docker compose down
```

Полная проверка «с нуля» (удаляет данные, init-db.sql выполнится заново):

```powershell
docker compose down -v
docker compose up --build -d
```

## Важный нюанс инициализации БД

Скрипт `init-db.sql` монтируется в `/docker-entrypoint-initdb.d/` и выполняется **только при первом создании пустого volume**. Если volume уже существовал, новые таблицы нужно применить вручную (идемпотентно, без потери данных):

```powershell
docker compose exec -T db psql -v ON_ERROR_STOP=1 -U postgres -d memehub -f /docker-entrypoint-initdb.d/init.sql
```

## Минимальный сценарий использования (CRUD + статистика)

Готовый скрипт `verify.ps1` выполняет весь сценарий и проверку сохранения данных. Запуск из корня проекта:

```powershell
powershell -ExecutionPolicy Bypass -File .\verify.ps1
```

Вручную (PowerShell):

```powershell
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$body = @{ username = "demo_user"; password = "demo-pass-123" } | ConvertTo-Json
$reg = Invoke-RestMethod -Uri "http://localhost:3001/auth/register" -Method Post -Body $body -ContentType "application/json; charset=utf-8"
$env:TOKEN = $reg.token
$h = @{ Authorization = "Bearer $env:TOKEN" }
$memeBody = @{ title = "Первый мем"; imageUrl = "https://cataas.com/cat"; caption = "Проверка" } | ConvertTo-Json
$meme = Invoke-RestMethod -Uri "http://localhost:3002/memes" -Method Post -Body $memeBody -ContentType "application/json; charset=utf-8" -Headers $h
Invoke-RestMethod -Uri "http://localhost:3002/memes" -Method Get
Invoke-RestMethod -Uri "http://localhost:3002/memes/$($meme.id)/like" -Method Post -Headers $h
Invoke-RestMethod -Uri "http://localhost:3003/stats/overview" -Method Get
Invoke-RestMethod -Uri "http://localhost:3002/memes/$($meme.id)" -Method Delete -Headers $h
```

# Проверка контейнера статистики

# Health-check
Invoke-RestMethod -Uri "http://localhost:3003/" -Method Get

# Общая статистика
Invoke-RestMethod -Uri "http://localhost:3003/stats/overview" -Method Get

# Топ мемов
Invoke-RestMethod -Uri "http://localhost:3003/stats/memes/top" -Method Get

# Последние события (здесь видны события от memes-service)
Invoke-RestMethod -Uri "http://localhost:3003/events" -Method Get

## Проверка сохранения данных

1. Создай мем.
2. `docker compose down`, затем `docker compose up -d`.
3. Подожди ~15 секунд и запроси `GET /memes` — мем на месте (volume `db_data`).

## Структура проекта

```
my_project_DevOps/
├── public/                  # фронтенд (раздаётся memes-service)
├── services/
│   ├── auth-service/        # Dockerfile, server.js, routes/, middleware/
│   ├── memes-service/       # Dockerfile, server.js, routes/, middleware/
│   └── stats-service/       # Dockerfile, server.js, routes/
├── init-db.sql              # общая схема БД
├── docker-compose.yml
├── verify.ps1               # сценарий проверки для защиты
├── ARCHITECTURE.md          # C4-диаграммы
└── README.md
```