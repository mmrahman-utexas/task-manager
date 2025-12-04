-- Tables:
--   - users(*username*,password_hash,email,created_at,role,suspended,suspend_expire)
--       - stats(*username*,tasks_completed,days_logged_in)
--       - profiles(*username*,avatar,background_color)
--   - sessions(*session_id*,username,created_at,last_used_at,expires_at,revoked_at)
--   - tasks(*id*,title,description,list_id,status,assigned_to,
--                created_by,created_at,priority,due_date,tag_id)
--   - tags(*id*,name,color)
--   - lists(*id*,created_by,name,group_id)
--   - groups(*id*,name)
--   - rosters(*username,group_id*,is_manager)
-- 
-- Types:
--   - priority(low,med,high)
--   - role(user,admin)
--   - status(pending,in_progress,complete)


-- Enums --
CREATE TYPE priority AS ENUM (
  'low',
  'med',
  'high'
);

CREATE TYPE role AS ENUM (
  'user',
  'admin',
  'moderator'
);

CREATE TYPE status AS ENUM (
  'pending',
  'in progress',
  'complete'
);

-- Tables --
CREATE TABLE users (
  username        VARCHAR(40) PRIMARY KEY,
  password_hash   TEXT        NOT NULL,
  email           VARCHAR(40) UNIQUE NOT NULL,
  created_at      DATE        DEFAULT CURRENT_DATE,
  role            role        DEFAULT 'user' NOT NULL,
  suspended       BOOLEAN     DEFAULT FALSE NOT NULL,
  suspend_expire  TIMESTAMP,
  banned          BOOLEAN     DEFAULT FALSE NOT NULL,
  CHECK(username != ''),
  CHECK(email != '')
);

-- (Copied from REST instructions)
CREATE TABLE sessions (
  session_id   TEXT         PRIMARY KEY,   -- opaque random token (e.g., 256-bit)
  username     VARCHAR(40)  REFERENCES users ON DELETE CASCADE,
  created_at   TIMESTAMP    DEFAULT now(),
  last_used_at TIMESTAMP    DEFAULT now(),
  expires_at   TIMESTAMP    NOT NULL,
  revoked_at   TIMESTAMP
);

-- This table may be unnecessary but I put it here for the future
CREATE TABLE profiles (
  username          VARCHAR(40) REFERENCES users ON DELETE CASCADE PRIMARY KEY,
  avatar            TEXT        DEFAULT 'avatar.jpg', 
  background_color  CHAR(7)     DEFAULT '#0000FF'
);

CREATE TABLE stats (
  username        VARCHAR(40) REFERENCES users ON DELETE CASCADE PRIMARY KEY,
  tasks_completed INT         DEFAULT 0,
  days_logged_in  INT         DEFAULT 0
);

CREATE TABLE groups (
  id    SERIAL      PRIMARY KEY,
  name  VARCHAR(40) NOT NULL
);

CREATE TABLE lists (
  id          SERIAL      PRIMARY KEY,
  created_by  VARCHAR(40) REFERENCES users ON DELETE SET NULL,
  name        VARCHAR(40) NOT NULL,
  group_id    INT         REFERENCES groups ON DELETE CASCADE
);

CREATE TABLE tags (
  id    SERIAL      PRIMARY KEY,
  name  VARCHAR(40) NOT NULL,
  color CHAR(7)     DEFAULT '#888888'
);

CREATE TABLE tasks (
  id          SERIAL      PRIMARY KEY,
  title       VARCHAR(40) NOT NULL,
  description TEXT,
  list_id     INT         NOT NULL REFERENCES lists ON DELETE CASCADE,
  status      status      DEFAULT 'pending' NOT NULL,
  assigned_to VARCHAR(40) REFERENCES users ON DELETE SET NULL,
  created_by  VARCHAR(40) REFERENCES users ON DELETE SET NULL,
  created_at  TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
  priority    PRIORITY,
  due_date    TIMESTAMP
);

-- Linking table for users and user groups
CREATE TABLE rosters (
  username    VARCHAR(40) REFERENCES users ON DELETE CASCADE,
  group_id    INT         REFERENCES groups ON DELETE CASCADE,
  is_manager  BOOLEAN     DEFAULT FALSE NOT NULL,
  PRIMARY KEY(username, group_id)
);

-- Linking table for tasks and tags
CREATE TABLE tagging (
  task_id   INT REFERENCES tasks ON DELETE CASCADE,
  tag_id    INT REFERENCES tags ON DELETE CASCADE,
  PRIMARY KEY(task_id,tag_id)
);

-- Views --
CREATE VIEW user_info AS (
  SELECT * FROM users
  JOIN stats USING(username)
  JOIN profiles USING(username)
);

CREATE VIEW users_and_groups AS (
  SELECT * FROM users AS u
  JOIN rosters AS r USING(username)
  JOIN groups AS g ON g.id = r.group_id
);

CREATE VIEW tagged_tasks AS (
  SELECT ti.task_id,ta.title,ti.tag_id,tg.name FROM tasks AS ta
  JOIN tagging AS ti ON ti.task_id = ta.id
  JOIN tags AS tg ON tg.id = ti.tag_id
);