# Inventory Service (Lab 7)

Сервіс інвентаризації речей на Express.js 5, PostgreSQL, Docker.
Приймає дані з HTML-форм, JSON і файлів (фото).

## Стек
- Node.js 24, Express.js 5
- pg-promise, PostgreSQL 17
- commander (аргументи CLI), multer (завантаження файлів)
- Swagger UI, nodemon (dev)

## Запуск
1. Скопіювати `.env.sample` → `.env`, вписати пароль:
copy .env.sample .env

2. Запустити:
docker compose up --build
3. Сервіс доступний:
- Форма реєстрації: http://localhost:8080/register
- Форма пошуку: http://localhost:8080/search
- Swagger UI: http://localhost:8080/docs/
- Health: http://localhost:8080/health

## API

| Метод | Шлях | Опис |
|---|---|---|
| GET | /api/items | Список речей |
| GET | /api/items/{id} | Одна річ |
| PATCH | /api/items/{id} | Змінити назву/опис |
| DELETE | /api/items/{id} | Видалити річ |
| GET | /api/items/{id}/photo | Фото речі |
| PUT | /api/items/{id}/photo | Замінити фото |
| GET | /register | Форма реєстрації |
| POST | /register | Обробка форми реєстрації |
| GET | /search | Форма пошуку |

Повна специфікація — `openapi.yaml`. Колекція запитів — `collection.json` (Postman).

## Аргументи CLI
Сервер приймає аргументи (у Docker — через `.env`):
- `--server-address` — адреса сервера
- `--port` — порт
- `--photo-dir` — директорія для фото

## Структура
- `src/cli.js` — розбір аргументів (commander)
- `src/server.js` — точка входу, Swagger, обробка помилок
- `src/routes.js` — маршрути
- `src/items.js` — робота з БД і фото
- `src/upload.js` — налаштування multer
- `public/` — HTML-форми
- `db/init.sql` — схема таблиці
