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

-- Eski Bilmasvoy jadvallari (sessions, images) bu yerda yaratilmaydi; ular bazada qolgan bo'lsa, ishlatilmaydi.
