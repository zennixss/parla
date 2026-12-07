-- F-039: one key per signed-in device, so signing in on a new device no longer signs out the old one.
-- users.secret_hash stays valid for devices signed in before this change.
CREATE TABLE IF NOT EXISTS device_keys (
  secret_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_device_keys_user ON device_keys(user_id);
