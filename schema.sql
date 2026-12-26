-- Izquvar reytingi. Saqlanadi: Telegram ID, o'yinchi tanlagan laqab va o'yin natijalari.
CREATE TABLE IF NOT EXISTS players (
  user_id INTEGER PRIMARY KEY,
  nick TEXT NOT NULL,
  xp INTEGER NOT NULL DEFAULT 0,
  stars INTEGER NOT NULL DEFAULT 0,
  cases INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS players_xp ON players (xp DESC);

-- Kun ishi natijalari: har kim uchun kuniga bitta eng yaxshi natija.
CREATE TABLE IF NOT EXISTS daily (
  day TEXT NOT NULL,
  user_id INTEGER NOT NULL,
  stars INTEGER NOT NULL,
  ms INTEGER NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (day, user_id)
);
CREATE INDEX IF NOT EXISTS daily_rank ON daily (day, stars DESC, ms ASC);

-- ---------------------------------------------------------------- server tekshirgan natijalar
-- Ballni telefon emas, server hisoblaydi. Yuqoridagi players.xp/stars/cases va daily — eski
-- (telefon o'zi yuborgan) raqamlar; ular o'chirilmaydi, lekin reytingda endi ko'rsatilmaydi.

-- Har bir ochilgan ish: server vaqti, tekshiruv natijasi.
CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  key TEXT NOT NULL,
  rank INTEGER NOT NULL DEFAULT 0,
  started_at INTEGER NOT NULL,
  submitted_at INTEGER,
  claimed_at INTEGER,
  status TEXT NOT NULL DEFAULT 'open',
  stars INTEGER,
  xp INTEGER,
  ms INTEGER,
  reason TEXT,
  UNIQUE (user_id, key)
);
CREATE INDEX IF NOT EXISTS runs_user_time ON runs (user_id, started_at);

-- Yurish ishlari: har biri bir marta hisoblanadi, eng yaxshi yulduz saqlanadi.
CREATE TABLE IF NOT EXISTS solved (
  user_id INTEGER NOT NULL,
  case_id TEXT NOT NULL,
  stars INTEGER NOT NULL,
  PRIMARY KEY (user_id, case_id)
);

-- Tasdiqlangan umumiy natija (reyting shundan tuziladi).
CREATE TABLE IF NOT EXISTS scores (
  user_id INTEGER PRIMARY KEY,
  xp INTEGER NOT NULL DEFAULT 0,
  stars INTEGER NOT NULL DEFAULT 0,
  cases INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS scores_xp ON scores (xp DESC);

-- Tasdiqlangan kun ishi: har kim uchun kuniga faqat birinchi urinish.
CREATE TABLE IF NOT EXISTS vdaily (
  day TEXT NOT NULL,
  user_id INTEGER NOT NULL,
  stars INTEGER NOT NULL,
  ms INTEGER NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (day, user_id)
);
CREATE INDEX IF NOT EXISTS vdaily_rank ON vdaily (day, stars DESC, ms ASC);

-- ---------------------------------------------------------------- egasi uchun statistika
-- Botga yozganlar: faqat Telegram ID va vaqtlar (ism saqlanmaydi).
CREATE TABLE IF NOT EXISTS bot_users (
  user_id INTEGER PRIMARY KEY,
  first_seen INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  messages INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS bot_users_seen ON bot_users (last_seen);

-- Sozlamalar: owner — /egasi buyrug'ini birinchi yuborgan odam (bot egasi).
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Eski Bilmasvoy jadvallari (sessions, images) bu yerda yaratilmaydi; ular bazada qolgan bo'lsa, ishlatilmaydi.

-- Maslahatlar statistikasi (egasi uchun /statistika): har bir tasdiqlangan ishda nechta maslahat olingan.
CREATE TABLE IF NOT EXISTS hint_log (
  run_id TEXT PRIMARY KEY,
  game TEXT NOT NULL,
  hints INTEGER NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS hint_log_at ON hint_log (game, at);

-- Detektiv kiyimi (reytingda ko'rinadi). Noyob narsalar server tekshirgan yutuqlar bilan.
CREATE TABLE IF NOT EXISTS looks (
  user_id INTEGER PRIMARY KEY,
  look TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- O'yinchining telefonidagi tangalar soni (o'zi xabar beradi, server tekshirmaydi) — egasining ro'yxati uchun.
CREATE TABLE IF NOT EXISTS coins (
  user_id INTEGER PRIMARY KEY,
  coins INTEGER NOT NULL,
  at INTEGER NOT NULL
);

-- Yangilik xabarlari: kimga yuborilgani (takror ketmasin) va kim rad etgani.
CREATE TABLE IF NOT EXISTS news_sent (
  news TEXT NOT NULL,
  user_id INTEGER NOT NULL,
  at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'boshlandi',
  PRIMARY KEY (news, user_id)
);
CREATE TABLE IF NOT EXISTS news_mute (
  user_id INTEGER PRIMARY KEY,
  at INTEGER NOT NULL
);
