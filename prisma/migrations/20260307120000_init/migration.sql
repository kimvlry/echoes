CREATE TYPE user_role AS ENUM ('user', 'admin');
CREATE TYPE post_color AS ENUM ('white', 'black', 'cyan', 'blue', 'green', 'yellow', 'orange', 'purple', 'pink', 'gray');
CREATE TYPE ban_type AS ENUM ('temporary', 'permanent');
CREATE TYPE ban_action AS ENUM ('banned', 'unbanned');

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role user_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMP(6) NOT NULL DEFAULT NOW(),
  banned BOOLEAN NOT NULL DEFAULT false,
  banned_at TIMESTAMP(6),
  banned_by UUID REFERENCES users(id) ON DELETE SET NULL,
  banned_until TIMESTAMP(6),
  ban_reason TEXT
);

CREATE TABLE IF NOT EXISTS posts (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  color post_color NOT NULL,
  content TEXT NOT NULL,
  recipient_name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  token VARCHAR(255) PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMP(6) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ban_events (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  admin_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  action ban_action NOT NULL,
  ban_type ban_type,
  reason TEXT,
  banned_until TIMESTAMP(6),
  created_at TIMESTAMP(6) NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS role_changes (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  changed_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  old_role user_role NOT NULL,
  new_role user_role NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT NOW()
);
