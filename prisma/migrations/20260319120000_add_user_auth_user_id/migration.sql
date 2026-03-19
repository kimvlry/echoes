-- Firebase Auth user mapping (uid).
ALTER TABLE "users" ADD COLUMN "auth_user_id" VARCHAR(128);
CREATE UNIQUE INDEX "idx_users_auth_user_id" ON "users" ("auth_user_id");

