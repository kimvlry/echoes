# echoes

`echoes` is an anonymous digital canvas for unspoken gratitude.
Users write thank-you notes to people, memories, or moments and publish them to a global feed.
The platform preserves author anonymity in public endpoints, while moderators can enforce bans.

## Domain Description

Core domain boundaries:
- authentication (`register`, `login`, `logout`) via signed cookie session
- anonymous gratitude posts (public feed + post details)
- moderation audit (ban/unban history in a separate table)
- user activity continuity tracking (streak)

## Entities

1. `User` (Пользователь)
Description: основная учетная запись пользователя: `email`, `username`, роль, дата регистрации и статистика (`totalPosts`).
Justification: центральная сущность домена, связана с posts, moderation и streak.

2. `Post` (Пост)
Description: сообщение благодарности с текстом, цветом и привязкой к автору (`userId`).
Justification: основной контент сервиса, отображается в ленте `/posts` и по id `/posts/:id`.

3. `Moderation` (Модерация)
Description: действие модератора над пользователем (ban/unban), тип, причина, срок и время события.
Justification: отдельный модерационный процесс и аудит банов. В `users` нет бан-полей.

4. `Streak` (Серия активностей)
Description: метрика непрерывной активности пользователя (текущая серия, лучшая серия, дата последней активности).
Justification: отдельная бизнес-логика активности, расширяемая независимо от `User`.

Prisma schema: [prisma/schema.prisma](./prisma/schema.prisma)

## REST API (Lab 4)

API расположено под префиксом `/api/*`, документация Swagger: `GET /api/docs`.

Аутентификация для API: cookie-сессия `session` (signed cookie).
- регистрация: `POST /api/auth/register`
- логин: `POST /api/auth/login`
- логаут: `POST /api/auth/logout`
- текущий пользователь: `GET /api/auth/me`

Основные эндпоинты:
- posts: `GET /api/posts` (пагинация), `GET /api/posts/:id`, `POST /api/posts`, `PATCH /api/posts/:id`, `DELETE /api/posts/:id`, `GET /api/posts/me/mine`
- users: `GET /api/users` (admin), `GET /api/users/:id` (admin), `GET /api/users/me`, `PATCH /api/users/me`, `DELETE /api/users/me`, `GET /api/users/me/streak`
- moderations: `POST /api/moderations` (admin), `GET /api/moderations/:id` (admin), `GET /api/moderations/users/:userId` (admin), `GET /api/moderations/users/:userId/:id` (admin)

Пагинация:
- query params: `page`, `pageSize`
- сервер возвращает `Link` header с `rel="prev"`/`rel="next"` (HATEOAS-style pagination)

## ER Diagram

```mermaid
erDiagram
    USERS ||--o{ POSTS : creates
    USERS ||--o{ MODERATIONS : target
    USERS ||--o{ MODERATIONS : moderator
    USERS ||--|| STREAKS : has

    USERS {
      uuid id
      string email
      string username_nullable
      string password_hash
      string role_enum
      datetime created_at
      int total_posts
    }

    POSTS {
      uuid id
      uuid user_id
      string color
      string content
      string recipient_name
      datetime created_at
    }

    MODERATIONS {
      uuid id
      uuid user_id
      uuid moderator_id
      string action
      string ban_type_nullable
      string reason_nullable
      datetime banned_until_nullable
      datetime created_at
    }

    STREAKS {
      uuid id
      uuid user_id
      int current_days
      int best_days
      datetime last_active_at
    }
```

## Runtime Updates (SSE)

The feed subscribes to `GET /posts/events` via Server-Sent Events (SSE) and shows toasts on new posts.

## Migrations

Prisma migrations are stored in: `prisma/migrations/` (single baseline migration).

## Local Run

1. Create `.env` (see `.env.example`) and set `DATABASE_URL`, `SESSION_SECRET`
2. Apply DB schema: `npm run prisma:migrate:deploy`
3. Generate client: `npm run prisma:generate`
4. Start dev server: `npm run start:dev`

## Deployed App

https://m3306-kim-backend.onrender.com

---

## Contact

_kimvlry_ everywhere.

_Kim Valerie @2026_
