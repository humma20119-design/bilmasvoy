CREATE TABLE IF NOT EXISTS sessions (
  chat_id INTEGER PRIMARY KEY,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Chizilgan misol rasmlari: bir xil misol qayta chizilmasligi uchun Telegram file_id saqlanadi.
CREATE TABLE IF NOT EXISTS images (
  key TEXT PRIMARY KEY,
  file_id TEXT NOT NULL
);
