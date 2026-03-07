# echoes

`echoes` is an anonymous digital canvas for unspoken gratitude.
Users write thank-you notes to people, memories, or moments and publish them to a global feed.
The platform preserves author anonymity in public endpoints, while moderators enforce bans.

## Domain Description

Core domain boundaries:
- authentication and session lifecycle (`register`, `login`, `refresh`, `logout`)
- anonymous gratitude posts with filtering by color/date/recipient
- moderation actions (ban/unban with reason, type and duration)
- user activity continuity tracking (streak)

## Entities

1. `User` (Пользователь)
Description: основная учетная запись пользователя с идентификатором, email, датой регистрации и статистикой (`totalPosts`).
Justification: центральная сущность домена, связана с auth, posts, moderation и streak.

2. `Post` (Пост)
Description: сообщение благодарности с текстом, цветом и привязкой к автору (`userId`).
Justification: основной контент сервиса, соответствует API `/v1/posts`.

3. `AuthenticationSession` (Сессия аутентификации)
Description: сессия доступа пользователя через refresh token, срок действия и связь с пользователем.
Justification: концептуальная сущность безопасности для `/v1/auth/*` и BearerAuth.

4. `Moderation` (Модерация)
Description: действие модератора над пользователем. Включает вложенную модель `BanRecord` (reason, type, expires, action).
Justification: отражает отдельный модерационный процесс и аудит банов.

5. `Streak` (Серия активностей)
Description: метрика непрерывной активности пользователя (текущая серия, лучшая серия, дата последней активности).
Justification: отдельная бизнес-логика активности, расширяемая независимо от `User`.

Prisma schema: [prisma/schema.prisma](./prisma/schema.prisma)

## ER Diagram

```mermaid
erDiagram
    USERS ||--o{ POSTS : creates
    USERS ||--o{ AUTHENTICATION_SESSIONS : owns
    USERS ||--o{ MODERATIONS : target
    USERS ||--o{ MODERATIONS : moderator
    USERS ||--|| STREAKS : has

    USERS {
      uuid id
      string email
      string password
      string role
      datetime created_at
      int total_posts
      bool banned
      datetime banned_at
      uuid banned_by
      datetime banned_until
      string ban_reason
    }

    POSTS {
      uuid id
      uuid user_id
      string color
      string content
      string recipient_name
      datetime created_at
    }

    AUTHENTICATION_SESSIONS {
      string token
      uuid user_id
      datetime expires_at
      datetime created_at
    }

    MODERATIONS {
      uuid id
      uuid user_id
      uuid moderator_id
      string action
      string ban_type
      string reason
      datetime banned_until
      datetime created_at
    }

    STREAKS {
      uuid id
      uuid user_id
      int current_days
      int best_days
      datetime last_active_at
      datetime created_at
      datetime updated_at
    }
```

## Migrations

Prisma migrations are added in: `prisma/migrations/`

## Deployed App

https://m3306-kim-backend.onrender.com

---

## Contact

_kimvlry_ everywhere.

_Kim Valerie @2026_
