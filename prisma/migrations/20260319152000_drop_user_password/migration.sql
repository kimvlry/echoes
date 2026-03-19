-- We authenticate via Firebase. Local password storage is no longer used.
ALTER TABLE "users" DROP COLUMN "password";

