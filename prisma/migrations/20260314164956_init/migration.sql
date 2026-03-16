CREATE SCHEMA IF NOT EXISTS "public";

CREATE TYPE "user_role" AS ENUM ('user', 'admin');

CREATE TYPE "post_color" AS ENUM ('white', 'black', 'cyan', 'blue', 'green', 'yellow', 'orange', 'purple', 'pink', 'gray');

CREATE TYPE "ban_type" AS ENUM ('temporary', 'permanent');

CREATE TYPE "ban_action" AS ENUM ('banned', 'unbanned');

CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "username" VARCHAR(32),
    "password" VARCHAR(255) NOT NULL,
    "role" "user_role" NOT NULL DEFAULT 'user',
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "total_posts" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "posts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "color" "post_color" NOT NULL,
    "content" TEXT NOT NULL,
    "recipient_name" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "posts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "streaks" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "current_days" INTEGER NOT NULL DEFAULT 0,
    "best_days" INTEGER NOT NULL DEFAULT 0,
    "last_active_at" TIMESTAMP(6),

    CONSTRAINT "streaks_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "moderations" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "moderator_id" UUID NOT NULL,
    "action" "ban_action" NOT NULL,
    "ban_type" "ban_type",
    "reason" TEXT,
    "banned_until" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "moderations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "idx_users_email" ON "users"("email");

CREATE UNIQUE INDEX "idx_users_username" ON "users"("username");

CREATE INDEX "idx_posts_user_id" ON "posts"("user_id");

CREATE INDEX "idx_posts_color" ON "posts"("color");

CREATE INDEX "idx_posts_recipient_name" ON "posts"("recipient_name");

CREATE UNIQUE INDEX "idx_streaks_user_id_unique" ON "streaks"("user_id");

ALTER TABLE "posts" ADD CONSTRAINT "posts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "streaks" ADD CONSTRAINT "streaks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "moderations" ADD CONSTRAINT "moderations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "moderations" ADD CONSTRAINT "moderations_moderator_id_fkey" FOREIGN KEY ("moderator_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

