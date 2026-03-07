# echoes

`echoes` is an anonymous digital canvas for unspoken gratitude.
Users write thank-you notes to people, memories, or moments and publish them to a global feed.
The platform preserves author anonymity in public endpoints, while admins moderate users and enforce bans.

## Domain Description

Core domain boundaries:
- authentication and session lifecycle (`register`, `login`, `refresh`, `logout`)
- anonymous gratitude posts with filtering by color/date/recipient
- admin moderation (role changes and ban/unban)

Ubiquitous language used in the data model:
- `User`
- `Post`
- `RefreshToken`
- `BanEvent`
- `RoleChange`

## Entities (Prisma)

1. `User`: account identity, role, and current ban status
2. `Post`: gratitude message created by a user
3. `RefreshToken`: long-lived auth session token
4. `BanEvent`: audit trail of ban/unban actions
5. `RoleChange`: audit trail of admin role changes

Prisma schema: [prisma/schema.prisma](./prisma/schema.prisma)

## ER Diagram

```mermaid
erDiagram
    USERS ||--o{ POSTS : creates
    USERS ||--o{ REFRESH_TOKENS : owns
    USERS ||--o{ BAN_EVENTS : target
    USERS ||--o{ BAN_EVENTS : admin
    USERS ||--o{ ROLE_CHANGES : target
    USERS ||--o{ ROLE_CHANGES : changed_by
    USERS ||--o{ USERS : bans

    USERS {
      uuid id
      string email
      string password
      string role
      datetime created_at
      boolean banned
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

    REFRESH_TOKENS {
      string token
      uuid user_id
      datetime expires_at
      datetime created_at
    }

    BAN_EVENTS {
      uuid id
      uuid user_id
      uuid admin_id
      string action
      string ban_type
      string reason
      datetime banned_until
      datetime created_at
    }

    ROLE_CHANGES {
      uuid id
      uuid user_id
      uuid changed_by
      string old_role
      string new_role
      datetime created_at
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
